# Held-out English word generation comparison

The validation cohort contains five matched random streams of 10,000 words each. Both engines ran in lexicon mode with morphology enabled and full traces. The candidate was selected before this cohort was scored. The FU5 runtime consists of the opt-in engine at `645a40ffaa51804f3412bd24067b4009d2944d60` plus the two runtime changes from `ee55a68b` that enforce custom-variety constraints. All 50,000 archived full traces in each arm are byte-identical before and after those two changes. The compressed shard SHA-256 values are in the two equivalence JSON files.

| Held-out measure | Legacy weighted | Joint rime and onset |
| --- | ---: | ---: |
| Median adjacent-phone dictionary percentile | 27.862 | 40.523 |
| Adjacent-phone scores below the 10th percentile | 24.39% | 16.08% |
| Median three-phone dictionary percentile | 5.649 | 14.561 |
| Words containing a rare dictionary pair | 7.22% | 4.70% |
| Exact dictionary pronunciations | 4.96% | 6.63% |
| Exact dictionary spellings | 3.47% | 3.90% |
| Distinct spellings in 50,000 draws | 48,352 | 47,948 |
| Root syllables retaining their drawn rime on the surface | 67.51% | 72.28% |
| Mean spelling length in letters | 7.8446 | 7.8409 |
| Mean root attempts | 2.918 | 2.580 |
| 95th percentile of root attempts | 10 | 7 |
| Words returning a fallback after 20 unsuccessful attempts | 1,396 | 727 |
| Selected roots outside the configured letter-length band | 24 | 18 |

All five adjacent-phone percentile gains were positive, ranging from 12.184 to 13.460 percentile points. All 50,000 comparisons kept the same realized root syllable count. All eight quality invariant counts matched exactly. Seven recorded zero violations. The orthography trace comparison flagged 25,713 draws per arm. For example, the first legacy validation stream includes a suffix trace whose base is `schurnas` and emitted form is `schurnazzes`.

The pinned validation seeds are 343148695, 588155434, 3368386746, 3898123730 and 1246218775. On each arm the scorer projected all 50,000 outputs. Three legacy outputs and five candidate outputs lacked peers for the percentile calculation. The scorer, reference dictionary, fold assignment, thresholds and transformations are the project's existing UCI implementation. The E4b packet command selected the reserved cohort with its explicit `--cohort validation` flag. The development cohort remains its default. The capture manifests retain their validation labels. No source-frequency result was used to tune the engine.

The UCI report and paired examples are in `fu5-uci.md`. Reproduce from a clean final candidate checkout with `bash reproduce-validation.sh /path/to/checkout /absolute/new/output`.
