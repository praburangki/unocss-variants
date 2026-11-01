import { performance } from 'node:perf_hooks';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { createScenarios } from './scenarios.mjs';

async function main() {
  const [bundle, scenarioId, duration] = process.argv.slice(2);
  const task = createScenarios(await import(pathToFileURL(bundle))).find((scenario) => scenario.id === scenarioId);
  if (!task) {
    throw new Error(`Unknown scenario: ${scenarioId}`);
  }
  try {
    task.check();
  } catch (error) {
    if (!task.requiresArrayBase) {
      throw error;
    }
    process.stdout.write(JSON.stringify({ unsupported: error.message }));
    return;
  }

  let checksum = 0;
  let cursor = 0;
  function batch(count) {
    const start = performance.now();
    for (let i = 0; i < count; i++) {
      checksum = (checksum + task.run(cursor++).length) | 0;
    }
    return performance.now() - start;
  }

  // Warm the same task that will be measured; calibrate outside the timed samples.
  let count = 256;
  const warmupUntil = performance.now() + 150;
  while (performance.now() < warmupUntil) {
    const elapsed = batch(count);
    if (elapsed < 5) {
      count = Math.min(count * 2, 1_048_576);
    }
  }
  const elapsed = batch(count);
  count = Math.max(32, Math.min(10_000_000, Math.ceil(count * Number(duration) / Math.max(elapsed, 0.001))));
  const samples = [];
  for (let sample = 0; sample < 5; sample++) {
    globalThis.gc?.();
    samples.push(batch(count) * 1e6 / count);
  }
  globalThis.benchmarkChecksum = checksum;
  process.stdout.write(JSON.stringify({ samples, count, checksum }));
}

main().catch((error) => {
  process.stderr.write(`${error.stack}\n`);
  process.exitCode = 1;
});
