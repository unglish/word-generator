# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `e3-restack-legacy-weighted` | `0a5e86a1ed1c6cb194bc4da53ad8d4add766a8c4` (clean) · source `4a5a1d27a860714035823b256c8c0714caf9c24a106b4eea4c8f6273ee4d9ea8` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `e3-restack-independent` | `0a5e86a1ed1c6cb194bc4da53ad8d4add766a8c4` (clean) · source `4a5a1d27a860714035823b256c8c0714caf9c24a106b4eea4c8f6273ee4d9ea8` | `375a4bf1cd380237f309f853e6995a924ee85290ffd9ee8d09f5857ed2f6ab2f` | `independent` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `987d6348c6f88d37db623ddc4b371e11ccaf290bf79f60d7bf7bb9068940c66b`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49989 | 49980 | 49976 | 49971/50000 | 0 | 0 | 25567 |
| Before root 1 | 10710 | 10701 | 10694 | 10689 | 10686/10710 | 0 | 0 | 4967 |
| Before root 2 | 26554 | 26553 | 26551 | 26552 | 26550/26554 | 0 | 0 | 15421 |
| Before root 3 | 8769 | 8768 | 8768 | 8768 | 8768/8769 | 0 | 0 | 3668 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 970 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 541 |
| Seed 69212153 | 10000 | 9999 | 9997 | 9996 | 9994/10000 | 0 | 0 | 5055 |
| Seed 101601885 | 10000 | 9998 | 9998 | 9996 | 9995/10000 | 0 | 0 | 5108 |
| Seed 3921817393 | 10000 | 9998 | 9994 | 9994 | 9994/10000 | 0 | 0 | 5100 |
| Seed 3948943232 | 10000 | 9997 | 9996 | 9995 | 9993/10000 | 0 | 0 | 5175 |
| Seed 2089697863 | 10000 | 9997 | 9995 | 9995 | 9995/10000 | 0 | 0 | 5129 |

Showing 20 of 49989 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ | `feenbank` /ˈfi:n.bəŋk/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `f` · aspiration events differ |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ | `athufes` /ˈeɪ.θufs/ | spelling, IPA, projected phones | Same winning attempt 1 · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `eɪ` · aspiration events differ |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ | `radeesh` /ˈrædˌi:ʃ/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `v`, after `r` |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ | `pivaring` /ˈpʰɪ.vɚ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 6, after 5) · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `p` · retry count changed · hiatus events differ · aspiration events differ |
| 69212153/4 | `sigedas` /ˈsaɪdʒˌdɑz/ | `hergige` /ˈhɛrˌdʒaɪdʒ/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `h` |
| 69212153/5 | `bivogral` /ˈbɪ.və.grəl/ | `sapusporsh` /ˈsæ.pʰu.spɚʃ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed · aspiration events differ |
| 69212153/6 | `tocur` /ˈtʰɑ.kɚ/ | `lasha` /ˈlæ.ʃə/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 7) · `generateSyllables` (after), syllable 1, onset 1 before `t`, after `l` · retry count changed · aspiration events differ |
| 69212153/7 | `ergast` /ˈɛr.gəst/ | `ihyact` /ˈɪ.hjəkt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 69212153/8 | `hoce` /hʌs/ | `dock` /dʌk/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 69212153/9 | `fosh` /fɔʃ/ | `pach` /pʰætʃ/ | spelling, IPA, projected phones | Same winning attempt 1 · `generateSyllables` (after), syllable 1, onset 1 before `f`, after `p` · aspiration events differ |
| 69212153/10 | `spaw` /spɔ/ | `pyoo` /pʰju/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · aspiration events differ |
| 69212153/11 | `rissed` /rɪst/ | `vised` /vaɪzd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `v` · retry count changed |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `fyoqays` /ˈfjəʊk.eɪz/ | spelling, IPA, projected phones | Same winning attempt 2 · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `f` |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnescruking` /ˌʌnˈni:.skruk.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `w`, after `n` · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `geeks` /gi:ks/ | spelling, IPA, projected phones | Same winning attempt 2 · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `g` |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `kigroos` /ˈkʰɪ.gruz/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `fintaguint` /ˈfɪnˌtʰæg.ɪnt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `scrinsafs` /ˈskrɪn.səfs/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɔ`, after `ɪ` · retry count changed |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `coumpint` /ˈkʰaʊmˌpʰaɪnt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `incirmths` /ˌɪnˈsaɪrmθs/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `s` |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281111. Repeats count at every position within a word.

