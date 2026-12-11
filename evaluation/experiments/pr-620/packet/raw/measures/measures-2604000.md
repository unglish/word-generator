# Guide measures, 20000 words from seed 2604000

Made at `f2149f579dbae59c76919e6e16f851a9c7a782ca`. `generateWord({ seed, trace: true })` for every seed in order. Left: `createGenerator(englishConfig)`. Right: the same config with `writer: "fitted-pair-trigram"`, `gapSpellings: []` and no `doubling.medialOnset`. A real word is a spelling in CMU (117493 spellings). A duplicate is a word that already appeared earlier in the same 20,000.

| Measure | today | fitted-pair-trigram |
| --- | ---: | ---: |
| throws | 0 | 0 |
| real words | 1223 (6.12%) | 1629 (8.14%) |
| distinct real words | 1055 | 1412 |
| duplicates | 445 (2.23%) | 461 (2.31%) |
| letters per word (mean) | 7.84 | 7.94 |
| words over a spelling budget before the respelling and cap | 252 (1.26%) | 258 (1.29%) |
| words still over a budget after them | 221 (1.10%) | 258 (1.29%) |
|   over before: consonantGraphemes | 4 | 2 |
|   over before: consonantLetters | 12 | 5 |
|   over before: finalConsonantLetters | 115 | 98 |
|   over before: vowelLetters | 126 | 156 |
| words with an x | 86 (0.43%) | 275 (1.38%) |
| ms per word, no trace (median of 3 passes) | 0.0902 | 0.2973 |
| ms per word, no trace (all passes) | 0.0941, 0.0902, 0.0901 | 0.3040, 0.2961, 0.2973 |
| ms per word, with trace (one pass) | 0.2709 | 0.4266 |

Throughput ratio, trigram over today, no trace: 3.29×.

- today, words with an x (first 15): rixtob, dixilard, rulextaing, vinxticks, xanjintick, mocsixtan, howntitoax, obstiexts, dirnanxerring, sunxtaned, ixeeldity, rexanses, shaxissed, strexuing, scunxlecting
- today, real words of 7 letters or more (first 12): staying, coffing, grinned, hacking, pouting, thawing, squashed, holding, dressing, lettish, undocking, gripping
- fitted-pair-trigram, words with an x (first 15): rextub, dexilard, cadstrox, rullextaing, excerging, bexcrig, rouxs, swixpastly, xangintick, mucksixton, rexcersed, dexiciate, quarixtiing, pexpos, dexples
- fitted-pair-trigram, real words of 7 letters or more (first 12): chicken, boggles, pulling, sheaves, pounding, outsides, converses, mocking, sharing, bullion, weighted, slumber

## Letters per word

| letters | today | fitted-pair-trigram |
| ---: | ---: | ---: |
| 2 | 0.09% | 0.01% |
| 3 | 0.40% | 0.23% |
| 4 | 4.03% | 3.63% |
| 5 | 9.88% | 7.96% |
| 6 | 16.25% | 15.94% |
| 7 | 17.81% | 18.83% |
| 8 | 16.89% | 17.61% |
| 9 | 12.89% | 13.65% |
| 10 | 9.38% | 9.50% |
| 11 | 5.40% | 5.57% |
| 12 | 3.42% | 3.35% |
| 13 | 1.88% | 2.02% |
| 14 | 0.99% | 1.01% |
| 15 | 0.41% | 0.42% |
| 16 | 0.20% | 0.17% |
| 17 | 0.04% | 0.08% |
| 18 | 0.04% | 0.03% |
| 19 | 0.01% | 0.01% |
| 20 | 0.00% | 0.01% |
