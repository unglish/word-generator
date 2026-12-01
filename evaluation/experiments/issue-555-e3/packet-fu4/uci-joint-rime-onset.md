# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `e3-fu4-legacy-weighted` | `0ede7e12abd20785f3b8e70ef1debaf73ac9ffde` (clean) · source `89f662f957b49565253cdd69279a0453c4c90e037becdb7d126e387782746e21` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `e3-fu4-joint-rime-onset` | `0ede7e12abd20785f3b8e70ef1debaf73ac9ffde` (clean) · source `89f662f957b49565253cdd69279a0453c4c90e037becdb7d126e387782746e21` | `7c014f144ff043cfc1474cf89a4882a072c3c9b90db13eb7ee93f9efc7e6f991` | `joint-rime-onset` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `987d6348c6f88d37db623ddc4b371e11ccaf290bf79f60d7bf7bb9068940c66b`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49994 | 49980 | 49978 | 49978/50000 | 0 | 0 | 30307 |
| Before root 1 | 10710 | 10704 | 10690 | 10688 | 10688/10710 | 0 | 0 | 5051 |
| Before root 2 | 26554 | 26554 | 26554 | 26554 | 26554/26554 | 0 | 0 | 16904 |
| Before root 3 | 8769 | 8769 | 8769 | 8769 | 8769/8769 | 0 | 0 | 5524 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 2007 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 821 |
| Seed 69212153 | 10000 | 10000 | 9995 | 9996 | 9996/10000 | 0 | 0 | 6132 |
| Seed 101601885 | 10000 | 9999 | 9997 | 9997 | 9997/10000 | 0 | 0 | 6058 |
| Seed 3921817393 | 10000 | 9998 | 9996 | 9995 | 9995/10000 | 0 | 0 | 6051 |
| Seed 3948943232 | 10000 | 9997 | 9996 | 9993 | 9993/10000 | 0 | 0 | 6058 |
| Seed 2089697863 | 10000 | 10000 | 9996 | 9997 | 9997/10000 | 0 | 0 | 6008 |