1089 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `S T` | 2740 | 4818 | +2078 | 97.656 | 171.391 |
| `IH N` | 2460 | 3959 | +1499 | 87.676 | 140.834 |
| `AH N` | 4028 | 5223 | +1195 | 143.561 | 185.798 |
| `P R` | 876 | 1635 | +759 | 31.221 | 58.162 |
| `ER N` | 1264 | 2017 | +753 | 45.050 | 71.751 |
| `AH K` | 2599 | 1635 | -964 | 92.630 | 58.162 |
| `B R` | 1293 | 601 | -692 | 46.083 | 21.379 |
| `AH T` | 2794 | 2153 | -641 | 99.580 | 76.589 |
| `K T` | 1699 | 1134 | -565 | 60.554 | 40.340 |
| `T W` | 672 | 135 | -537 | 23.951 | 4.802 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 5 | 49.460 | 32.624 | 11126/49995 | 3.959 | 4.692 | -2.133 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 57.236 | 53.807 | 754/10710 | -0.253 | -0.590 | 0.037 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 51.258 | 32.699 | 5269/26554 | 7.452 | 6.201 | -3.431 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 40.819 | 20.000 | 2991/8769 | 1.212 | 2.997 | -2.075 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 29.260 | 9.770 | 1503/2969 | -3.840 | -0.163 | 0.438 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 5 | 22.492 | 5.000 | 609/993 | -7.911 | -1.417 | 1.028 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 6.020 | 29261/49995 (58.53%) | 3662/50000 (7.32%) | 2546/50000 (5.09%) | 1557/50000 (3.11%) | 0.62% to 0.81% (mean 0.71%) per seed | 0.70% to 1.18% (mean 0.97%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 6.148 | 5860/9998 (58.61%) | 725/10000 (7.25%) | 490/10000 (4.90%) | 318/10000 (3.18%) | 81/10000 (0.81%) | 115/10000 (1.15%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 5.962 | 5855/9998 (58.56%) | 770/10000 (7.70%) | 487/10000 (4.87%) | 321/10000 (3.21%) | 65/10000 (0.65%) | 70/10000 (0.70%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 5.664 | 5945/10000 (59.45%) | 721/10000 (7.21%) | 508/10000 (5.08%) | 318/10000 (3.18%) | 68/10000 (0.68%) | 97/10000 (0.97%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 6.240 | 5789/10000 (57.89%) | 718/10000 (7.18%) | 557/10000 (5.57%) | 312/10000 (3.12%) | 80/10000 (0.80%) | 118/10000 (1.18%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 6.154 | 5812/9999 (58.13%) | 728/10000 (7.28%) | 504/10000 (5.04%) | 288/10000 (2.88%) | 62/10000 (0.62%) | 86/10000 (0.86%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 5.664 to 6.240 (mean 6.034) | -0.050 to 0.473 (mean 0.281) | 0.261 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 57.89% to 59.45% (mean 58.53%) | -1.46 to +0.35 (mean -0.84) | -0.84 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 7.18% to 7.70% (mean 7.32%) | +0.09 to +0.71 (mean +0.34) | +0.34 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 4.87% to 5.57% (mean 5.09%) | -0.57 to +0.26 (mean -0.11) | -0.11 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 2.88% to 3.21% (mean 3.11%) | -0.53 to +0.01 (mean -0.32) | -0.32 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 0.62% to 0.81% (mean 0.71%) | -0.31 to +0.02 (mean -0.18) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 0.70% to 1.18% (mean 0.97%) | -0.32 to +0.19 (mean -0.02) | — |

258 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 230 |
| before | `IY NG` | 1 | 179 | 178 |
| before | `L L` | 3 | 114 | 94 |
| before | `OW NG` | 0 | 111 | 90 |
| before | `F K` | 4 | 100 | 13 |
| before | `Y EY` | 4 | 98 | 100 |
| before | `V UW` | 2 | 86 | 78 |
| before | `AW K` | 0 | 77 | 92 |
| before | `Y AY` | 1 | 75 | 59 |
| before | `AY NG` | 0 | 73 | 89 |
| after | `UH N` | 4 | 248 | 230 |
| after | `NG AH` | 4 | 71 | 190 |
| after | `IY NG` | 1 | 179 | 178 |
| after | `AH IH` | 1 | 72 | 150 |
| after | `AY SH` | 0 | 73 | 138 |
| after | `EY NG` | 0 | 69 | 111 |
| after | `Y EY` | 4 | 98 | 100 |
| after | `L L` | 3 | 114 | 94 |
| after | `AW K` | 0 | 77 | 92 |
| after | `OW NG` | 0 | 111 | 90 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 1.650 | 9998 | 1.409 | 9998 |
| 101601885 | 1.912 | 9998 | 1.505 | 9998 |
| 3921817393 | 1.422 | 10000 | 1.641 | 10000 |
| 3948943232 | 1.684 | 9999 | 1.226 | 9999 |
| 2089697863 | 1.289 | 9999 | 1.709 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 3.150 to 4.958 (5 seeds) | 3.755 to 5.459 (5 seeds) | -2.520 to -1.672 (5 seeds) |
| 1 | -0.551 to 0.631 (5 seeds) | -2.144 to 0.753 (5 seeds) | -0.839 to 0.763 (5 seeds) |
| 2 | 6.623 to 8.432 (5 seeds) | 5.337 to 7.063 (5 seeds) | -3.817 to -2.687 (5 seeds) |
| 3 | -0.669 to 3.782 (5 seeds) | 2.296 to 3.544 (5 seeds) | -3.354 to -1.339 (5 seeds) |
| 4 | -7.362 to -0.762 (5 seeds) | -2.389 to 1.156 (5 seeds) | -1.794 to 3.345 (5 seeds) |
| 5+ | -11.909 to -4.635 (5 seeds) | -3.745 to 1.988 (5 seeds) | -7.332 to 7.459 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 2 | 49.130 | 32.248 | 2220/9998 | 3.348 | 4.098 | -1.988 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 58.177 | 53.302 | 145/2120 | 0.631 | -1.782 | 0.425 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 50.383 | 32.526 | 1064/5337 | 6.796 | 5.337 | -3.167 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 40.404 | 19.978 | 588/1729 | -0.432 | 2.495 | -2.082 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 27.309 | 9.812 | 314/616 | -6.535 | -0.561 | 1.948 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 2 | 25.890 | 6.766 | 109/196 | -5.127 | 1.988 | -7.332 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 2 | 49.444 | 32.490 | 2244/9998 | 4.958 | 5.159 | -2.136 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 57.126 | 53.944 | 166/2195 | 0.604 | 0.753 | 0.137 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 51.328 | 32.308 | 1062/5298 | 8.111 | 6.131 | -3.794 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 40.687 | 20.295 | 606/1724 | 3.782 | 3.544 | -1.682 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 29.442 | 10.841 | 279/578 | -0.884 | 0.223 | -0.173 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 2 | 19.000 | 4.813 | 131/203 | -11.909 | -2.368 | 7.459 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 48.806 | 33.178 | 2237/10000 | 3.674 | 5.459 | -2.350 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 57.097 | 53.367 | 143/2145 | -0.353 | -0.764 | -0.839 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 51.080 | 32.947 | 1017/5241 | 8.432 | 6.570 | -3.702 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 39.739 | 19.771 | 632/1792 | -0.669 | 3.488 | -1.339 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 27.518 | 9.449 | 313/613 | -7.362 | 0.562 | -1.794 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 21.972 | 4.255 | 132/209 | -9.278 | -3.745 | 5.742 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 0 | 50.324 | 32.503 | 2201/10000 | 3.150 | 3.755 | -1.672 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 58.032 | 54.158 | 149/2096 | -0.534 | -2.144 | 0.763 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 51.937 | 32.260 | 1068/5359 | 6.623 | 5.521 | -2.687 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 42.070 | 20.629 | 564/1759 | 1.758 | 3.135 | -3.354 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 31.114 | 9.490 | 289/568 | -3.212 | -2.389 | 3.345 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 0 | 23.167 | 5.882 | 131/218 | -6.357 | -0.822 | 0.184 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 49.338 | 32.786 | 2224/9999 | 3.994 | 4.917 | -2.520 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 56.469 | 53.588 | 151/2154 | -0.551 | -0.616 | -0.279 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 51.429 | 33.285 | 1058/5319 | 7.069 | 7.063 | -3.817 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 41.395 | 19.300 | 601/1765 | 1.856 | 2.296 | -1.926 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 31.075 | 9.417 | 308/594 | -0.762 | 1.156 | -1.010 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 23.936 | 4.301 | 106/167 | -4.635 | -0.839 | -1.796 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ · root 2 · `S AO N T OW R M` · fold 3 / 1430 peers · U 1.387 / 53.706 · B 1.020 / 14.545 · T -3.810 / 0.559 | `feenbank` /ˈfi:n.bəŋk/ · root 2 · `F IY N B AH NG K` · fold 4 / 1471 peers · U 1.386 / 53.501 · B 1.011 / 2.175 · T -2.948 / 6.594 | -12.370 |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ · root 2 · `IH K OW TH S` · fold 2 / 1396 peers · U 1.166 / 6.805 · B 1.007 / 7.020 · T -3.599 / 1.719 | `athufes` /ˈeɪ.θufs/ · root 2 · `EY TH UW F S` · fold 3 / 1392 peers · U 1.094 / 0.287 · B 1.001 / 0.000 · T -3.698 / 1.293 | -7.020 |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ · root 2 · `V AE CH OW L` · fold 1 / 1389 peers · U 1.168 / 6.911 · B 1.005 / 4.104 · T -4.276 / 0.360 | `radeesh` /ˈrædˌi:ʃ/ · root 2 · `R AE D IY SH` · fold 1 / 1389 peers · U 1.222 / 29.878 · B 1.011 / 19.582 · T -4.056 / 0.432 | 15.479 |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ · root 2 · `HH AH L EY IH NG` · fold 0 / 1543 peers · U 1.301 / 41.478 · B 1.046 / 75.049 · T -2.187 / 63.772 | `pivaring` /ˈpʰɪ.vɚ.ɪŋ/ · root 2 · `P IH V ER IH NG` · fold 2 / 1504 peers · U 1.371 / 75.532 · B 1.049 / 77.660 · T -2.392 / 39.362 | 2.611 |
| 101601885/0 | `insmilled` /ˌɪnˈsmɪld/ · root 1 · `IH N S M IH L D` · fold 3 / 1430 peers · U 1.419 / 69.441 · B 1.051 / 63.077 · T -2.250 / 51.189 | `insquined` /ˌɪnˈskwɪnd/ · root 1 · `IH N S K W IH N D` · fold 3 / 1203 peers · U 1.455 / 53.533 · B 1.061 / 56.276 · T -2.151 / 56.442 | -6.801 |
| 101601885/1 | `cebues` /ˈsɜ.buz/ · root 2 · `S ER B UW Z` · fold 0 / 1430 peers · U 1.216 / 26.713 · B 1.007 / 8.392 · T -3.437 / 3.776 | `gamors` /ˈgeɪ.mɚz/ · root 2 · `G EY M ER Z` · fold 1 / 1389 peers · U 1.209 / 22.606 · B 1.016 / 35.421 · T -2.594 / 28.942 | 27.030 |
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `asieshimunad` /ˈeɪˌsi:.ʃɪ.mun.əd/ · root 5 · `EY S IY SH IH M UW N AH D` · fold 4 / 556 peers · U 1.407 / 2.518 · B 1.021 / 0.360 · T -3.339 / 0.180 | -0.332 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `chastrinted` /ˈkʰeɪˌstrɪnt.ɪd/ · root 2 · `K EY S T R IH N T IH D` · fold 2 / 578 peers · U 1.721 / 89.965 · B 1.130 / 69.896 · T -2.096 / 50.519 | 50.886 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chede` /tʃi:d/ · root 1 · `CH IY D` · fold 1 / 401 peers · U 1.097 / 20.698 · B 1.005 / 46.135 · T -3.704 / 5.736 | -46.371 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebecorlest` /ˌpʰri:ˈbɛ.kɚl.ɪst/ · root 2 · `P R IY B EH K ER L IH S T` · fold 3 / 329 peers · U 1.625 / 27.356 · B 1.068 / 13.982 · T -2.704 / 3.343 | 4.472 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `fyered` /fjɚt/ · root 1 · `F Y ER T` · fold 0 / 930 peers · U 1.157 / 23.978 · B 1.003 / 5.484 · T -4.504 / 0.323 | -86.255 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `rungint` /ˈrʊnˌdʒaɪnt/ · root 2 · `R UH N JH AY N T` · fold 4 / 1471 peers · U 1.358 / 39.905 · B 1.020 / 13.256 · T -3.867 / 0.204 · rare `UH N` | 12.767 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `dichoinive` /ˌdɪˈtʃɔɪn.ɪv/ · root 2 · `D IH CH OY N IH V` · fold 4 / 1471 peers · U 1.328 / 25.765 · B 1.042 / 49.150 · T -3.755 / 0.272 · rare `CH OY` | 6.703 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crol` /kʰrɑl/ · root 1 · `K R AA L` · fold 2 / 976 peers · U 1.235 / 78.893 · B 1.016 / 74.898 · T -2.876 / 19.057 | 0.000 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snudorlan` /ˈsnu.dɚ.lən/ · root 3 · `S N UW D ER L AH N` · fold 4 / 1188 peers · U 1.549 / 87.963 · B 1.073 / 72.054 · T -2.884 / 5.808 | -12.374 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `patimawifich` /pʰæ.tʰə.məˈwɪ.fɪtʃ/ · root 5 · `P AE T AH M AH W IH F IH CH` · fold 3 / 329 peers · U 1.635 / 30.395 · B 1.041 / 1.824 · T -3.690 / 0.000 | 1.824 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `meved` /mɛvd/ · root 1 · `M EH V D` · fold 1 / 998 peers · U 1.188 / 46.092 · B 1.008 / 37.074 · T -3.726 / 1.804 | -42.285 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `hurspipwansing` /hɚˈspɪp.wəns.ɪŋ/ · root 3 · `HH ER S P IH P W AH N S IH NG` · fold 4 / 193 peers · U 1.685 / 23.834 · B 1.156 / 55.959 · T -3.088 / 0.518 | 11.959 |
| 2089697863/2 | `tensborsing` /ˈtʰɛns.bɚs.ɪŋ/ · root 2 · `T EH N S B ER S IH NG` · fold 4 / 906 peers · U 1.506 / 41.060 · B 1.087 / 66.115 · T -2.744 / 5.408 | `ponsdating` /ˈpʰɔnz.dæt.ɪŋ/ · root 2 · `P AO N Z D AE T IH NG` · fold 2 / 870 peers · U 1.503 / 42.069 · B 1.085 / 59.540 · T -3.276 / 0.690 | -6.575 |
| 2089697863/3 | `humesher` /ˈhuˌmɛʃ.ɚ/ · root 2 · `HH UW M EH SH ER` · fold 2 / 1504 peers · U 1.182 / 2.726 · B 1.005 / 1.130 · T -3.080 / 5.785 | `rasouker` /ˈreɪˌsaʊk.ɚ/ · root 2 · `R EY S AW K ER` · fold 2 / 1504 peers · U 1.250 / 15.492 · B 1.008 / 3.324 · T -3.865 / 0.266 · rare `AW K` | 2.194 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/7436 | `yauves` /jɔvz/ · root 1 · `Y AO V Z` · fold 2 / 976 peers · U 1.084 / 1.844 · B 1.001 / 0.000 · T -3.569 / 4.303 · rare `AO V` | `dills` /dɪlz/ · root 1 · `D IH L Z` · fold 3 / 1005 peers · U 1.265 / 89.801 · B 1.043 / 99.652 · T -2.096 / 88.308 · dictionary pronunciation · dictionary spelling | 99.652 | 0.042141 (different held-out models, folds 2 → 3) | Position 1 · `Y AO` 8/45888 → `D IH` 1369/45888 | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `j`, after `d` · retry count changed |
| 3921817393/9693 | `foon` /fʊn/ · root 1 · `F UH N` · fold 3 / 431 peers · U 1.145 / 56.148 · B 1.001 / 4.176 · T -4.351 / 1.624 · rare `UH N` | `riss` /rɪs/ · root 1 · `R IH S` · fold 2 / 414 peers · U 1.254 / 99.275 · B 1.037 / 100.000 · T -2.359 / 88.889 | 95.824 | 0.036187 (different held-out models, folds 3 → 2) | Position 1 · `F UH` 46/45888 → `R IH` 635/45888 | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `f`, after `r` · retry count changed |
| 3921817393/814 | `fure` /fur/ · root 1 · `F UW R` · fold 4 / 394 peers · U 1.142 / 54.061 · B 1.001 / 5.330 · T -3.698 / 8.629 | `dive` /dɪv/ · root 1 · `D IH V` · fold 2 / 414 peers · U 1.192 / 83.816 · B 1.033 / 99.758 · T -1.956 / 99.275 · dictionary spelling | 94.429 | 0.032461 (different held-out models, folds 4 → 2) | Position 1 · `F UW` 18/45888 → `D IH` 1369/45888 | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `f`, after `d` · retry count changed |
| 101601885/2841 | `twaish` /tʰweɪʃ/ · root 1 · `T W EY SH` · fold 0 / 930 peers · U 1.079 / 1.935 · B 1.003 / 4.194 · T -4.596 / 0.215 | `pron` /pʰrɑn/ · root 1 · `P R AA N` · fold 4 / 920 peers · U 1.225 / 69.565 · B 1.029 / 95.761 · T -2.160 / 82.935 | 91.567 | 0.026435 (different held-out models, folds 0 → 4) | Position 1 · `T W` 61/45888 → `P R` 1002/45888 | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `t`, after `p` · retry count changed · aspiration events differ |
| 101601885/8778 | `poop` /pʊp/ · root 1 · `P UH P` · fold 4 / 394 peers · U 1.122 / 35.787 · B 1.001 / 7.107 · T -4.306 / 2.792 · rare `UH P` · dictionary spelling | `liss` /lɪs/ · root 1 · `L IH S` · fold 4 / 394 peers · U 1.218 / 95.685 · B 1.028 / 98.477 · T -2.568 / 71.574 | 91.371 | 0.026746 | Position 1 · `P UH` 38/45888 → `L IH` 221/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `p`, after `l` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/6851 | `sossed` /sʌst/ · root 1 · `S AH S T` · fold 2 / 976 peers · U 1.357 / 100.000 · B 1.044 / 99.590 · T -2.021 / 93.648 | `choched` /tʃʌtʃt/ · root 1 · `CH AH CH T` · fold 3 / 1005 peers · U 1.182 / 38.408 · B 1.002 / 0.796 · T -3.711 / 2.488 | -98.794 | -0.042098 (different held-out models, folds 2 → 3) | Position 1 · `S AH` 528/45888 → `CH AH` 21/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `tʃ` · retry count changed |
| 3948943232/1088 | `ins` /ɪnz/ · root 1 · `IH N Z` · fold 1 / 401 peers · U 1.146 / 58.105 · B 1.031 / 99.002 · T -1.974 / 98.753 · dictionary pronunciation · dictionary spelling | `urshes` /ˈɚʃ.ɪz/ · root 1 · `ER SH IH Z` · fold 1 / 998 peers · U 1.061 / 0.802 · B 1.001 / 0.401 · T -3.264 / 7.014 | -98.602 | -0.029407 | Position 1 · `IH N` 1425/45888 → `ER SH` 0/45888 | Different winning attempts (before 5, after 1) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `ɚ` · retry count changed · aspiration events differ |
| 101601885/5486 | `lists` /lɪsts/ · root 1 · `L IH S T S` · fold 3 / 1392 peers · U 1.365 / 94.217 · B 1.062 / 99.605 · T -1.857 / 96.300 · dictionary pronunciation · dictionary spelling | `soolves` /sʊlvz/ · root 1 · `S UH L V Z` · fold 3 / 1392 peers · U 1.238 / 42.744 · B 1.004 / 1.437 · T -3.050 / 8.836 | -98.168 | -0.057642 | Position 1 · `L IH` 221/45888 → `S UH` 4/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `l`, after `s` |
| 3921817393/1458 | `dists` /dɪsts/ · root 1 · `D IH S T S` · fold 1 / 1389 peers · U 1.395 / 98.344 · B 1.085 / 100.000 · T -1.388 / 100.000 | `shilfs` /ʃaɪlfs/ · root 1 · `SH AY L F S` · fold 3 / 1392 peers · U 1.190 / 13.937 · B 1.006 / 3.664 · T -3.733 / 1.221 | -96.336 | -0.079247 (different held-out models, folds 1 → 3) | Position 1 · `D IH` 1369/45888 → `SH AY` 17/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `d`, after `ʃ` |
| 3948943232/9345 | `eck` /ɛk/ · root 1 · `EH K` · fold 0 / 54 peers · U 1.054 / 37.037 · B 1.005 / 96.296 · T -3.040 / 70.370 | `oach` /əʊtʃ/ · root 1 · `OW CH` · fold 0 / 54 peers · U 1.010 / 1.852 · B 1.000 / 0.000 · T -4.825 / 3.704 | -96.296 | -0.005125 | Position 1 · `EH K` 234/45888 → `OW CH` 0/45888 | Same winning attempt 3 · `generateSyllables` (after), syllable 1, nucleus 1 before `ɛ`, after `ə` |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/1396 | `ilsdurch` /ˈɪls.dʊrtʃ/ · root 2 · `IH L S D UH R CH` · fold 1 / 1429 peers · U 1.277 / 11.547 · B 1.005 / 0.070 · T -4.270 / 0.000 | `instolk` /ˈɪnˌstʌlk/ · root 2 · `IH N S T AH L K` · fold 0 / 1435 peers · U 1.506 / 93.659 · B 1.112 / 99.861 · T -2.391 / 36.237 | 99.791 | 0.106507 (different held-out models, folds 1 → 0) | Position 1 · `IH L` 142/45888 → `IH N` 1425/45888 | Different winning attempts (before 3, after 4) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 3948943232/9681 | `atho` /æˈðəʊ/ · root 2 · `AE DH OW` · fold 1 / 401 peers · U 1.039 / 1.746 · B 1.000 / 0.125 · T -4.754 / 0.249 · rare `DH OW` | `innor` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation | 98.733 | 0.032806 (different held-out models, folds 1 → 4) | Position 1 · `AE DH` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 6) · `generateSyllables` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed |
| 3948943232/4550 | `oango` /ˈəʊŋˌəʊ/ · root 2 · `OW NG OW` · fold 4 / 394 peers · U 1.025 / 0.508 · B 1.000 / 0.127 · T -5.152 / 0.761 · rare `OW NG`, `NG OW` | `innor` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation | 98.731 | 0.032806 | Position 1 · `OW NG` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 5, after 11) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 3948943232/7901 | `muzue` /ˈmʊˌzu/ · root 2 · `M UH Z UW` · fold 3 / 1005 peers · U 1.091 / 3.085 · B 1.000 / 0.100 · T -4.155 / 1.095 · rare `UH Z` | `direy` /ˈdɪˌreɪ/ · root 2 · `D IH R EY` · fold 3 / 1005 peers · U 1.260 / 88.259 · B 1.037 / 98.507 · T -2.917 / 17.612 | 98.408 | 0.036654 | Position 1 · `M UH` 6/45888 → `D IH` 1369/45888 | Same winning attempt 3 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` |
| 69212153/6846 | `mefoamps` /ˈmi:ˌfəʊmps/ · root 2 · `M IY F OW M P S` · fold 1 / 1429 peers · U 1.246 / 5.108 · B 1.008 / 0.770 · T -3.083 / 4.619 | `digants` /ˈdɪ.gənts/ · root 2 · `D IH G AH N T S` · fold 1 / 1429 peers · U 1.535 / 97.271 · B 1.096 / 99.160 · T -1.883 / 92.232 | 98.390 | 0.087298 | Position 1 · `M IY` 79/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/2360 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `oshoy` /ˈəʊˌʃɔɪ/ · root 2 · `OW SH OY` · fold 3 / 431 peers · U 1.012 / 0.000 · B 1.000 / 0.464 · T -4.687 / 0.464 · rare `SH OY` | -99.312 | -0.034841 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `OW SH` 8/45888 | Different winning attempts (before 10, after 17) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · retry count changed |
| 101601885/6560 | `connures` /ˈkʰʌn.ɚz/ · root 2 · `K AH N ER Z` · fold 1 / 1389 peers · U 1.365 / 94.816 · B 1.055 / 98.488 · T -1.869 / 95.176 | `gesheys` /ˈdʒi:ˌʃeɪz/ · root 2 · `JH IY SH EY Z` · fold 2 / 1396 peers · U 1.126 / 1.433 · B 1.003 / 0.430 · T -4.051 / 0.716 | -98.058 | -0.052613 (different held-out models, folds 1 → 2) | Position 1 · `K AH` 1021/45888 → `JH IY` 52/45888 | Different winning attempts (before 2, after 3) · `generateSyllables` (after), syllable 1, onset 1 before `k`, after `dʒ` · retry count changed · aspiration events differ |
| 69212153/1837 | `cintoll` /ˈsɪnˌtʰʌl/ · root 2 · `S IH N T AH L` · fold 1 / 1541 peers · U 1.568 / 100.000 · B 1.078 / 98.962 · T -1.960 / 86.697 | `hoinrat` /ˈhɔɪnˌræt/ · root 2 · `HH OY N R AE T` · fold 0 / 1543 peers · U 1.276 / 29.294 · B 1.005 / 0.907 · T -3.954 / 0.648 | -98.054 | -0.073599 (different held-out models, folds 1 → 0) | Position 1 · `S IH` 378/45888 → `HH OY` 4/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `h` · aspiration events differ |
| 3948943232/4118 | `rannon` /ˈrænˌʌn/ · root 2 · `R AE N AH N` · fold 2 / 1396 peers · U 1.408 / 98.997 · B 1.058 / 98.782 · T -2.212 / 65.974 | `duguir` /ˌdʊgˈɪr/ · root 2 · `D UH G IH R` · fold 1 / 1389 peers · U 1.200 / 17.639 · B 1.003 / 1.080 · T -3.836 / 0.864 | -97.702 | -0.054737 (different held-out models, folds 2 → 1) | Position 1 · `R AE` 207/45888 → `D UH` 5/45888 | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `d` · retry count changed |
| 3948943232/1136 | `maroll` /ˈmɑˌrʌl/ · root 2 · `M AA R AH L` · fold 0 / 1430 peers · U 1.372 / 96.154 · B 1.065 / 99.580 · T -2.412 / 45.664 | `camake` /ˈkʰeɪmˌeɪk/ · root 2 · `K EY M EY K` · fold 1 / 1389 peers · U 1.216 / 25.990 · B 1.004 / 2.304 · T -3.135 / 6.048 | -97.277 | -0.060253 (different held-out models, folds 0 → 1) | Position 1 · `M AA` 265/45888 → `K EY` 64/45888 | Different winning attempts (before 2, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `k` · retry count changed · aspiration events differ |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/6412 | `teafirhead` /ˈtʰi:f.ɪr.hi:d/ · root 3 · `T IY F IH R HH IY D` · fold 2 / 1236 peers · U 1.311 / 6.311 · B 1.008 / 0.081 · T -3.340 / 1.133 | `tockentan` /ˈtʰɔk.ən.tən/ · root 3 · `T AO K AH N T AH N` · fold 1 / 1121 peers · U 1.605 / 96.164 · B 1.124 / 99.286 · T -2.237 / 46.120 | 99.205 | 0.115653 (different held-out models, folds 2 → 1) | Position 1 · `T IY` 66/45888 → `T AO` 72/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, nucleus 1 before `i:`, after `ə` · aspiration events differ |
| 69212153/7428 | `yimurul` /ˈjɪm.u.rʊl/ · root 3 · `Y IH M UW R UH L` · fold 1 / 1429 peers · U 1.270 / 9.937 · B 1.007 / 0.420 · T -4.531 / 0.000 | `kinninal` /ˈkʰɪn.ə.nəl/ · root 3 · `K IH N AH N AH L` · fold 3 / 1430 peers · U 1.647 / 100.000 · B 1.094 / 98.601 · T -2.479 / 28.392 | 98.182 | 0.086954 (different held-out models, folds 1 → 3) | Position 1 · `Y IH` 10/45888 → `K IH` 92/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 3948943232/607 | `buginlut` /bəˈʒɪnˌlʊt/ · root 3 · `B AH ZH IH N L UH T` · fold 1 / 1121 peers · U 1.447 / 49.688 · B 1.011 / 0.624 · T -4.387 / 0.000 · rare `AH ZH` | `dinnarlan` /ˈdɪn.ər.lən/ · root 3 · `D IH N AH R L AH N` · fold 0 / 1228 peers · U 1.683 / 99.919 · B 1.112 / 97.720 · T -3.141 / 1.792 | 97.095 | 0.101365 (different held-out models, folds 1 → 0) | Position 1 · `B AH` 240/45888 → `D IH` 1369/45888 | Different winning attempts (before 3, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `d` · retry count changed |
| 101601885/3813 | `geblibeage` /ˈgɛ.blə.bi:dʒ/ · root 3 · `G EH B L AH B IY JH` · fold 4 / 1188 peers · U 1.333 / 10.354 · B 1.015 / 2.104 · T -4.120 / 0.084 | `chistitol` /ˈtʃɪ.stə.təl/ · root 3 · `CH IH S T AH T AH L` · fold 0 / 1228 peers · U 1.654 / 99.186 · B 1.118 / 98.697 · T -2.640 / 12.704 | 96.593 | 0.103293 (different held-out models, folds 4 → 0) | Position 1 · `G EH` 36/45888 → `CH IH` 64/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `g`, after `tʃ` · aspiration events differ |
| 3921817393/4477 | `meyimed` /ˈmɛ.jɪˌmɛd/ · root 3 · `M EH Y IH M EH D` · fold 3 / 1430 peers · U 1.283 / 13.007 · B 1.009 / 1.678 · T -3.832 / 0.559 · rare `EH Y` | `dolitan` /ˈdʌ.lə.tən/ · root 3 · `D AH L AH T AH N` · fold 0 / 1435 peers · U 1.588 / 99.791 · B 1.089 / 98.049 · T -2.256 / 51.777 | 96.370 | 0.079689 (different held-out models, folds 3 → 0) | Position 1 · `M EH` 247/45888 → `D AH` 159/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/2169 | `rickilan` /ˈrɪk.sə.lən/ · root 3 · `R IH K S AH L AH N` · fold 1 / 1121 peers · U 1.656 / 99.197 · B 1.136 / 99.643 · T -2.103 / 63.961 | `dacshorlan` /ˈdɑk.ʃɚˌlæn/ · root 3 · `D AA K SH ER L AE N` · fold 2 / 1236 peers · U 1.394 / 27.589 · B 1.014 / 1.052 · T -3.375 / 1.052 | -98.591 | -0.122436 (different held-out models, folds 1 → 2) | Position 1 · `R IH` 635/45888 → `D AA` 120/45888 | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `d` · retry count changed |
| 69212153/6812 | `soflenton` /ˈsʌf.lən.tən/ · root 3 · `S AH F L AH N T AH N` · fold 1 / 846 peers · U 1.745 / 99.527 · B 1.149 / 98.463 · T -2.229 / 41.135 | `henkoonlop` /hɪŋkˈun.ləp/ · root 3 · `HH IH NG K UW N L AH P` · fold 4 / 906 peers · U 1.464 / 25.607 · B 1.025 / 2.208 · T -4.025 / 0.000 | -96.256 | -0.123888 (different held-out models, folds 1 → 4) | Position 1 · `S AH` 528/45888 → `HH IH` 136/45888 | Different winning attempts (before 4, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `h` · retry count changed · aspiration events differ |
| 2089697863/7236 | `innozans` /ˌɪˈnʌ.zənz/ · root 3 · `IH N AH Z AH N Z` · fold 0 / 1435 peers · U 1.450 / 79.652 · B 1.077 / 92.892 · T -2.183 / 60.488 | `isseazoafs` /ɪˈsɛˌzəʊfs/ · root 3 · `IH S EH Z OW F S` · fold 3 / 1430 peers · U 1.210 / 2.098 · B 1.003 / 0.000 · T -3.943 / 0.420 | -92.892 | -0.073867 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `IH S` 26/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 2, onset 1 before `n`, after `s` |
| 2089697863/8619 | `nipnilman` /ˈnɪp.nəl.mən/ · root 3 · `N IH P N AH L M AH N` · fold 4 / 906 peers · U 1.620 / 85.541 · B 1.131 / 92.274 · T -2.470 / 16.887 | `carsfofach` /ˈkʰærs.fɔ.fətʃ/ · root 3 · `K AE R S F AO F AH CH` · fold 1 / 846 peers · U 1.430 / 15.603 · B 1.016 / 1.064 · T -3.821 / 0.000 | -91.210 | -0.114257 (different held-out models, folds 4 → 1) | Position 1 · `N IH` 88/45888 → `K AE` 411/45888 | Different winning attempts (before 3, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `n`, after `k` · retry count changed · aspiration events differ |
| 3948943232/5320 | `sticaishan` /ˈstɪˌkʰeɪʃ.ən/ · root 3 · `S T IH K EY SH AH N` · fold 2 / 1236 peers · U 1.444 / 46.521 · B 1.098 / 92.476 · T -1.602 / 99.838 | `plowvurin` /ˈpʰləʊ.vurˌɪn/ · root 3 · `P L OW V UW R IH N` · fold 4 / 1188 peers · U 1.360 / 15.825 · B 1.015 / 2.189 · T -3.644 / 0.421 · rare `V UW` | -90.287 | -0.082287 (different held-out models, folds 2 → 4) | Position 1 · `S T` 879/45888 → `P L` 265/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `p` · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/6534 | `eanziromear` /ˈi:n.zɪ.rɑm.i:r/ · root 4 · `IY N Z IH R AA M IY R` · fold 3 / 889 peers · U 1.290 / 0.450 · B 1.006 / 0.000 · T -4.107 / 0.000 | `icsuliman` /ˈɪk.sə.ləm.ən/ · root 4 · `IH K S AH L AH M AH N` · fold 1 / 846 peers · U 1.700 / 98.109 · B 1.155 / 98.936 · T -2.126 / 54.965 | 98.936 | 0.148753 (different held-out models, folds 3 → 1) | Position 1 · `IY N` 1/45888 → `IH K` 244/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, nucleus 1 before `i:`, after `ɪ` |
| 101601885/6 | `heribbipoak` /hi:ˈrɪb.əp.əʊk/ · root 4 · `HH IY R IH B AH P OW K` · fold 1 / 846 peers · U 1.401 / 9.220 · B 1.018 / 1.537 · T -3.217 / 1.064 | `ranolonin` /rəˈnəʊl.ən.ən/ · root 4 · `R AH N OW L AH N AH N` · fold 1 / 846 peers · U 1.706 / 98.227 · B 1.157 / 98.936 · T -2.891 / 3.428 | 97.400 | 0.139272 | Position 1 · `HH IY` 51/45888 → `R AH` 180/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `r` |
| 3948943232/1093 | `azzifaikit` /əˈzɪ.feɪ.kɪt/ · root 4 · `AH Z IH F EY K IH T` · fold 1 / 1121 peers · U 1.351 / 12.310 · B 1.012 / 0.803 · T -3.818 / 0.000 | `inolulol` /ɪˈnɔ.lə.ləl/ · root 4 · `IH N AO L AH L AH L` · fold 0 / 1228 peers · U 1.523 / 80.049 · B 1.113 / 98.046 · T -3.256 / 1.221 | 97.243 | 0.101794 (different held-out models, folds 1 → 0) | Position 1 · `AH Z` 2/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɛ` · aspiration events differ |
| 3921817393/4843 | `blobersileet` /ˈblɑb.ɚˌsɪ.li:t/ · root 4 · `B L AA B ER S IH L IY T` · fold 1 / 571 peers · U 1.555 / 28.897 · B 1.047 / 9.982 · T -2.627 / 7.005 | `stilennonan` /stɪ.lɪˈnʌ.nən/ · root 4 · `S T IH L IH N AH N AH N` · fold 0 / 546 peers · U 1.772 / 98.352 · B 1.197 / 97.070 · T -2.499 / 7.692 | 87.087 | 0.149771 (different held-out models, folds 1 → 0) | Position 1 · `B L` 329/45888 → `S T` 879/45888 | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed |
| 101601885/2026 | `vaferickeels` /vɑ.fərˈɪk.i:lz/ · root 4 · `V AA F AH R IH K IY L Z` · fold 0 / 546 peers · U 1.562 / 29.853 · B 1.023 / 0.733 · T -3.500 / 0.733 | `reminownens` /ri:.mənˈəʊn.ənz/ · root 4 · `R IY M AH N OW N AH N Z` · fold 3 / 607 peers · U 1.724 / 90.280 · B 1.163 / 87.315 · T -2.435 / 14.168 | 86.582 | 0.139995 (different held-out models, folds 0 → 3) | Position 1 · `V AA` 28/45888 → `R IY` 965/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `v`, after `r` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/3706 | `monittilan` /ˈmʌ.nəˌtʰɪl.ən/ · root 4 · `M AH N AH T IH L AH N` · fold 2 / 870 peers · U 1.755 / 99.540 · B 1.144 / 96.092 · T -2.170 / 46.092 | `doporterlive` /ˈdəʊ.pʰɚ.tʰɚl.ɪv/ · root 4 · `D OW P ER T ER L IH V` · fold 3 / 889 peers · U 1.457 / 23.397 · B 1.035 / 6.299 · T -3.164 / 1.125 | -89.793 | -0.108799 (different held-out models, folds 2 → 3) | Position 1 · `M AH` 355/45888 → `D OW` 53/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` · aspiration events differ |
| 101601885/4482 | `lorannital` /ˈlɔr.əˌnɪ.tʰəl/ · root 4 · `L AO R AH N IH T AH L` · fold 3 / 889 peers · U 1.674 / 95.163 · B 1.124 / 89.201 · T -2.293 / 30.146 | `senishipang` /ˈsi:n.əˌʃɪ.pʰəŋ/ · root 4 · `S IY N AH SH IH P AH NG` · fold 4 / 906 peers · U 1.634 / 89.073 · B 1.019 / 0.993 · T -2.907 / 2.539 | -88.208 | -0.104855 (different held-out models, folds 3 → 4) | Position 1 · `L AO` 95/45888 → `S IY` 148/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `l`, after `s` · aspiration events differ |
| 3948943232/6443 | `songanican` /ˈsɑŋ.ə.nɪ.kʰən/ · root 4 · `S AA NG AH N IH K AH N` · fold 1 / 846 peers · U 1.691 / 97.991 · B 1.128 / 91.017 · T -3.343 / 0.827 · rare `NG AH` | `heeqifavip` /ˈhi:k.ə.fæ.vɪp/ · root 4 · `HH IY K AH F AE V IH P` · fold 1 / 846 peers · U 1.389 / 7.447 · B 1.026 / 3.901 · T -3.963 / 0.000 | -87.116 | -0.102538 | Position 1 · `S AA` 95/45888 → `HH IY` 51/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `h` · aspiration events differ |
| 69212153/2936 | `worennodin` /wɔˈrɛn.ə.dən/ · root 4 · `W AO R EH N AH D AH N` · fold 3 / 889 peers · U 1.596 / 75.478 · B 1.117 / 86.389 · T -2.753 / 4.387 | `cakimiring` /ˈkʰeɪ.kʰɪm.ə.raɪŋ/ · root 4 · `K EY K IH M AH R AY NG` · fold 4 / 906 peers · U 1.471 / 27.373 · B 1.016 / 0.552 · T -4.120 / 0.000 · rare `AY NG` | -85.837 | -0.101432 (different held-out models, folds 3 → 4) | Position 1 · `W AO` 131/45888 → `K EY` 64/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `w`, after `k` · aspiration events differ |
| 2089697863/5182 | `hiliteton` /ˈhɪ.lətˌɛ.tʰən/ · root 4 · `HH IH L AH T EH T AH N` · fold 1 / 846 peers · U 1.731 / 99.291 · B 1.124 / 88.889 · T -2.311 / 31.915 | `mirilasude` /ˈmɪˌrɪl.ɑ.sud/ · root 4 · `M IH R IH L AA S UW D` · fold 1 / 846 peers · U 1.498 / 39.953 · B 1.025 / 3.428 · T -3.218 / 1.064 | -85.461 | -0.098707 | Position 1 · `HH IH` 136/45888 → `M IH` 453/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `m` · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/4263 | `yitarrecropoly` /jɪ.təˈrɛk.rə.pʰəʊ.li:/ · root 5 · `Y IH T AH R EH K R AH P OW L IY` · fold 2 / 100 peers · U 1.758 / 36.000 · B 1.094 / 8.000 · T -3.132 / 1.000 | `cadofamshonaly` /ˈkʰɑ.də.fəm.ʃə.nə.li:/ · root 5 · `K AA D AH F AH M SH AH N AH L IY` · fold 0 / 97 peers · U 2.036 / 100.000 · B 1.310 / 98.969 · T -2.763 / 0.000 | 90.969 | 0.215503 (different held-out models, folds 2 → 0) | Position 1 · `Y IH` 10/45888 → `K AA` 681/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 3921817393/1022 | `obitinidebekin` /ʌ.bɪˈtʰaɪn.ɪ.dəb.ə.kʰɪn/ · root 7 · `AH B IH T AY N IH D AH B AH K IH N` · fold 0 / 32 peers · U 1.873 / 50.000 · B 1.053 / 0.000 · T -3.158 / 0.000 | `ohekiredatinon` /əʊ.hɛˌkʰaɪr.ɛˈdɑ.tʰən.ən/ · root 7 · `OW HH EH K AY R EH D AA T AH N AH N` · fold 4 / 43 peers · U 1.777 / 13.953 · B 1.257 / 79.070 · T -4.141 / 0.000 | 79.070 | 0.204500 (different held-out models, folds 0 → 4) | Position 1 · `AH B` 191/45888 → `OW HH` 0/45888 | Different winning attempts (before 3, after 8) · `generateSyllables` (after), syllable 1, nucleus 1 before `ʌ`, after `əʊ` · retry count changed · aspiration events differ |
| 3948943232/6912 | `irirritsitac` /ɪ.rəˈrɪts.ɪ.tək/ · root 5 · `IH R AH R IH T S IH T AH K` · fold 0 / 353 peers · U 1.793 / 88.669 · B 1.059 / 8.499 · T -3.603 / 0.000 | `alizintiben` /ə.lə.zəntˈɪ.bən/ · root 5 · `AH L AH Z AH N T IH B AH N` · fold 1 / 376 peers · U 1.784 / 84.574 · B 1.197 / 87.500 · T -2.704 / 2.394 | 79.001 | 0.138069 (different held-out models, folds 0 → 1) | Position 1 · `IH R` 102/45888 → `AH L` 103/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, nucleus 1 before `eɪ`, after `ə` · aspiration events differ |
| 69212153/4820 | `operelwinimeent` /ˈəʊp.ɛrˌɜ.lə.wɪn.əm.i:nt/ · root 7 · `OW P EH R ER L AH W IH N AH M IY N T` · fold 0 / 8 peers · U 2.003 / 50.000 · B 1.058 / 0.000 · T -3.733 / 0.000 | `orabiratacibont` /ˈɔr.ɑˌbɪ.ræ.tə.sɪ.bənt/ · root 7 · `AO R AA B IH R AE T AH S IH B AH N T` · fold 0 / 8 peers · U 1.990 / 50.000 · B 1.208 / 75.000 · T -2.909 / 0.000 | 75.000 | 0.149456 | Position 1 · `OW P` 22/45888 → `AO R` 132/45888 | Different winning attempts (before 2, after 17) · `generateSyllables` (after), syllable 1, nucleus 1 before `əʊ`, after `ə` · aspiration events differ |
| 2089697863/3470 | `gapivocsapoutness` /ˈgeɪ.pə.vək.sæ.paʊt.nəs/ · root 5 · `G EY P AH V AH K S AE P AW T N AH S` · fold 0 / 8 peers · U 1.849 / 12.500 · B 1.044 / 0.000 · T -3.408 / 0.000 | `dinnicanitcanness` /ˈdɪˌnɪ.kə.nɪt.kən.nəs/ · root 5 · `D IH N IH K AH N IH T K AH N N AH S` · fold 0 / 8 peers · U 2.301 / 100.000 · B 1.238 / 75.000 · T -2.488 / 0.000 | 75.000 | 0.194183 | Position 1 · `G EY` 55/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `g`, after `d` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/590 | `saptaplisulenonsy` /ˈsɑp.təpˌlɪ.sʌ.lən.ən.si:/ · root 7 · `S AA P T AH P L IH S AH L AH N AH N S IY` · fold 3 / 4 peers · U 2.635 / 100.000 · B 1.324 / 100.000 · T -2.533 / 25.000 | `mwirbegrerilbatha` /ˈmɪ.wər.bɪ.grɛ.rəl.bɑ.ðɑ/ · root 7 · `M IH W AH R B IH G R EH R AH L B AA DH AA` · fold 3 / 4 peers · U 1.702 / 0.000 · B 1.124 / 0.000 · T -3.971 / 0.000 · rare `DH AA` | -100.000 | -0.199769 | Position 1 · `S AA` 95/45888 → `M IH` 453/45888 | Different winning attempts (before 9, after 8) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `m` · aspiration events differ |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `pemmasakidetiba` /ˈpʰɛm.əˌsɑk.ɪd.ɛ.tʰə.bə/ · root 7 · `P EH M AH S AA K IH D EH T AH B AH` · fold 1 / 34 peers · U 1.876 / 38.235 · B 1.063 / 2.941 · T -3.370 / 0.000 | -87.381 | -0.213618 (different held-out models, folds 2 → 1) | Position 1 · `R IY` 965/45888 → `P EH` 248/45888 | Different winning attempts (before 11, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `p` · retry count changed · aspiration events differ |
| 3948943232/8367 | `brotapontenvising` /ˈbrʌ.tʰə.pən.tən.vɪz.ɪŋ/ · root 5 · `B R AH T AH P AH N T AH N V IH Z IH NG` · fold 4 / 9 peers · U 2.179 / 77.778 · B 1.295 / 77.778 · T -2.331 / 11.111 | `slipestasaltibing` /ˌslɪ.pɪstˈɑ.səl.taɪb.ɪŋ/ · root 5 · `S L IH P IH S T AA S AH L T AY B IH NG` · fold 4 / 9 peers · U 1.916 / 11.111 · B 1.132 / 0.000 · T -3.014 / 0.000 | -77.778 | -0.163227 | Position 1 · `B R` 389/45888 → `S L` 242/45888 | Different winning attempts (before 3, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed · aspiration events differ |
| 101601885/733 | `urvenitarilons` /ˈɚ.vəˌnɪ.tʰæ.rə.lənz/ · root 6 · `ER V AH N IH T AE R AH L AH N Z` · fold 1 / 100 peers · U 1.837 / 49.000 · B 1.242 / 76.000 · T -3.091 / 0.000 | `wufegginamics` /ʌ.wu.fɛˈgɪn.æm.ɪks/ · root 6 · `AH W UW F EH G IH N AE M IH K S` · fold 2 / 100 peers · U 1.499 / 0.000 · B 1.033 / 1.000 · T -3.660 / 0.000 | -75.000 | -0.208730 (different held-out models, folds 1 → 2) | Position 1 · `ER V` 0/45888 → `AH W` 19/45888 | Different winning attempts (before 1, after 3) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ʌ` · retry count changed · aspiration events differ |
| 101601885/6302 | `eddofotilcan` /ˈɛd.ə.fə.tɪl.kən/ · root 5 · `EH D AH F AH T IH L K AH N` · fold 1 / 376 peers · U 1.699 / 56.915 · B 1.159 / 73.936 · T -2.633 / 3.457 | `ilasosharyim` /ˈaɪlˌæ.sə.ʃær.jɪm/ · root 5 · `AY L AE S AH SH AE R Y IH M` · fold 2 / 347 peers · U 1.398 / 0.000 · B 1.020 / 0.000 · T -4.748 / 0.000 · rare `R Y` | -73.936 | -0.139220 (different held-out models, folds 1 → 2) | Position 1 · `EH D` 22/45888 → `AY L` 18/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, nucleus 1 before `ɛ`, after `aɪ` · aspiration events differ |
