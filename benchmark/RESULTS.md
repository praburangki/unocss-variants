# Upstream fixes and normalization measurements

Measured on 2026-11-01 with Node v24.22.1 on macOS arm64, Apple M6.
Both implementations used tsdown 0.23.3, TypeScript 6.0.3, and the same installed
dependencies. See [methodology](README.md) for the sampling and verdict rules.

The correctness changes apply array classes to the implicit base slot and fix
inherited compound and implicit-base types. A correctness-only comparison did
not demonstrate a consistent speed improvement. Those changes are retained for
their corrected behavior. Type changes do not affect runtime speed.

Profiling identified repeated class joining and whitespace scanning in the
invocation path. Replacing the JavaScript character scan with a regular-expression
check produced repeatable gains on several workloads. This is the only separate
performance optimization retained. It also catches Unicode whitespace that the
previous scan missed. Existing empty-result behavior remains unchanged.

## Recorded comparisons

The v1.7.0 comparison used this command:

```sh
pnpm benchmark --baseline-ref bb02cad --rounds 9 --sample-ms 30 --output benchmark/results/2026-11-01-v1.7.0.json
```

The normalization-only baseline used the final source with just `src/utils.ts`
restored from `bb02cad`. A directory comparison confirmed that this was the only
source difference. Both bundles therefore include the correctness fixes. This
comparison used the same nine-round, five-sample, 30-ms settings with `--baseline`.

| Workload | Versus v1.7.0 | Verdict | Normalization only | Verdict |
| --- | ---: | --- | ---: | --- |
| Construct plain recipe and call | 1.06x | Inconclusive | 1.03x | Inconclusive |
| Construct variant recipe and call | 1.11x | Inconclusive | 1.13x | Inconclusive |
| Plain call with class override | 1.34x | Faster | 1.29x | Faster |
| Default variants | 1.22x | Faster | 1.24x | Faster |
| Changing variants | 1.19x | Inconclusive | 1.20x | Faster |
| Default compound conditions | 1.15x | Inconclusive | 1.18x | Inconclusive |
| Changing compound conditions | 1.18x | Inconclusive | 1.13x | Inconclusive |
| Read one slot | 1.04x | Inconclusive | 1.12x | Inconclusive |
| Read all slots | 1.08x | Inconclusive | 1.12x | Inconclusive |
| Slot variant override | 1.07x | Inconclusive | 0.97x | Inconclusive |
| Held slot class override | 1.64x | Faster | 1.37x | Faster |
| Array classes on base | Unsupported in baseline | Not compared | 0.92x | Inconclusive |
| Nested `cn` inputs | 1.13x | Inconclusive | 1.16x | Inconclusive |
| Whitespace-heavy `cn` inputs | 1.02x | Inconclusive | 0.87x | Inconclusive |

Speedups are median paired-round ratios. A faster verdict requires more than a
5% gain in every paired round. An inconclusive result is not evidence of a gain.
In particular, the array workload's incomplete output on v1.7.0 is not credited
as a performance result.

The whitespace-heavy case had a slower median in the normalization-only run.
A follow-up with 15 rounds and five 100-ms samples per round returned a 0.97x
paired median and remained inconclusive. No consistent improvement is claimed
for this path. These results do not establish a speedup for every workload or
for browser rendering.

The runtime bundle shrank from 7,414 to 7,195 bytes, or from 2,554 to 2,486 bytes
after gzip. All 109 tests, type checking, and the build passed.

Raw measurements, including every sample and bundle hashes:

- [v1.7.0 comparison](results/2026-11-01-v1.7.0.json)
- [Normalization-only comparison](results/2026-11-01-normalization.json)
- [Whitespace follow-up](results/2026-11-01-whitespace-check.json)
