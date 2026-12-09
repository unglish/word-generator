# Table size before and after

Bytes. "gzip" is `gzip -9`. Source is the committed JSON. "dist" is what `npx tsc` emits into `dist/core/writers/data/`,
measured on a boat.dev sandbox at each commit after `npm ci` (tsc re-emits JSON with whitespace, so it is larger
than the source).

| Table | main source | main source gzip | branch source | branch source gzip |
| --- | ---: | ---: | ---: | ---: |
| pair trigram (v1 → v2) |   182095 |    57155 |   407256 |   129979 |
| pair bigram v1 | 40920 | 15308 | 40920 (same bytes) | 15308 |
| control v1 | 7091 | 2808 | 7091 (same bytes) | 2808 |

| In dist | main | main gzip | branch | branch gzip |
| --- | ---: | ---: | ---: | ---: |
| pair trigram (v1 → v2) | 248200 | 60696 | 551629 | 137321 |
| pair bigram v1 | 54254 | 15954 | 54254 | 15954 |
| control v1 | 8904 | 2902 | 8904 | 2902 |
| whole `dist` (du -sb) | 2076613 | 455493 (tar, gzip -9) | 2387803 | 532850 (tar, gzip -9) |

The v2 table adds 3,022 letter-and-pair histories, 554 two-letter histories and 27 one-letter histories to the
6,117 two-pair histories v1 had. No count is pruned.
