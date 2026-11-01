# Benchmarks

See [recorded measurements](RESULTS.md) for the upstream fixes and normalization
optimization measured against v1.7.0.

Run the built package against a Git revision with the same installed toolchain:

```sh
pnpm benchmark --baseline-ref bb02cad
```

The existing `benchmark` package script builds the working tree first. The runner
exports the baseline revision into a temporary directory, links the installed
dependencies, builds it, and removes the temporary checkout when finished. It
does not change your branch or install dependencies. Baselines must use this
repository's `.config/tsdown.config.ts` and `dist/index.mjs` layout.

To compare two bundles or focus on one workload:

```sh
node benchmark/run.mjs --baseline /absolute/path/before.mjs --filter compound
pnpm benchmark --baseline-ref HEAD --rounds 9 --sample-ms 30 --output .benchmark/comparison.json
```

Without a baseline, `pnpm benchmark` measures the current build. Reports default
to `.benchmark/results.json`, which is ignored by Git. A current build that fails
a workload's output check makes the command fail.

## Workloads and measurements

The suite covers recipe construction plus first use, repeated plain and variant
calls, default and changing compound conditions, one-slot and all-slot renders,
slot variant overrides, held slot functions, nested arrays, and `cn`.
Construction workloads use a new recipe each operation, with a warmed JavaScript
engine. They do not measure process startup.

Every workload checks exact output before timing. The array-base workload is
marked unsupported for baselines that drop those classes. Its incomplete output
cannot be compared with a corrected implementation's output.

Each task and implementation runs in a fresh Node process for each round. The
default is seven rounds. Each process warms the workload for 150 ms, calibrates
its batch size, and measures five batches targeting 20 ms each. Garbage
collection runs before each sample, outside the timer. Scenario and implementation
order alternate each round. Run on an otherwise idle machine, using the same
Node version, power mode, and background workload.

Results include every sample, batch sizes, round medians, bundle hashes and sizes,
the current Git revision and dirty state, and the Node, operating system, and CPU.
Times include the workload call and checksum overhead. Loop overhead is not
subtracted. These are Node microbenchmarks, not browser render measurements.

The table reports the median round time in nanoseconds per operation. Speedup is
the median of paired baseline/current round ratios. These two calculations need
not give the same ratio. A result is labeled `faster` only if every paired round
is more than 5% faster. `slower` uses the corresponding regression threshold.
Everything else is `inconclusive`. The full ratio range is saved in JSON; it is
an observed range, not a confidence interval. Repeat a comparison before making
a speed claim. There is no aggregate score that hides slower workloads.

## Upstream compatibility changes

Array variant and compound classes now apply to the implicit `base` slot in
slotted recipes, matching upstream Tailwind Variants v4. Other slots receive
classes only through slot maps. Nested arrays and falsy entries work as they do
in other class positions.

Types now accept the implicit `base` slot without an explicit `base` option,
inherited slot targets and slot maps in compounds, and array conditions on
inherited variants. `compoundSlots` validates against variants and slots inferred
from the recipe and its parent; it does not infer new variant options itself.
These type corrections have no runtime performance effect.
