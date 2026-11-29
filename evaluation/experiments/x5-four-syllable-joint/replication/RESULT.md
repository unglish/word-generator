# Replication result for arm O

Failed or pending gates apply in the following cells.

- production/lexicon-bare, fourOnlyNI

## Pronunciation

| Profile | Polysyllabic vs A (95% CI) | Positive blocks | Scored four-root pairs | Four-root vs C (95% CI) |
| --- | --- | --- | --- | --- |
| control/lexicon-bare | +0.994 [+0.880, +1.109] | 15 | 10833 | -0.342 [-0.408, -0.275] |
| control/lexicon-default | +0.677 [+0.585, +0.768] | 15 | 10890 | -0.240 [-0.306, -0.172] |
| production/lexicon-bare | +0.894 [+0.781, +1.007] | 15 | 10833 | -0.341 [-0.509, -0.171] |
| production/lexicon-default | +0.594 [+0.485, +0.702] | 15 | 10890 | -0.199 [-0.312, -0.084] |

## Bare production rhythm

| Metric | Dictionary | Candidate | Difference (pp) |
| --- | --- | --- | --- |
| secondary/2 | 2,064/7,583 (27.22%) | 26,101/95,201 (27.42%) | +0.20 |
| secondary/3 | 2,176/5,342 (40.73%) | 12,699/31,320 (40.55%) | -0.19 |
| secondary/4 | 1,821/2,957 (61.58%) | 6,380/10,833 (58.89%) | -2.69 |
| adjacency | 265/1,821 (14.55%) | 846/6,380 (13.26%) | -1.29 |
| contour/0010 | 51/2,957 (1.72%) | 376/10,833 (3.47%) | +1.75 |
| contour/0012 | 1/2,957 (0.03%) | 110/10,833 (1.02%) | +0.98 |
| contour/0100 | 931/2,957 (31.48%) | 3,230/10,833 (29.82%) | -1.67 |
| contour/0102 | 207/2,957 (7.00%) | 564/10,833 (5.21%) | -1.79 |
| contour/0120 | 15/2,957 (0.51%) | 157/10,833 (1.45%) | +0.94 |
| contour/0201 | 9/2,957 (0.30%) | 1/10,833 (0.01%) | -0.30 |
| contour/0210 | 5/2,957 (0.17%) | 0/10,833 (0.00%) | -0.17 |
| contour/1000 | 127/2,957 (4.29%) | 834/10,833 (7.70%) | +3.40 |
| contour/1002 | 32/2,957 (1.08%) | 535/10,833 (4.94%) | +3.86 |
| contour/1020 | 421/2,957 (14.24%) | 1,166/10,833 (10.76%) | -3.47 |
| contour/1200 | 7/2,957 (0.24%) | 0/10,833 (0.00%) | -0.24 |
| contour/2001 | 15/2,957 (0.51%) | 450/10,833 (4.15%) | +3.65 |
| contour/2010 | 870/2,957 (29.42%) | 2,818/10,833 (26.01%) | -3.41 |
| contour/2100 | 130/2,957 (4.40%) | 579/10,833 (5.34%) | +0.95 |
| primary/1 | 623/2,957 (21.07%) | 2,535/10,833 (23.40%) | +2.33 |
| secondarySlot/1 | 1,114/1,925 (57.87%) | 3,847/6,380 (60.30%) | +2.43 |
| primary/2 | 1,348/2,957 (45.59%) | 4,530/10,833 (41.82%) | -3.77 |
| secondarySlot/2 | 53/1,925 (2.75%) | 1/6,380 (0.02%) | -2.74 |
| primary/3 | 989/2,957 (33.45%) | 3,304/10,833 (30.50%) | -2.95 |
| secondarySlot/3 | 456/1,925 (23.69%) | 1,323/6,380 (20.74%) | -2.95 |
| primary/4 | 29/2,957 (0.98%) | 464/10,833 (4.28%) | +3.30 |
| secondarySlot/4 | 302/1,925 (15.69%) | 1,209/6,380 (18.95%) | +3.26 |

## Runtime and generator behavior

| Profile | Returned root counts 2 / 3 / 4 | Attempts vs A | Fallback vs A (pp) | Rime survival vs B (pp) | Untraced throughput vs A |
| --- | --- | --- | --- | --- | --- |
| control/lexicon-bare | 95,201 / 31,320 / 10,833 | -0.022% | -0.007 | +11.95 | -2.77% |
| control/lexicon-default | 95,402 / 31,289 / 10,891 | -0.040% | -0.011 | +11.99 | -3.93% |
| production/lexicon-bare | 95,201 / 31,320 / 10,833 | +0.247% | -0.010 | +12.18 | -4.25% |
| production/lexicon-default | 95,402 / 31,289 / 10,891 | +0.226% | -0.017 | +12.12 | -2.86% |

## Phone and operation parity

| Profile | Out-of-scope matches | Identical raw proposals | Same winner and phones | Same winner and one vowel change | Selected preview fallbacks |
| --- | --- | --- | --- | --- | --- |
| control/lexicon-bare | 169167 | 23900 | 10017 | 816 | 14 |
| control/lexicon-default | 169109 | 24104 | 10118 | 773 | 26 |
| production/lexicon-bare | 169167 | 27020 | 9763 | 786 | 13 |
| production/lexicon-default | 169109 | 27223 | 9841 | 744 | 26 |

