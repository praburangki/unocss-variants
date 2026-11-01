import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { createScenarios } from './scenarios.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({
  options: {
    'baseline-ref': { type: 'string' },
    'baseline': { type: 'string' },
    'output': { type: 'string', default: '.benchmark/results.json' },
    'rounds': { type: 'string', default: '7' },
    'sample-ms': { type: 'string', default: '20' },
    'filter': { type: 'string', default: '' },
  },
});
if (values.baseline && values['baseline-ref']) {
  throw new Error('Choose --baseline or --baseline-ref.');
}
const rounds = Number(values.rounds);
const sampleMs = Number(values['sample-ms']);
if (!Number.isInteger(rounds) || rounds < 3 || !Number.isFinite(sampleMs) || sampleMs < 5) {
  throw new Error('Use at least 3 rounds and 5 ms per sample.');
}
const current = resolve(root, 'dist/index.mjs');
const tsdown = resolve(root, 'node_modules/tsdown/dist/run.mjs');
let temporary;
let baseline = values.baseline
  ? resolve(values.baseline)
  : undefined;
let baselineRef;
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
function median(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

function describeBundle(file) {
  const contents = readFileSync(file);
  return {
    sha256: digest(file),
    bytes: contents.length,
    gzipBytes: gzipSync(contents).length,
  };
}

function measure(impl, id) {
  const output = execFileSync(process.execPath, [
    '--expose-gc',
    fileURLToPath(new URL('worker.mjs', import.meta.url)),
    impl.bundle,
    id,
    String(sampleMs),
  ], { encoding: 'utf8', maxBuffer: 1024 * 1024 });
  const measured = JSON.parse(output);
  if (measured.unsupported && impl.id === 'current') {
    throw new Error(`Current build fails ${id}: ${measured.unsupported}`);
  }
  return measured;
}

function measureRound(tasks, implementations, results) {
  for (const { id } of tasks) {
    for (const impl of implementations) {
      const result = results[id][impl.id];
      if (result.unsupported) {
        continue;
      }
      const measured = measure(impl, id);
      if (measured.unsupported) {
        result.unsupported = measured.unsupported;
      } else {
        result.rounds.push({
          ...measured,
          medianNs: median(measured.samples),
        });
      }
    }
  }
}

function collectResults(scenarios, implementations) {
  const results = Object.fromEntries(scenarios.map(({ id }) => [
    id,
    Object.fromEntries(implementations.map((impl) => [
      impl.id,
      { rounds: [] },
    ])),
  ]));
  process.stdout.write(`${rounds} rounds, 5 samples of ~${sampleMs} ms each, fresh process per task/implementation/round.\n`);
  for (let round = 0; round < rounds; round++) {
    // Alternate both scenario and implementation order to limit time/order bias.
    const tasks = round % 2
      ? [...scenarios].reverse()
      : scenarios;
    const order = round % 2
      ? [...implementations].reverse()
      : implementations;
    measureRound(tasks, order, results);
    process.stdout.write(`Round ${round + 1}/${rounds} complete.\n`);
  }
  return results;
}

function compare(result) {
  if (!result.baseline || result.baseline.unsupported || result.current.unsupported) {
    return;
  }
  const ratios = result.baseline.rounds.map((round, i) => round.medianNs / result.current.rounds[i].medianNs);
  // Conservative paired-round range; a 5% margin also guards tiny apparent wins.
  result.speedup = median(ratios);
  result.ratioRange = [
    Math.min(...ratios),
    Math.max(...ratios),
  ];
  result.verdict = 'inconclusive';
  if (result.ratioRange[0] > 1.05) {
    result.verdict = 'faster';
  }
  if (result.ratioRange[1] < 1 / 1.05) {
    result.verdict = 'slower';
  }
}

function summarize(results) {
  for (const result of Object.values(results)) {
    for (const impl of Object.values(result)) {
      if (!impl.unsupported) {
        impl.medianNs = median(impl.rounds.map((round) => round.medianNs));
      }
    }
    compare(result);
  }
}

async function main() {
  try {
    if (values['baseline-ref']) {
      baselineRef = git('rev-parse', '--verify', `${values['baseline-ref']}^{commit}`);
      temporary = mkdtempSync(join(tmpdir(), 'unocss-variants-benchmark-'));
      const archive = execFileSync('git', ['archive', baselineRef], { cwd: root });
      execFileSync('tar', ['-xf', '-', '-C', temporary], { input: archive });
      symlinkSync(resolve(root, 'node_modules'), join(temporary, 'node_modules'), 'dir');
      process.stdout.write(`Building baseline ${baselineRef.slice(0, 7)} with the installed toolchain...\n`);
      execFileSync(process.execPath, [tsdown, '--config', '.config/tsdown.config.ts'], { cwd: temporary, stdio: 'pipe' });
      baseline = join(temporary, 'dist/index.mjs');
    }
    const implementations = baseline
      ? [
          { id: 'baseline', bundle: baseline },
          { id: 'current', bundle: current },
        ]
      : [
          { id: 'current', bundle: current },
        ];
    const scenarios = createScenarios(await import(pathToFileURL(current))).filter((scenario) => scenario.id.includes(values.filter));
    if (!scenarios.length) {
      throw new Error('No scenarios match --filter.');
    }
    const results = collectResults(scenarios, implementations);
    summarize(results);
    const report = {
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      suiteSha256: createHash('sha256').update(readFileSync(new URL('scenarios.mjs', import.meta.url))).update(readFileSync(new URL('worker.mjs', import.meta.url))).digest('hex'),
      toolchain: {
        tsdown: JSON.parse(readFileSync(resolve(root, 'node_modules/tsdown/package.json'), 'utf8')).version,
        typescript: JSON.parse(readFileSync(resolve(root, 'node_modules/typescript/package.json'), 'utf8')).version,
        lockfileSha256: digest(resolve(root, 'pnpm-lock.yaml')),
      },
      environment: {
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        cpu: cpus()[0]?.model,
      },
      current: {
        commit: git('rev-parse', 'HEAD'),
        dirty: Boolean(git('status', '--porcelain')),
        ...describeBundle(current),
      },
      baseline: baseline
        ? {
            ref: baselineRef,
            ...describeBundle(baseline),
          }
        : undefined,
      settings: {
        rounds,
        samplesPerRound: 5,
        sampleMs,
        warmupMs: 150,
      },
      results,
    };
    const output = resolve(root, values.output);
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
    // eslint-disable-next-line no-console -- This CLI prints the benchmark comparison.
    console.table(Object.entries(results).map(([scenario, result]) => ({
      scenario,
      'baseline ns/op': result.baseline?.unsupported
        ? 'unsupported'
        : result.baseline?.medianNs?.toFixed(1) ?? '-',
      'current ns/op': result.current.unsupported
        ? 'unsupported'
        : result.current.medianNs.toFixed(1),
      'speedup': result.speedup
        ? `${result.speedup.toFixed(2)}x`
        : '-',
      'verdict': result.verdict ?? 'not compared',
    })));
    process.stdout.write(`Raw samples and environment: ${output}\n`);
  } finally {
    if (temporary) {
      rmSync(temporary, { recursive: true, force: true });
    }
  }
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
