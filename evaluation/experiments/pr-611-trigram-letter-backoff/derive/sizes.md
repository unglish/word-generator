# Table sizes

Bytes; gzip is `gzip -9` on the bytes. Source: the committed JSON. dist: what `npx tsc` emits into
`core/writers/data/`, measured on the boat.dev gate sandbox at 44d598fb and at main fd7d3262 (see `gate.md`).

| Table | main source | main gzip | 44d598fb source | 44d598fb gzip | Same blob |
| --- | ---: | ---: | ---: | ---: | --- |
| fitted-pair-trigram-v1.json | 182095 | 57155 | 182095 | 57155 | yes |
| fitted-pair-bigram-v1.json | 40920 | 15281 | 40920 | 15281 | yes |
| fitted-writer-v1.json | 7091 | 2786 | 7091 | 2786 | yes |

| In dist | main | main gzip | 44d598fb | 44d598fb gzip |
| --- | ---: | ---: | ---: | ---: |
| fitted-pair-trigram-v1.json | 248200 | 60696 | 248200 | 60696 |
| fitted-pair-bigram-v1.json | 54254 | 15954 | 54254 | 15954 |
| fitted-writer-v1.json | 8904 | 2902 | 8904 | 2902 |

The emitted trigram JSON is byte-identical (`cmp`). At 3603adf0 the trigram table was
`fitted-pair-trigram-v2.json`: 407256 bytes source (129951 gzipped), 551629 in dist (137321 gzipped, the first
worker's measure). `git diff origin/main -- src/core/writers/data/ evaluation/corpus/` is empty, and so is
`evaluation/` as a whole.