Showing 20 of 49994 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ | `mantald` /ˈmæn.təld/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `m` · retry count changed · aspiration events differ |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ | `iteems` /əˈtʰi:mz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 5) · `engineDraws` (after), syllable 2, onset 1 before `k`, after `t` · retry count changed · aspiration events differ |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ | `kitife` /ˈkʰaɪ.tʰɪv/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `k` · retry count changed · aspiration events differ |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ | `bunaying` /ˈbʌ.neɪ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 6, after 4) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `b` · retry count changed |
| 69212153/4 | `sigedas` /ˈsaɪdʒˌdɑz/ | `hanlim` /ˈhɑnˌlɪm/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `h` |
| 69212153/5 | `bivogral` /ˈbɪ.və.grəl/ | `whishospid` /ˈwɪ.ʃɔ.spəd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `w` |
| 69212153/6 | `tocur` /ˈtʰɑ.kɚ/ | `tieney` /ˈtʰaɪˌneɪ/ | spelling, IPA, projected phones | Same winning attempt 4 · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `aɪ` · aspiration events differ |
| 69212153/7 | `ergast` /ˈɛr.gəst/ | `ithrast` /ˈɪ.θrəst/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 69212153/8 | `hoce` /hʌs/ | `mise` /maɪz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `m` · retry count changed |
| 69212153/9 | `fosh` /fɔʃ/ | `pire` /pʰaɪr/ | spelling, IPA, projected phones | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `f`, after `p` · aspiration events differ |
| 69212153/10 | `spaw` /spɔ/ | `pyow` /pʰjəʊ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · aspiration events differ |
| 69212153/11 | `rissed` /rɪst/ | `vimed` /vaɪmd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `v` · retry count changed |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `trihas` /ˈtʰrɪ.hɑz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 5) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `t` · retry count changed · aspiration events differ |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnustraming` /ˌʌnˈnʌ.strəm.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `n` · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `cedes` /si:dz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `caspoin` /ˈkʰɑ.spɔɪn/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `finselange` /ˈfɪn.sɪ.ləndʒ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `stroldols` /ˈstrʌl.dɔlz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, onset 2 before `k`, after `t` · retry count changed |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `coumlist` /ˈkʰaʊmˌlɪst/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `insortses` /ˌɪnˈsɔrts.ɪz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281333. Repeats count at every position within a word.

1091 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4028 | 6645 | +2617 | 143.561 | 236.197 |
| `S T` | 2740 | 5209 | +2469 | 97.656 | 185.154 |
| `SH AH` | 388 | 2489 | +2101 | 13.829 | 88.472 |
| `AO R` | 285 | 1560 | +1275 | 10.158 | 55.450 |
| `D IH` | 1511 | 2561 | +1050 | 53.853 | 91.031 |
| `AH K` | 2599 | 982 | -1617 | 92.630 | 34.905 |
| `AH R` | 1297 | 256 | -1041 | 46.226 | 9.100 |
| `IH L` | 1993 | 1240 | -753 | 71.032 | 44.076 |
| `K IY` | 1127 | 404 | -723 | 40.167 | 14.360 |
| `B R` | 1293 | 594 | -699 | 46.083 | 21.114 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 3 | 49.246 | 40.153 | 8155/49997 | 3.745 | 12.220 | -8.076 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 56.172 | 55.925 | 621/10710 | -1.316 | 1.528 | -1.204 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 50.325 | 40.673 | 3888/26554 | 6.519 | 14.174 | -8.631 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 43.407 | 29.854 | 2082/8769 | 3.799 | 12.851 | -12.442 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 32.492 | 18.648 | 1093/2969 | -0.608 | 8.716 | -13.372 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 3 | 27.356 | 12.435 | 471/995 | -3.047 | 6.018 | -12.965 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 14.930 | 21365/49997 (42.73%) | 2238/50000 (4.48%) | 3299/50000 (6.60%) | 1942/50000 (3.88%) | 0.96% to 1.35% (mean 1.14%) per seed | 1.26% to 1.67% (mean 1.40%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 14.736 | 4305/9999 (43.05%) | 431/10000 (4.31%) | 667/10000 (6.67%) | 388/10000 (3.88%) | 135/10000 (1.35%) | 167/10000 (1.67%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 14.684 | 4311/10000 (43.11%) | 472/10000 (4.72%) | 671/10000 (6.71%) | 377/10000 (3.77%) | 109/10000 (1.09%) | 131/10000 (1.31%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 15.379 | 4235/10000 (42.35%) | 435/10000 (4.35%) | 665/10000 (6.65%) | 403/10000 (4.03%) | 109/10000 (1.09%) | 142/10000 (1.42%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 15.000 | 4236/9999 (42.36%) | 440/10000 (4.40%) | 658/10000 (6.58%) | 409/10000 (4.09%) | 119/10000 (1.19%) | 133/10000 (1.33%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 14.790 | 4278/9999 (42.78%) | 460/10000 (4.60%) | 638/10000 (6.38%) | 365/10000 (3.65%) | 96/10000 (0.96%) | 126/10000 (1.26%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 14.684 to 15.379 (mean 14.918) | 8.970 to 9.665 (mean 9.165) | 9.170 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 42.35% to 43.11% (mean 42.73%) | -16.84 to -16.28 (mean -16.64) | -16.64 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 4.31% to 4.72% (mean 4.48%) | -2.69 to -2.23 (mean -2.51) | -2.51 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 6.38% to 6.71% (mean 6.60%) | +1.18 to +1.60 (mean +1.39) | +1.39 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 3.65% to 4.09% (mean 3.88%) | +0.06 to +0.71 (mean +0.45) | +0.45 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 0.96% to 1.35% (mean 1.14%) | +0.03 to +0.56 (mean +0.24) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 1.26% to 1.67% (mean 1.40%) | +0.28 to +0.71 (mean +0.41) | — |

247 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 72 |
| before | `IY NG` | 1 | 179 | 1 |
| before | `L L` | 3 | 114 | 95 |
| before | `OW NG` | 0 | 111 | 0 |
| before | `F K` | 4 | 100 | 7 |
| before | `Y EY` | 4 | 98 | 18 |
| before | `V UW` | 2 | 86 | 11 |
| before | `AW K` | 0 | 77 | 3 |
| before | `Y AY` | 1 | 75 | 21 |
| before | `AY NG` | 0 | 73 | 4 |
| after | `NG AH` | 4 | 71 | 265 |
| after | `AH IH` | 1 | 72 | 195 |
| after | `ZH M` | 1 | 2 | 152 |
| after | `L L` | 3 | 114 | 95 |
| after | `NG IY` | 3 | 53 | 75 |
| after | `NG EY` | 1 | 7 | 73 |
| after | `UH N` | 4 | 248 | 72 |
| after | `ZH EY` | 0 | 4 | 63 |
| after | `ZH IY` | 4 | 17 | 63 |
| after | `AH ER` | 0 | 32 | 61 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 1.881 | 9998 | 6.348 | 9998 |
| 101601885 | 1.539 | 10000 | 5.981 | 10000 |
| 3921817393 | 2.314 | 10000 | 6.314 | 10000 |
| 3948943232 | 1.323 | 9999 | 5.464 | 9999 |
| 2089697863 | 1.556 | 9999 | 6.436 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 2.480 to 4.635 (5 seeds) | 11.340 to 12.691 (5 seeds) | -8.551 to -7.431 (5 seeds) |
| 1 | -2.464 to -0.180 (5 seeds) | -0.096 to 2.289 (5 seeds) | -1.903 to -0.566 (5 seeds) |
| 2 | 5.066 to 8.068 (5 seeds) | 13.860 to 14.615 (5 seeds) | -9.268 to -8.080 (5 seeds) |
| 3 | 0.145 to 5.581 (5 seeds) | 11.979 to 14.858 (5 seeds) | -12.891 to -11.972 (5 seeds) |
| 4 | -5.033 to 1.617 (5 seeds) | 5.340 to 10.898 (5 seeds) | -16.234 to -8.275 (5 seeds) |
| 5+ | -5.306 to 3.129 (5 seeds) | 3.230 to 8.538 (5 seeds) | -22.754 to -9.091 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 1 | 49.465 | 40.371 | 1635/9999 | 3.683 | 12.221 | -7.841 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 57.365 | 56.478 | 124/2120 | -0.180 | 1.393 | -0.566 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 50.824 | 41.049 | 788/5337 | 7.237 | 13.860 | -8.338 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 40.981 | 29.461 | 417/1729 | 0.145 | 11.979 | -11.972 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 34.899 | 19.976 | 202/616 | 1.055 | 9.602 | -16.234 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 1 | 27.000 | 9.524 | 104/197 | -4.016 | 4.746 | -10.152 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 0 | 48.695 | 39.762 | 1612/10000 | 4.208 | 12.432 | -8.460 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 54.058 | 55.481 | 126/2195 | -2.464 | 2.289 | -1.686 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 50.392 | 40.064 | 772/5298 | 7.175 | 13.888 | -9.268 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 41.236 | 29.134 | 425/1724 | 4.331 | 12.384 | -12.181 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 31.942 | 19.761 | 196/578 | 1.617 | 9.142 | -14.533 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 0 | 28.000 | 13.500 | 93/205 | -2.909 | 6.320 | -11.707 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 49.767 | 40.261 | 1662/10000 | 4.635 | 12.541 | -8.100 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 56.474 | 56.112 | 141/2145 | -0.976 | 1.982 | -0.932 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 50.716 | 40.533 | 741/5241 | 8.068 | 14.156 | -8.968 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 45.988 | 31.141 | 425/1792 | 5.581 | 14.858 | -12.891 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 29.846 | 15.236 | 254/613 | -5.033 | 6.350 | -11.419 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 28.000 | 11.230 | 101/209 | -3.250 | 3.230 | -9.091 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 1 | 49.654 | 40.088 | 1625/9999 | 2.480 | 11.340 | -7.431 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 57.702 | 56.206 | 114/2096 | -0.864 | -0.096 | -0.906 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 50.380 | 40.767 | 779/5359 | 5.066 | 14.027 | -8.080 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 44.139 | 29.942 | 407/1759 | 3.828 | 12.447 | -12.280 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 34.541 | 17.220 | 223/568 | 0.215 | 5.340 | -8.275 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 1 | 24.217 | 12.857 | 102/217 | -5.306 | 6.153 | -12.903 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 48.387 | 40.559 | 1621/9999 | 3.043 | 12.691 | -8.551 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 55.343 | 55.327 | 116/2154 | -1.677 | 1.123 | -1.903 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 49.685 | 40.836 | 808/5319 | 5.325 | 14.615 | -8.517 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 43.757 | 29.787 | 408/1765 | 4.218 | 12.784 | -12.861 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 32.292 | 19.159 | 218/594 | 0.456 | 10.898 | -16.162 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 31.700 | 13.678 | 71/167 | 3.129 | 8.538 | -22.754 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ · root 2 · `S AO N T OW R M` · fold 3 / 1430 peers · U 1.387 / 53.706 · B 1.020 / 14.545 · T -3.810 / 0.559 | `mantald` /ˈmæn.təld/ · root 2 · `M AE N T AH L D` · fold 4 / 1471 peers · U 1.522 / 95.921 · B 1.086 / 96.873 · T -1.908 / 89.123 | 82.327 |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ · root 2 · `IH K OW TH S` · fold 2 / 1396 peers · U 1.166 / 6.805 · B 1.007 / 7.020 · T -3.599 / 1.719 | `iteems` /əˈtʰi:mz/ · root 2 · `AH T IY M Z` · fold 2 / 1396 peers · U 1.166 / 6.877 · B 1.006 / 4.011 · T -2.461 / 39.183 | -3.009 |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ · root 2 · `V AE CH OW L` · fold 1 / 1389 peers · U 1.168 / 6.911 · B 1.005 / 4.104 · T -4.276 / 0.360 | `kitife` /ˈkʰaɪ.tʰɪv/ · root 2 · `K AY T IH V` · fold 4 / 1376 peers · U 1.268 / 61.628 · B 1.013 / 26.599 · T -2.617 / 28.779 | 22.495 |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ · root 2 · `HH AH L EY IH NG` · fold 0 / 1543 peers · U 1.301 / 41.478 · B 1.046 / 75.049 · T -2.187 / 63.772 | `bunaying` /ˈbʌ.neɪ.ɪŋ/ · root 2 · `B AH N EY IH NG` · fold 0 / 1543 peers · U 1.344 / 66.623 · B 1.057 / 90.408 · T -2.858 / 12.443 | 15.360 |
| 101601885/0 | `insmilled` /ˌɪnˈsmɪld/ · root 1 · `IH N S M IH L D` · fold 3 / 1430 peers · U 1.419 / 69.441 · B 1.051 / 63.077 · T -2.250 / 51.189 | `insquocked` /ˌɪnˈskwɑkt/ · root 1 · `IH N S K W AA K T` · fold 0 / 1228 peers · U 1.416 / 35.423 · B 1.061 / 56.596 · T -2.312 / 38.844 | -6.481 |
| 101601885/1 | `cebues` /ˈsɜ.buz/ · root 2 · `S ER B UW Z` · fold 0 / 1430 peers · U 1.216 / 26.713 · B 1.007 / 8.392 · T -3.437 / 3.776 | `gurnors` /ˈgɚ.nɚz/ · root 2 · `G ER N ER Z` · fold 1 / 1389 peers · U 1.255 / 51.188 · B 1.016 / 38.661 · T -2.537 / 32.541 | 30.269 |
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `ibbanorvetaik` /ˈɪˌbæ.nɚ.və.teɪk/ · root 5 · `IH B AE N ER V AH T EY K` · fold 4 / 556 peers · U 1.484 / 13.129 · B 1.029 / 1.259 · T -3.455 / 0.000 | 0.567 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `cowscranted` /ˈkʰəʊ.skrənt.ɪd/ · root 2 · `K OW S K R AH N T IH D` · fold 1 / 571 peers · U 1.717 / 89.492 · B 1.149 / 81.611 · T -2.036 / 60.245 | 62.601 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | -17.912 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebocatest` /ˌpʰri:ˈbɑ.keɪt.ɪst/ · root 2 · `P R IY B AA K EY T IH S T` · fold 3 / 329 peers · U 1.662 / 39.514 · B 1.125 / 45.897 · T -2.290 / 19.757 | 36.387 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `fyese` /fjɛs/ · root 1 · `F Y EH S` · fold 0 / 930 peers · U 1.132 / 11.935 · B 1.004 / 8.387 · T -3.571 / 3.226 | -83.352 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `rownlist` /ˈraʊnˌlɪst/ · root 2 · `R AW N L IH S T` · fold 1 / 1429 peers · U 1.438 / 75.997 · B 1.039 / 46.256 · T -2.477 / 27.152 | 45.767 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `bashipive` /ˌbæˈʃɪp.ɪv/ · root 2 · `B AE SH IH P IH V` · fold 2 / 1367 peers · U 1.306 / 18.727 · B 1.019 / 12.729 · T -2.527 / 25.165 | -29.719 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | 8.585 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snurcormic` /ˈsnɚ.kʰɚ.mɪk/ · root 3 · `S N ER K ER M IH K` · fold 1 / 1121 peers · U 1.431 / 42.551 · B 1.029 / 12.310 · T -3.388 / 0.446 | -72.117 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `pilotichorfis` /pʰɪ.lə.tʰəˈtʃɚ.fəz/ · root 5 · `P IH L AH T AH CH ER F AH Z` · fold 0 / 353 peers · U 1.810 / 92.351 · B 1.054 / 7.082 · T -2.954 / 0.850 | 7.082 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `mosed` /məʊst/ · root 1 · `M OW S T` · fold 2 / 976 peers · U 1.251 / 85.707 · B 1.030 / 95.645 · T -2.243 / 78.227 · dictionary pronunciation | 16.287 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `tuprandanting` /ˈtʰu.pʰrən.dənt.ɪŋ/ · root 3 · `T UW P R AH N D AH N T IH NG` · fold 0 / 210 peers · U 1.834 / 76.190 · B 1.254 / 95.714 · T -2.127 / 36.667 | 51.714 |
| 2089697863/2 | `tensborsing` /ˈtʰɛns.bɚs.ɪŋ/ · root 2 · `T EH N S B ER S IH NG` · fold 4 / 906 peers · U 1.506 / 41.060 · B 1.087 / 66.115 · T -2.744 / 5.408 | `pidstoning` /ˈpʰɪd.stəʊn.ɪŋ/ · root 2 · `P IH D S T OW N IH NG` · fold 2 / 870 peers · U 1.559 / 66.092 · B 1.079 / 53.448 · T -2.520 / 13.333 | -12.667 |
| 2089697863/3 | `humesher` /ˈhuˌmɛʃ.ɚ/ · root 2 · `HH UW M EH SH ER` · fold 2 / 1504 peers · U 1.182 / 2.726 · B 1.005 / 1.130 · T -3.080 / 5.785 | `rasheller` /ˈreɪˌʃɛl.ɚ/ · root 2 · `R EY SH EH L ER` · fold 0 / 1543 peers · U 1.228 / 10.434 · B 1.010 / 6.870 · T -3.169 / 5.703 | 5.739 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/8676 | `doove` /dʊv/ · root 1 · `D UH V` · fold 4 / 394 peers · U 1.095 / 18.782 · B 1.000 / 0.508 · T -4.349 / 2.538 · rare `UH V` | `jiss` /dʒɪs/ · root 1 · `JH IH S` · fold 2 / 414 peers · U 1.202 / 85.507 · B 1.025 / 98.551 · T -2.833 / 44.928 | 98.043 | 0.024609 (different held-out models, folds 4 → 2) | Position 1 · `D UH` 5/45888 → `JH IH` 49/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `dʒ` |
| 3921817393/5635 | `gilves` /dʒaɪlvz/ · root 1 · `JH AY L V Z` · fold 0 / 1430 peers · U 1.167 / 7.273 · B 1.005 / 3.147 · T -3.852 / 0.839 | `lists` /lɪsts/ · root 1 · `L IH S T S` · fold 3 / 1392 peers · U 1.365 / 94.217 · B 1.062 / 99.605 · T -1.857 / 96.300 · dictionary pronunciation · dictionary spelling | 96.458 | 0.057065 (different held-out models, folds 0 → 3) | Position 1 · `JH AY` 20/45888 → `L IH` 221/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `dʒ`, after `l` |
| 3921817393/3699 | `art` /ɚt/ · root 1 · `ER T` · fold 3 / 65 peers · U 1.031 / 27.692 · B 1.000 / 0.769 · T -4.977 / 1.538 · dictionary spelling | `ick` /ɪk/ · root 1 · `IH K` · fold 2 / 55 peers · U 1.089 / 76.364 · B 1.006 / 96.364 · T -2.133 / 100.000 | 95.594 | 0.005601 (different held-out models, folds 3 → 2) | Position 1 · `ER T` 0/45888 → `IH K` 244/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` |
| 3921817393/6876 | `meeshed` /mi:ʃt/ · root 1 · `M IY SH T` · fold 0 / 930 peers · U 1.192 / 46.989 · B 1.002 / 3.871 · T -4.081 / 1.075 | `dicked` /dɪkt/ · root 1 · `D IH K T` · fold 0 / 930 peers · U 1.314 / 98.495 · B 1.043 / 99.355 · T -2.057 / 89.892 | 95.484 | 0.041052 | Position 1 · `M IY` 79/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · retry count changed |
| 3921817393/4618 | `saged` /seɪgd/ · root 1 · `S EY G D` · fold 3 / 1005 peers · U 1.203 / 56.219 · B 1.003 / 4.179 · T -3.432 / 4.876 | `dicked` /dɪkt/ · root 1 · `D IH K T` · fold 0 / 930 peers · U 1.314 / 98.495 · B 1.043 / 99.355 · T -2.057 / 89.892 | 95.176 | 0.040656 (different held-out models, folds 3 → 0) | Position 1 · `S EY` 82/45888 → `D IH` 1369/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `d` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/8270 | `bossed` /bʌst/ · root 1 · `B AH S T` · fold 0 / 930 peers · U 1.306 / 97.581 · B 1.036 / 97.903 · T -2.256 / 76.183 · dictionary pronunciation · dictionary spelling | `vonged` /vɔŋd/ · root 1 · `V AO NG D` · fold 4 / 920 peers · U 1.104 / 5.652 · B 1.002 / 1.413 · T -3.303 / 6.739 | -96.490 | -0.034357 (different held-out models, folds 0 → 4) | Position 1 · `B AH` 240/45888 → `V AO` 9/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `v` |
| 3948943232/1088 | `ins` /ɪnz/ · root 1 · `IH N Z` · fold 1 / 401 peers · U 1.146 / 58.105 · B 1.031 / 99.002 · T -1.974 / 98.753 · dictionary pronunciation · dictionary spelling | `oles` /əʊlz/ · root 1 · `OW L Z` · fold 0 / 447 peers · U 1.078 / 10.403 · B 1.001 / 3.915 · T -2.670 / 56.711 · dictionary pronunciation · dictionary spelling | -95.088 | -0.030093 (different held-out models, folds 1 → 0) | Position 1 · `IH N` 1425/45888 → `OW L` 15/45888 | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · retry count changed |
| 3948943232/9318 | `rese` /ri:z/ · root 1 · `R IY Z` · fold 2 / 414 peers · U 1.134 / 48.309 · B 1.023 / 96.860 · T -1.703 / 99.517 | `toid` /tʰɔɪd/ · root 1 · `T OY D` · fold 2 / 414 peers · U 1.085 / 15.580 · B 1.000 / 2.053 · T -2.733 / 56.159 · dictionary pronunciation | -94.807 | -0.022251 | Position 1 · `R IY` 965/45888 → `T OY` 13/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `t` · retry count changed · aspiration events differ |
| 2089697863/348 | `bossed` /bʌst/ · root 1 · `B AH S T` · fold 0 / 930 peers · U 1.306 / 97.581 · B 1.036 / 97.903 · T -2.256 / 76.183 · dictionary pronunciation · dictionary spelling | `nonged` /nɔŋd/ · root 1 · `N AO NG D` · fold 2 / 976 peers · U 1.114 / 7.992 · B 1.002 / 4.098 · T -3.407 / 6.250 | -93.805 | -0.033540 (different held-out models, folds 0 → 2) | Position 1 · `B AH` 240/45888 → `N AO` 44/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `n` |
| 101601885/3139 | `gised` /dʒaɪst/ · root 1 · `JH AY S T` · fold 4 / 920 peers · U 1.214 / 62.283 · B 1.027 / 93.913 · T -3.388 / 5.217 | `lersed` /lɚzd/ · root 1 · `L ER Z D` · fold 3 / 1005 peers · U 1.131 / 9.652 · B 1.001 / 0.299 · T -3.847 / 1.891 | -93.615 | -0.025731 (different held-out models, folds 4 → 3) | Position 1 · `JH AY` 20/45888 → `L ER` 14/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `dʒ`, after `l` |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/2668 | `irlgeask` /ˈɪrl.gi:sk/ · root 2 · `IH R L G IY S K` · fold 0 / 1435 peers · U 1.359 / 41.115 · B 1.005 / 0.209 · T -4.064 / 0.139 | `instost` /ˈɪn.stəst/ · root 2 · `IH N S T AH S T` · fold 2 / 1367 peers · U 1.578 / 99.561 · B 1.116 / 100.000 · T -1.907 / 91.075 | 99.791 | 0.110962 (different held-out models, folds 0 → 2) | Position 1 · `IH R` 102/45888 → `IH N` 1425/45888 | Different winning attempts (before 6, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 3948943232/1313 | `artyauve` /ˈɚtˌjɑv/ · root 2 · `ER T Y AA V` · fold 4 / 1376 peers · U 1.061 / 0.000 · B 1.000 / 0.000 · T -5.368 / 0.000 | `inshal` /ˈɪn.ʃəl/ · root 2 · `IH N SH AH L` · fold 3 / 1392 peers · U 1.318 / 85.489 · B 1.064 / 99.784 · T -2.141 / 75.790 | 99.784 | 0.063463 (different held-out models, folds 4 → 3) | Position 1 · `ER T` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 3948943232/1942 | `uleher` /ˈul.hɚ/ · root 2 · `UW L HH ER` · fold 4 / 920 peers · U 1.119 / 9.674 · B 1.000 / 0.000 · T -5.949 / 0.000 | `inscy` /ˈɪn.si:/ · root 2 · `IH N S IY` · fold 3 / 1005 peers · U 1.247 / 82.985 · B 1.041 / 99.403 · T -1.832 / 98.806 | 99.403 | 0.040733 (different held-out models, folds 4 → 3) | Position 1 · `UW L` 0/45888 → `IH N` 1425/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` |
| 3948943232/1285 | `apetho` /ˈeɪpˌθəʊ/ · root 2 · `EY P TH OW` · fold 0 / 930 peers · U 1.043 / 0.215 · B 1.000 / 0.000 · T -4.900 / 0.108 | `incur` /ˌɪnˈkʰɚ/ · root 2 · `IH N K ER` · fold 4 / 920 peers · U 1.248 / 86.033 · B 1.040 / 99.402 · T -2.032 / 91.576 · dictionary pronunciation · dictionary spelling | 99.402 | 0.039796 (different held-out models, folds 0 → 4) | Position 1 · `EY P` 9/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `ɪ` · retry count changed · aspiration events differ |
| 101601885/3418 | `nomzool` /ˈnɔmˌzʊl/ · root 2 · `N AO M Z UH L` · fold 2 / 1504 peers · U 1.189 / 3.723 · B 1.004 / 0.332 · T -4.259 / 0.066 · rare `Z UH` | `ristick` /ˌrɪˈstɪk/ · root 2 · `R IH S T IH K` · fold 0 / 1543 peers · U 1.445 / 96.630 · B 1.085 / 99.676 · T -1.826 / 94.880 | 99.344 | 0.081413 (different held-out models, folds 2 → 0) | Position 1 · `N AO` 44/45888 → `R IH` 635/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `r` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/7312 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `isia` /ˈɪʒ.ə/ · root 2 · `IH ZH AH` · fold 4 / 394 peers · U 1.101 / 21.827 · B 1.000 / 0.127 · T -4.020 / 5.076 | -99.649 | -0.035059 (different held-out models, folds 0 → 4) | Position 1 · `IH N` 1425/45888 → `IH ZH` 0/45888 | Different winning attempts (before 9, after 6) · `engineDraws` (after), syllable 1, coda 1 before `n`, after `ʒ` |
| 3948943232/4021 | `inner` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation · dictionary spelling | `ephy` /ˈɜˌfi:/ · root 2 · `ER F IY` · fold 4 / 394 peers · U 1.027 / 0.508 · B 1.000 / 0.508 · T -4.684 / 1.269 | -98.350 | -0.032696 | Position 1 · `IH N` 1425/45888 → `ER F` 0/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` |
| 3948943232/7125 | `innur` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation | `ogay` /ˌɔˈgeɪ/ · root 2 · `AO G EY` · fold 4 / 394 peers · U 1.029 / 0.508 · B 1.000 / 0.508 · T -4.976 / 0.761 | -98.350 | -0.032642 | Position 1 · `IH N` 1425/45888 → `AO G` 7/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɔ` |
| 3921817393/3744 | `mickan` /ˈmɪk.ən/ · root 2 · `M IH K AH N` · fold 4 / 1376 peers · U 1.404 / 99.055 · B 1.062 / 99.491 · T -1.880 / 95.131 | `burseem` /ˈbɚʒˌi:m/ · root 2 · `B ER ZH IY M` · fold 3 / 1392 peers · U 1.155 / 5.532 · B 1.004 / 1.437 · T -3.919 / 0.718 · rare `ZH IY` | -98.054 | -0.058173 (different held-out models, folds 4 → 3) | Position 1 · `M IH` 453/45888 → `B ER` 112/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `b` · retry count changed |
| 2089697863/6047 | `intap` /ˈɪnt.əp/ · root 2 · `IH N T AH P` · fold 2 / 1396 peers · U 1.334 / 89.040 · B 1.060 / 99.284 · T -2.322 / 54.298 | `ebzich` /ˈɛb.zɪtʃ/ · root 2 · `EH B Z IH CH` · fold 3 / 1392 peers · U 1.124 / 1.509 · B 1.004 / 1.365 · T -4.422 / 0.287 | -97.919 | -0.056102 (different held-out models, folds 2 → 3) | Position 1 · `IH N` 1425/45888 → `EH B` 5/45888 | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` · retry count changed |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/4404 | `watemoaft` /ˈweɪ.tʰɛˌməʊft/ · root 3 · `W EY T EH M OW F T` · fold 2 / 1236 peers · U 1.292 / 3.641 · B 1.011 / 0.405 · T -3.788 / 0.405 | `kennulant` /ˈkʰɛ.nə.lənt/ · root 3 · `K EH N AH L AH N T` · fold 1 / 1121 peers · U 1.729 / 99.911 · B 1.122 / 99.108 · T -2.464 / 23.818 | 98.703 | 0.111221 (different held-out models, folds 2 → 1) | Position 1 · `W EY` 102/45888 → `K EH` 70/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `w`, after `k` · aspiration events differ |
| 3921817393/4477 | `meyimed` /ˈmɛ.jɪˌmɛd/ · root 3 · `M EH Y IH M EH D` · fold 3 / 1430 peers · U 1.283 / 13.007 · B 1.009 / 1.678 · T -3.832 / 0.559 · rare `EH Y` | `dililan` /ˈdɪ.lə.lən/ · root 3 · `D IH L AH L AH N` · fold 2 / 1367 peers · U 1.608 / 99.707 · B 1.131 / 100.000 · T -2.571 / 21.873 | 98.322 | 0.121534 (different held-out models, folds 3 → 2) | Position 1 · `M EH` 247/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` |
| 2089697863/7346 | `hathisharls` /ˌhætˈθɪʃ.ɚlz/ · root 3 · `HH AE T TH IH SH ER L Z` · fold 0 / 880 peers · U 1.441 / 16.477 · B 1.023 / 1.818 · T -4.306 / 0.000 | `disensons` /ˈdɪ.sən.sənz/ · root 3 · `D IH S AH N S AH N Z` · fold 1 / 846 peers · U 1.796 / 99.882 · B 1.177 / 99.527 · T -1.753 / 93.735 | 97.709 | 0.154595 (different held-out models, folds 0 → 1) | Position 1 · `HH AE` 222/45888 → `D IH` 1369/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 101601885/1146 | `zocaloar` /zəkˈɑ.ləʊr/ · root 3 · `Z AH K AA L OW R` · fold 4 / 1471 peers · U 1.262 / 7.206 · B 1.010 / 1.632 · T -4.913 / 0.000 | `dilutan` /ˈdɪ.lu.tən/ · root 3 · `D IH L UW T AH N` · fold 0 / 1435 peers · U 1.504 / 93.171 · B 1.095 / 99.233 · T -2.180 / 60.697 | 97.602 | 0.084689 (different held-out models, folds 4 → 0) | Position 1 · `Z AH` 0/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `z`, after `d` · retry count changed · aspiration events differ |
| 2089697863/3324 | `tanganidge` /tʰəŋˈgɑ.nɪdʒ/ · root 3 · `T AH NG G AA N IH JH` · fold 1 / 1121 peers · U 1.319 / 6.334 · B 1.017 / 2.409 · T -3.587 / 0.178 | `narpanan` /ˈnɑr.pʰə.nən/ · root 3 · `N AA R P AH N AH N` · fold 2 / 1236 peers · U 1.574 / 93.042 · B 1.122 / 99.272 · T -2.422 / 26.780 | 96.863 | 0.104577 (different held-out models, folds 1 → 2) | Position 1 · `T AH` 104/45888 → `N AA` 179/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `n` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7671 | `nugeanon` /ˈnudʒ.ənˌʌn/ · root 3 · `N UW JH AH N AH N` · fold 1 / 1429 peers · U 1.430 / 72.778 · B 1.089 / 98.111 · T -2.897 / 7.908 | `wishemern` /ˈwɪ.ʃi:.mɚn/ · root 3 · `W IH SH IY M ER N` · fold 2 / 1367 peers · U 1.307 / 19.312 · B 1.009 / 1.683 · T -3.949 / 0.146 | -96.428 | -0.079516 (different held-out models, folds 1 → 2) | Position 1 · `N UW` 119/45888 → `W IH` 233/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `w` · retry count changed |
| 2089697863/7452 | `aftilan` /ˈæft.ə.lən/ · root 3 · `AE F T AH L AH N` · fold 2 / 1367 peers · U 1.463 / 85.296 · B 1.094 / 98.830 · T -2.459 / 29.993 | `apliekerfe` /ˈæˌpʰli:.kɚv/ · root 3 · `AE P L IY K ER V` · fold 1 / 1429 peers · U 1.225 / 3.149 · B 1.011 / 2.729 · T -3.402 / 1.819 | -96.100 | -0.082959 (different held-out models, folds 2 → 1) | Position 1 · `AE F` 47/45888 → `AE P` 52/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, coda 1 before `f`, after absent · retry count changed · aspiration events differ |
| 69212153/1464 | `maliling` /ˈmeɪ.lə.lɪŋ/ · root 3 · `M EY L AH L IH NG` · fold 1 / 1429 peers · U 1.449 / 80.476 · B 1.094 / 99.090 · T -2.555 / 22.323 | `durbijad` /dɚˈbɪ.dʒəd/ · root 3 · `D ER B IH JH AH D` · fold 0 / 1435 peers · U 1.361 / 41.882 · B 1.013 / 4.599 · T -3.239 / 2.509 | -94.491 | -0.081350 (different held-out models, folds 1 → 0) | Position 1 · `M EY` 106/45888 → `D ER` 47/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` |
| 2089697863/7236 | `innozans` /ˌɪˈnʌ.zənz/ · root 3 · `IH N AH Z AH N Z` · fold 0 / 1435 peers · U 1.450 / 79.652 · B 1.077 / 92.892 · T -2.183 / 60.488 | `issigears` /ɪˈsɪˌgi:rz/ · root 3 · `IH S IH G IY R Z` · fold 0 / 1435 peers · U 1.253 / 7.108 · B 1.005 / 0.139 · T -3.062 / 4.808 | -92.753 | -0.071956 | Position 1 · `IH N` 1425/45888 → `IH S` 26/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `s` |
| 2089697863/7153 | `dunitronts` /ˈdʌ.nə.trənts/ · root 3 · `D AH N AH T R AH N T S` · fold 0 / 546 peers · U 1.835 / 99.817 · B 1.169 / 91.209 · T -2.035 / 58.608 | `goleeflilds` /ˈgəʊ.li:.flaɪldz/ · root 3 · `G OW L IY F L AY L D Z` · fold 0 / 546 peers · U 1.447 / 4.945 · B 1.024 / 0.733 · T -2.923 / 1.465 | -90.476 | -0.145096 | Position 1 · `D AH` 159/45888 → `G OW` 37/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `g` · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/4230 | `dolivibloars` /ˈdɔl.əˌvɪ.bləʊrz/ · root 4 · `D AO L AH V IH B L OW R Z` · fold 4 / 374 peers · U 1.523 / 8.556 · B 1.022 / 0.535 · T -4.059 / 0.000 | `purdenenshans` /ˈpʰɚ.də.nən.ʃənz/ · root 4 · `P ER D AH N AH N SH AH N Z` · fold 2 / 347 peers · U 1.857 / 97.406 · B 1.251 / 99.712 · T -2.263 / 19.308 | 99.177 | 0.229464 (different held-out models, folds 4 → 2) | Position 1 · `D AO` 59/45888 → `P ER` 305/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `p` · retry count changed · aspiration events differ |
| 3921817393/7498 | `thacackafoil` /θəˈkʰæk.ə.fɔɪl/ · root 4 · `TH AH K AE K AH F OY L` · fold 4 / 906 peers · U 1.369 / 4.525 · B 1.017 / 0.773 · T -3.939 / 0.000 | `pagelinan` /ˈpʰɑˌdʒɛ.lə.nən/ · root 4 · `P AA JH EH L AH N AH N` · fold 0 / 880 peers · U 1.627 / 88.750 · B 1.140 / 96.364 · T -2.715 / 6.136 | 95.591 | 0.123162 (different held-out models, folds 4 → 0) | Position 1 · `TH AH` 28/45888 → `P AA` 284/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `θ`, after `p` · retry count changed · aspiration events differ |
| 69212153/7038 | `hiffachaso` /ˈhɪˌfæ.tʃəz.əʊ/ · root 4 · `HH IH F AE CH AH Z OW` · fold 2 / 1236 peers · U 1.376 / 21.036 · B 1.014 / 1.214 · T -3.849 / 0.324 | `dimenusa` /ˈdɪ.mə.nə.sə/ · root 4 · `D IH M AH N AH S AH` · fold 4 / 1188 peers · U 1.707 / 99.916 · B 1.109 / 96.549 · T -2.475 / 21.549 | 95.335 | 0.095039 (different held-out models, folds 2 → 4) | Position 1 · `HH IH` 136/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 101601885/8696 | `aniggivuret` /æ.nəˈgɪ.vɚt/ · root 4 · `AE N AH G IH V ER T` · fold 3 / 1203 peers · U 1.373 / 18.786 · B 1.017 / 1.829 · T -2.588 / 14.464 | `abborcolan` /æˈbɚ.kə.lən/ · root 4 · `AE B ER K AH L AH N` · fold 0 / 1228 peers · U 1.469 / 57.736 · B 1.107 / 97.068 · T -2.546 / 17.915 | 95.240 | 0.089762 (different held-out models, folds 3 → 0) | Position 1 · `AE N` 241/45888 → `AE B` 76/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 2, onset 1 before `n`, after `b` · retry count changed · aspiration events differ |
| 3921817393/9673 | `arralonerp` /əˈrælˌɑ.nɚp/ · root 4 · `AH R AE L AA N ER P` · fold 2 / 1236 peers · U 1.335 / 10.841 · B 1.018 / 3.236 · T -4.866 / 0.000 | `inalushan` /ˈɪ.nə.lu.ʃən/ · root 4 · `IH N AH L UW SH AH N` · fold 0 / 1228 peers · U 1.434 / 43.160 · B 1.114 / 98.046 · T -1.842 / 90.554 | 94.809 | 0.095248 (different held-out models, folds 2 → 0) | Position 1 · `AH R` 2/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 2, onset 1 before `r`, after `n` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/5945 | `wicataton` /ˈwaɪ.kʰə.tʰə.tʰən/ · root 4 · `W AY K AH T AH T AH N` · fold 3 / 889 peers · U 1.732 / 99.325 · B 1.137 / 94.488 · T -3.007 / 1.687 | `cakerbeper` /ˈkʰeɪ.kʰɚˌbi:.pʰɪr/ · root 4 · `K EY K ER B IY P IH R` · fold 2 / 870 peers · U 1.400 / 10.000 · B 1.010 / 0.230 · T -2.949 / 2.989 | -94.258 | -0.127229 (different held-out models, folds 3 → 2) | Position 1 · `W AY` 98/45888 → `K EY` 64/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `w`, after `k` · aspiration events differ |
| 3921817393/282 | `azzelkintan` /əˈzɜl.kən.tʰən/ · root 4 · `AH Z ER L K AH N T AH N` · fold 1 / 571 peers · U 1.664 / 74.606 · B 1.168 / 92.644 · T -3.277 / 0.350 | `akesoxitach` /ˌeɪkˈsɔgʒ.ə.tɑtʃ/ · root 4 · `EY K S AO G ZH AH T AA CH` · fold 2 / 578 peers · U 1.359 / 1.730 · B 1.028 / 2.422 · T -5.005 / 0.000 · rare `G ZH` | -90.222 | -0.140375 (different held-out models, folds 1 → 2) | Position 1 · `AH Z` 2/45888 → `EY K` 12/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `eɪ` · retry count changed · aspiration events differ |
| 3948943232/6443 | `songanican` /ˈsɑŋ.ə.nɪ.kʰən/ · root 4 · `S AA NG AH N IH K AH N` · fold 1 / 846 peers · U 1.691 / 97.991 · B 1.128 / 91.017 · T -3.343 / 0.827 · rare `NG AH` | `titahorjork` /ˈtʰɪ.tə.hɚ.dʒɚk/ · root 4 · `T IH T AH HH ER JH ER K` · fold 1 / 846 peers · U 1.441 / 18.440 · B 1.021 / 2.128 · T -3.956 / 0.000 | -88.889 | -0.106856 | Position 1 · `S AA` 95/45888 → `T IH` 109/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `t` · retry count changed · boundary events differ · hiatus events differ · aspiration events differ |
| 101601885/4482 | `lorannital` /ˈlɔr.əˌnɪ.tʰəl/ · root 4 · `L AO R AH N IH T AH L` · fold 3 / 889 peers · U 1.674 / 95.163 · B 1.124 / 89.201 · T -2.293 / 30.146 | `tezizofel` /tʰɪ.zəˈzɑ.fɛl/ · root 4 · `T IH Z AH Z AA F EH L` · fold 2 / 870 peers · U 1.421 / 13.793 · B 1.015 / 0.460 · T -3.705 / 0.115 | -88.742 | -0.109367 (different held-out models, folds 3 → 2) | Position 1 · `L AO` 95/45888 → `T IH` 109/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `t` · retry count changed · aspiration events differ |
| 3948943232/6994 | `cikilitis` /ˈsɪ.kʰəl.ət.ɪs/ · root 4 · `S IH K AH L AH T IH S` · fold 3 / 889 peers · U 1.827 / 100.000 · B 1.119 / 87.739 · T -2.399 / 19.910 | `likemedirce` /ˈlaɪˌkʰɛ.mɛ.dɚs/ · root 4 · `L AY K EH M EH D ER S` · fold 0 / 880 peers · U 1.353 / 2.500 · B 1.014 / 0.568 · T -3.379 / 0.341 | -87.171 | -0.105527 (different held-out models, folds 3 → 0) | Position 1 · `S IH` 378/45888 → `L AY` 129/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `l` · retry count changed · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/2248 | `fimopticlectiticies` /fɪˈmɔp.tək.ləkt.ɪ.tɪ.si:z/ · root 7 · `F IH M AO P T AH K L AH K T IH T IH S IY Z` · fold 1 / 1 peers · U 2.775 / 100.000 · B 1.098 / 0.000 · T -3.258 / 0.000 | `cormyubilisetansos` /ˈkʰɔr.mju.bə.lɪ.sə.tən.səʊz/ · root 7 · `K AO R M Y UW B AH L IH S AH T AH N S OW Z` · fold 0 / 1 peers · U 2.090 / 100.000 · B 1.212 / 100.000 · T -2.327 / 0.000 | 100.000 | 0.113742 (different held-out models, folds 1 → 0) | Position 1 · `F IH` 212/45888 → `K AO` 191/45888 | Different winning attempts (before 8, after 4) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `k` · boundary events differ · aspiration events differ |
| 3948943232/3268 | `tabbenumibowls` /ˈtʰæˌbɛ.nə.mə.bəʊlz/ · root 5 · `T AE B EH N AH M AH B OW L Z` · fold 4 / 193 peers · U 1.691 / 24.352 · B 1.054 / 2.591 · T -2.976 / 0.518 | `tanenesenans` /ˈtʰɑ.nəˌni:.ʃə.nənz/ · root 5 · `T AA N AH N IY SH AH N AH N Z` · fold 0 / 210 peers · U 1.998 / 100.000 · B 1.304 / 100.000 · T -2.690 / 2.857 | 97.409 | 0.249253 (different held-out models, folds 4 → 0) | Position 1 · `T AE` 172/45888 → `T AA` 92/45888 | Same winning attempt 2 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɑ` |
| 101601885/2012 | `tomaptactitreeks` /ˌtʰɔm.əpˈtʰækt.ə.tri:ks/ · root 5 · `T AO M AH P T AE K T AH T R IY K S` · fold 4 / 16 peers · U 1.977 / 56.250 · B 1.074 / 0.000 · T -3.312 / 0.000 | `dingintintermans` /ˈdɪŋ.gənˌtʰɪn.tɚ.mənz/ · root 5 · `D IH NG G AH N T IH N T ER M AH N Z` · fold 1 / 14 peers · U 2.138 / 100.000 · B 1.320 / 92.857 · T -1.915 / 64.286 | 92.857 | 0.245942 (different held-out models, folds 4 → 1) | Position 1 · `T AO` 72/45888 → `D IH` 1369/45888 | Different winning attempts (before 15, after 10) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `d` · boundary events differ · aspiration events differ |
| 69212153/5890 | `fappipesabcidots` /fæˌpʰɪ.pʰɪˈsæb.sə.dəts/ · root 6 · `F AE P IH P IH S AE B S AH D AH T S` · fold 3 / 25 peers · U 1.942 / 52.000 · B 1.085 / 4.000 · T -3.136 / 0.000 | `restetatorfasans` /ˈrɛˌsti:.tʰæ.tʰɚ.fə.sənz/ · root 6 · `R EH S T IY T AE T ER F AH S AH N Z` · fold 2 / 14 peers · U 2.108 / 92.857 · B 1.238 / 92.857 · T -2.472 / 0.000 | 88.857 | 0.153025 (different held-out models, folds 3 → 2) | Position 1 · `F AE` 143/45888 → `R EH` 400/45888 | Different winning attempts (before 13, after 19) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `r` · aspiration events differ |
| 3921817393/1355 | `mirinsaicsidizas` /ˈmɪ.rɪns.eɪk.səˌdɪ.zəs/ · root 6 · `M IH R IH N S EY K S AH D IH Z AH S` · fold 3 / 25 peers · U 2.094 / 88.000 · B 1.073 / 4.000 · T -2.896 / 0.000 | `pameptotamenwam` /ˈpʰɑ.mɛp.tʰə.tə.mən.wəm/ · root 6 · `P AA M EH P T AH T AH M AH N W AH M` · fold 2 / 14 peers · U 2.081 / 92.857 · B 1.244 / 92.857 · T -3.428 / 0.000 | 88.857 | 0.170760 (different held-out models, folds 3 → 2) | Position 1 · `M IH` 453/45888 → `P AA` 284/45888 | Different winning attempts (before 3, after 9) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `p` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/590 | `saptaplisulenonsy` /ˈsɑp.təpˌlɪ.sʌ.lən.ən.si:/ · root 7 · `S AA P T AH P L IH S AH L AH N AH N S IY` · fold 3 / 4 peers · U 2.635 / 100.000 · B 1.324 / 100.000 · T -2.533 / 25.000 | `rilevercunstorgafy` /rɪ.lə.vɚ.kʰʌnˈstɔr.gə.faɪ/ · root 7 · `R IH L AH V ER K AH N S T AO R G AH F AY` · fold 4 / 2 peers · U 1.988 / 0.000 · B 1.157 / 0.000 · T -2.252 / 0.000 | -100.000 | -0.167092 (different held-out models, folds 3 → 4) | Position 1 · `S AA` 95/45888 → `R IH` 635/45888 | Different winning attempts (before 9, after 6) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `r` · aspiration events differ |
| 3948943232/6542 | `vodvockolinan` /ˈvɔd.vəˌkʰʌ.lən.ən/ · root 5 · `V AO D V AH K AH L AH N AH N` · fold 3 / 200 peers · U 1.875 / 86.500 · B 1.257 / 96.500 · T -3.162 / 0.500 | `limandapacole` /lɪˈmɑnˌdɑ.pʰə.kʰəʊl/ · root 5 · `L IH M AA N D AA P AH K OW L` · fold 4 / 193 peers · U 1.591 / 6.218 · B 1.033 / 0.000 · T -3.065 / 0.518 | -96.500 | -0.224291 (different held-out models, folds 3 → 4) | Position 1 · `V AO` 9/45888 → `L IH` 221/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `l` · retry count changed · aspiration events differ |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `califferovicherla` /ˈkʰɑ.ləˌfɛ.rə.və.tʃɚ.lə/ · root 7 · `K AA L AH F EH R AH V AH CH ER L AH` · fold 2 / 31 peers · U 1.866 / 45.161 · B 1.049 / 0.000 · T -2.733 / 6.452 | -90.323 | -0.227235 | Position 1 · `R IY` 965/45888 → `K AA` 681/45888 | Different winning attempts (before 11, after 16) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 101601885/4991 | `vickenipiman` /ˈvɪk.əˌnɪp.ə.mən/ · root 5 · `V IH K AH N IH P AH M AH N` · fold 1 / 376 peers · U 1.834 / 92.819 · B 1.182 / 81.915 · T -2.459 / 7.979 | `lalividertorm` /ˈlæ.lɪ.və.dɚ.tɚm/ · root 5 · `L AE L IH V AH D ER T ER M` · fold 3 / 329 peers · U 1.582 / 18.237 · B 1.036 / 1.216 · T -3.563 / 0.000 | -80.699 | -0.145497 (different held-out models, folds 1 → 3) | Position 1 · `V IH` 122/45888 → `L AE` 186/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `l` · retry count changed · aspiration events differ |
| 3921817393/6494 | `habichedanal` /həbˈaɪk.ɪ.dən.əl/ · root 5 · `HH AH B AY K IH D AH N AH L` · fold 1 / 376 peers · U 1.741 / 69.947 · B 1.170 / 77.926 · T -2.541 / 4.787 | `sekehasedern` /sɛˈkʰi:.hɑ.si:.dɚn/ · root 5 · `S EH K IY HH AA S IY D ER N` · fold 3 / 329 peers · U 1.577 / 18.237 · B 1.020 / 0.000 · T -3.210 / 0.608 | -77.926 | -0.150230 (different held-out models, folds 1 → 3) | Position 1 · `HH AH` 132/45888 → `S EH` 317/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `s` · retry count changed · aspiration events differ |
