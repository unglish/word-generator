# Speed

Microseconds. Measured on this machine at load average 2–5 (quiet), unlike the first worker's run at 260–430.

## The first worker's probe, 3603adf0 (before) against 44d598fb (after)

`probes/speed.ts` unchanged: 5,000 fixed roots through `writeRoot` without a trace, 2,000 words, median of 5 alternating runs. `speed-ref-vs-after.json`.

| | before | after |
| --- | ---: | ---: |
| writer per root, fitted-pair-bigram | 34.5 | 34.6 |
| generator per word, fitted-pair-bigram | 114.8 | 112.2 |
| writer per root, fitted-pair-trigram | 227 | 229.2 |
| generator per word, fitted-pair-trigram | 525.5 | 530.9 |

## Trigram: main, 3603adf0 and 44d598fb side by side

`probes/variant-speed.ts`, 7 alternating runs. `speed-trigram-three-way.json`.

| | writer median | writer lowest | generator median | generator lowest |
| --- | ---: | ---: | ---: | ---: |
| main fd7d3262 | 73.7 | 69.8 | 198.9 | 181.8 |
| 3603adf0 | 237.4 | 217.3 | 539.2 | 486.3 |
| 44d598fb | 234.9 | 215 | 537.8 | 488 |

## Building the trigram writer once

`build-time.txt`: `probes/build-time.ts`, 7 fresh processes each; the first build after the tables are imported, and the median of 20 more.
`load-and-build.txt`: `probes/load-and-build.ts`, 7 fresh processes each; from the first import of the package (every table parsed) to a built trigram writer.

| | first build, median of 7 (ms) | later builds (ms) | import + build, median of 7 (ms) |
| --- | ---: | ---: | ---: |
| main fd7d3262 | 3.35 | 1.8–2.0 | 31.6 |
| 3603adf0 | 5.53 | 3.5–3.8 | 35.6 |
| 44d598fb | 9.97 | 6.4–7.4 | 38.1 |

Summing the levels adds about 4.5 ms to each build. The smaller table saves about 2 ms of import. Net one-off cost against 3603adf0: about 2.5 ms per process.

## What the chain's speed code still buys

Each variant is 44d598fb's chain with one piece taken out (`probes/variants.py` writes them). Every variant's trigram digest equals 3603adf0. Trigram, 7 alternating runs, two separate runs.

| Variant | writer median | writer lowest | generator median | generator lowest |
| --- | ---: | ---: | ---: | ---: |
| 3603adf0 (run 1) | 226.4 | 208.9 | 505.6 | 469 |
| A: as committed (run 1) | 229.6 | 208.4 | 525.5 | 473.3 |
| B: no shared lowest levels (run 1) | 260 | 237.2 | 586 | 533.2 |
| C: B, and no context cache across roots (run 1) | 492 | 461 | 1044.8 | 977.1 |
| D: no grouping of states by context (run 1) | 645.1 | 609.1 | 1325.3 | 1276.5 |
| A: as committed (run 2) | 237.1 | 213.4 | 521 | 487.4 |
| E: no merging of contexts with the same levels (run 2) | 260.9 | 244.2 | 582 | 542.5 |
| F: E, and no shared lowest levels (run 2) | 349.4 | 325.6 | 751.6 | 740.2 |
| B: no shared lowest levels (run 2) | 268.7 | 242.9 | 600.4 | 566.7 |

Every piece pays. Without the cache across roots, writer time doubles. Without merging contexts that have the same levels, it rises about 10%; without sharing the lowest levels, about 13%; without both, about 47%. All are kept.

The "after" and variant checkouts were taken at 11c8bbe9, which differs from 44d598fb by one comment line.
