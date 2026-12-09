# Time per root and per word, main against the branch

Measured as the earlier `speed.json`: microseconds, median of 5 alternating runs in one process after a warm-up run.
Writer: the 5,000 fixed roots (seeds 604000 + 25·i) spelled through `writeRoot` without a trace. Generator: 2,000 words
(seeds 900000..901999) from the writer's config. main and the branch are loaded side by side and alternate run by run.
The machine was heavily loaded (load average 260–430 during the run), so single runs vary by up to 3×; compare the
lowest runs as well as the medians.

| | Writer per root, median | lowest | Generator per word, median | lowest |
| --- | ---: | ---: | ---: | ---: |
| before fitted-pair-bigram | 43.7 | 33.7 | 153.8 | 113.0 |
| before fitted-pair-trigram | 96.4 | 74.4 | 352.9 | 194.3 |
| after fitted-pair-bigram | 51.1 | 35.5 | 156.8 | 112.2 |
| after fitted-pair-trigram | 272.1 | 226.6 | 603.6 | 500.3 |

Every run, in run order:

- writerPerRoot, before fitted-pair-bigram: 64.3, 54.5, 43.7, 36.8, 33.7
- writerPerRoot, before fitted-pair-trigram: 231.3, 124.7, 96.4, 83.6, 74.4
- writerPerRoot, after fitted-pair-bigram: 113.5, 52.8, 51.1, 37.1, 35.5
- writerPerRoot, after fitted-pair-trigram: 818.2, 339.9, 272.1, 240.6, 226.6
- generatorPerWord, before fitted-pair-bigram: 394.8, 213.7, 153.8, 138.7, 113.0
- generatorPerWord, before fitted-pair-trigram: 603.8, 384.6, 352.9, 216.0, 194.3
- generatorPerWord, after fitted-pair-bigram: 642.6, 195.7, 156.8, 121.3, 112.2
- generatorPerWord, after fitted-pair-trigram: 1735.4, 921.9, 603.6, 500.3, 564.8

An earlier run, before the chain shared levels across contexts (same probe, load near 970), had the branch
trigram at 972.1 µs per root against 184 on main. The committed code is the faster one above.
