# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `merge-base-4a50c9564669` | `4a50c9564669c3a81ffc33c36c8ed7288f64d86f` (clean) · source `c541f705f69c619282315c2aa43f42a8d62054f3acd2d7419ca7fc2b77915d36` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `candidate-b48f179f7971` | `b48f179f79718fe64f18a611d7c4c959e275d7d6` (clean) · source `b702185281051916df50eac228c73cd45ff8f34e65e089e81c25bc768c25389f` | `7c014f144ff043cfc1474cf89a4882a072c3c9b90db13eb7ee93f9efc7e6f991` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `451f4e5fab7285cc7f61f886391d6ac21ed042eb468e262790ea9e467a6c9862`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `4e16c41c26893d6fc3e61a350ed53000319fadccfe6647fa6a502306adbaa035`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49993 | 49981 | 49979 | 49978/50000 | 0 | 0 | 30213 |
| Before root 1 | 10710 | 10703 | 10691 | 10689 | 10689/10710 | 0 | 0 | 5036 |
| Before root 2 | 26554 | 26554 | 26554 | 26554 | 26553/26554 | 0 | 0 | 16851 |
| Before root 3 | 8769 | 8769 | 8769 | 8769 | 8769/8769 | 0 | 0 | 5510 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 1998 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 818 |
| Seed 69212153 | 10000 | 10000 | 9995 | 9996 | 9995/10000 | 0 | 0 | 6091 |
| Seed 101601885 | 10000 | 9999 | 9997 | 9997 | 9997/10000 | 0 | 0 | 6074 |
| Seed 3921817393 | 10000 | 9998 | 9998 | 9997 | 9997/10000 | 0 | 0 | 6040 |
| Seed 3948943232 | 10000 | 9996 | 9995 | 9992 | 9992/10000 | 0 | 0 | 6037 |
| Seed 2089697863 | 10000 | 10000 | 9996 | 9997 | 9997/10000 | 0 | 0 | 5971 |

Showing 20 of 49993 changed draws in protocol order. The JSON lists every changed draw and its row index.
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
| 69212153/10 | `spaw` /spɔ/ | `thro` /θrɔ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `θ` · retry count changed |
| 69212153/11 | `rissed` /rɪst/ | `vimed` /vaɪmd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `v` · retry count changed |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `trihas` /ˈtʰrɪ.hɑz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 5) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `t` · retry count changed · aspiration events differ |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnustraning` /ˌʌnˈnʌ.strən.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `n` · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `cedes` /si:dz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `caspoin` /ˈkʰɑ.spɔɪn/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `finselange` /ˈfɪn.sɪ.ləndʒ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `stroldols` /ˈstrʌl.dɔlz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, onset 2 before `k`, after `t` · retry count changed |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `coumlist` /ˈkʰaʊmˌlɪst/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `insortses` /ˌɪnˈsɔrts.ɪz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281309. Repeats count at every position within a word.

1075 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4028 | 6671 | +2643 | 143.561 | 237.141 |
| `S T` | 2740 | 5333 | +2593 | 97.656 | 189.578 |
| `SH AH` | 388 | 2508 | +2120 | 13.829 | 89.155 |
| `AO R` | 285 | 1581 | +1296 | 10.158 | 56.202 |
| `D IH` | 1511 | 2581 | +1070 | 53.853 | 91.750 |
| `AH K` | 2599 | 954 | -1645 | 92.630 | 33.913 |
| `AH R` | 1297 | 254 | -1043 | 46.226 | 9.029 |
| `IH L` | 1993 | 1221 | -772 | 71.032 | 43.404 |
| `AH T` | 2794 | 2049 | -745 | 99.580 | 72.838 |
| `K IY` | 1127 | 405 | -722 | 40.167 | 14.397 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 4 | 49.569 | 40.359 | 7931/49996 | 4.068 | 12.426 | -8.524 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | -1.034 | 2.156 | -1.923 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 50.680 | 40.767 | 3785/26554 | 6.875 | 14.268 | -9.019 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 43.622 | 29.882 | 2006/8769 | 4.014 | 12.879 | -13.308 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 32.846 | 17.628 | 1114/2969 | -0.254 | 7.695 | -12.664 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 4 | 25.000 | 10.893 | 482/994 | -5.403 | 4.475 | -11.811 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 15.461 | 20991/49996 (41.99%) | 2141/50000 (4.28%) | 3364/50000 (6.73%) | 1966/50000 (3.93%) | 0.98% to 1.45% (mean 1.17%) per seed | 1.31% to 1.72% (mean 1.43%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 15.000 | 4247/9999 (42.47%) | 414/10000 (4.14%) | 679/10000 (6.79%) | 395/10000 (3.95%) | 145/10000 (1.45%) | 172/10000 (1.72%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 15.100 | 4232/9998 (42.33%) | 450/10000 (4.50%) | 666/10000 (6.66%) | 371/10000 (3.71%) | 113/10000 (1.13%) | 135/10000 (1.35%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 15.976 | 4135/10000 (41.35%) | 424/10000 (4.24%) | 688/10000 (6.88%) | 414/10000 (4.14%) | 111/10000 (1.11%) | 141/10000 (1.41%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 15.495 | 4183/10000 (41.83%) | 429/10000 (4.29%) | 664/10000 (6.64%) | 402/10000 (4.02%) | 120/10000 (1.20%) | 131/10000 (1.31%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 15.682 | 4194/9999 (41.94%) | 424/10000 (4.24%) | 667/10000 (6.67%) | 384/10000 (3.84%) | 98/10000 (0.98%) | 134/10000 (1.34%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 15.000 to 15.976 (mean 15.451) | 9.325 to 10.262 (mean 9.698) | 9.702 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 41.35% to 42.47% (mean 41.99%) | -17.75 to -17.06 (mean -17.39) | -17.39 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 4.14% to 4.50% (mean 4.28%) | -2.80 to -2.40 (mean -2.70) | -2.70 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 6.64% to 6.88% (mean 6.73%) | +1.22 to +1.89 (mean +1.52) | +1.52 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 3.71% to 4.14% (mean 3.93%) | 0.00 to +0.78 (mean +0.49) | +0.49 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 0.98% to 1.45% (mean 1.17%) | +0.05 to +0.66 (mean +0.28) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 1.31% to 1.72% (mean 1.43%) | +0.26 to +0.76 (mean +0.43) | — |

242 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 71 |
| before | `IY NG` | 1 | 179 | 5 |
| before | `L L` | 3 | 114 | 89 |
| before | `OW NG` | 0 | 111 | 0 |
| before | `F K` | 4 | 100 | 6 |
| before | `Y EY` | 4 | 98 | 13 |
| before | `V UW` | 2 | 86 | 11 |
| before | `AW K` | 0 | 77 | 3 |
| before | `Y AY` | 1 | 75 | 12 |
| before | `AY NG` | 0 | 73 | 3 |
| after | `NG AH` | 4 | 71 | 266 |
| after | `AH IH` | 1 | 72 | 201 |
| after | `ZH M` | 1 | 2 | 146 |
| after | `L L` | 3 | 114 | 89 |
| after | `NG EY` | 1 | 7 | 73 |
| after | `NG IY` | 3 | 53 | 72 |
| after | `UH N` | 4 | 248 | 71 |
| after | `AH ER` | 0 | 32 | 61 |
| after | `ZH IY` | 4 | 17 | 56 |
| after | `ZH EY` | 0 | 4 | 54 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 2.273 | 9998 | 6.651 | 9998 |
| 101601885 | 1.726 | 9998 | 6.226 | 9998 |
| 3921817393 | 2.475 | 10000 | 6.598 | 10000 |
| 3948943232 | 1.509 | 9999 | 5.378 | 9999 |
| 2089697863 | 1.837 | 9999 | 6.295 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 2.826 to 4.665 (5 seeds) | 11.145 to 12.990 (5 seeds) | -9.051 to -7.752 (5 seeds) |
| 1 | -2.012 to -0.252 (5 seeds) | 1.669 to 3.042 (5 seeds) | -2.971 to -1.305 (5 seeds) |
| 2 | 5.367 to 8.242 (5 seeds) | 13.866 to 14.548 (5 seeds) | -9.636 to -8.413 (5 seeds) |
| 3 | 1.664 to 5.064 (5 seeds) | 11.577 to 15.577 (5 seeds) | -14.342 to -12.507 (5 seeds) |
| 4 | -2.868 to 1.232 (5 seeds) | 3.832 to 10.232 (5 seeds) | -16.162 to -8.275 (5 seeds) |
| 5+ | -8.057 to 1.688 (5 seeds) | 3.170 to 5.861 (5 seeds) | -16.766 to -8.134 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 1 | 49.734 | 40.543 | 1585/9999 | 3.952 | 12.394 | -8.341 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | -0.252 | 1.862 | -1.604 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 51.049 | 41.304 | 784/5337 | 7.462 | 14.116 | -8.413 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 42.500 | 29.630 | 393/1729 | 1.664 | 12.147 | -13.360 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 35.077 | 19.197 | 212/616 | 1.232 | 8.824 | -14.610 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 1 | 25.000 | 10.638 | 94/197 | -6.016 | 5.861 | -15.228 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 2 | 49.067 | 39.984 | 1584/9998 | 4.581 | 12.653 | -8.737 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | -2.012 | 3.042 | -2.278 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 51.050 | 40.316 | 757/5298 | 7.834 | 14.140 | -9.551 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 41.849 | 28.756 | 412/1724 | 4.944 | 12.005 | -12.935 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 30.894 | 19.994 | 204/578 | 0.568 | 9.375 | -13.149 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 2 | 24.924 | 11.854 | 98/203 | -5.985 | 4.674 | -8.797 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 49.797 | 40.710 | 1598/10000 | 4.665 | 12.990 | -8.740 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | -0.602 | 2.265 | -1.305 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 50.890 | 40.789 | 706/5241 | 8.242 | 14.412 | -9.636 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 45.472 | 31.860 | 399/1792 | 5.064 | 15.577 | -14.342 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 32.011 | 15.076 | 257/613 | -2.868 | 6.189 | -10.930 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 27.540 | 11.170 | 103/209 | -3.710 | 3.170 | -8.134 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 0 | 50.000 | 39.892 | 1593/10000 | 2.826 | 11.145 | -7.752 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | -0.693 | 1.669 | -1.431 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 50.681 | 40.605 | 758/5359 | 5.367 | 13.866 | -8.472 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 43.750 | 29.072 | 403/1759 | 3.439 | 11.577 | -12.507 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 35.323 | 15.712 | 223/568 | 0.997 | 3.832 | -8.275 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 0 | 21.467 | 10.826 | 106/218 | -8.057 | 4.121 | -11.284 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 49.259 | 40.749 | 1571/9999 | 3.915 | 12.880 | -9.051 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | -0.811 | 1.708 | -2.971 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 50.035 | 40.769 | 780/5319 | 5.675 | 14.548 | -9.043 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 43.982 | 29.993 | 399/1765 | 4.443 | 12.989 | -13.371 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 32.835 | 18.492 | 218/594 | 0.998 | 10.232 | -16.162 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 30.259 | 10.904 | 81/167 | 1.688 | 5.764 | -16.766 |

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
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `eleturhornat` /ˈɛ.lə.tʰɚ.hɚ.nət/ · root 5 · `EH L AH T ER HH ER N AH T` · fold 1 / 571 peers · U 1.609 / 50.963 · B 1.051 / 12.609 · T -2.810 / 2.977 | 11.917 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `cowscranted` /ˈkʰəʊ.skrənt.ɪd/ · root 2 · `K OW S K R AH N T IH D` · fold 1 / 571 peers · U 1.717 / 89.492 · B 1.149 / 81.611 · T -2.036 / 60.245 | 62.601 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | -17.912 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebocatest` /ˌpʰri:ˈbɑ.keɪt.ɪst/ · root 2 · `P R IY B AA K EY T IH S T` · fold 3 / 329 peers · U 1.662 / 39.514 · B 1.125 / 45.897 · T -2.290 / 19.757 | 36.387 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | -25.056 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `rownlist` /ˈraʊnˌlɪst/ · root 2 · `R AW N L IH S T` · fold 1 / 1429 peers · U 1.438 / 75.997 · B 1.039 / 46.256 · T -2.477 / 27.152 | 45.767 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `bashipive` /ˌbæˈʃɪp.ɪv/ · root 2 · `B AE SH IH P IH V` · fold 2 / 1367 peers · U 1.306 / 18.727 · B 1.019 / 12.729 · T -2.527 / 25.165 | -29.719 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | 8.585 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snurcormic` /ˈsnɚ.kʰɚ.mɪk/ · root 3 · `S N ER K ER M IH K` · fold 1 / 1121 peers · U 1.431 / 42.551 · B 1.029 / 12.310 · T -3.388 / 0.446 | -72.117 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `pilotichorfig` /pʰɪ.lə.tʰəˈtʃɚ.fɪg/ · root 5 · `P IH L AH T AH CH ER F IH G` · fold 4 / 374 peers · U 1.671 / 43.048 · B 1.053 / 7.487 · T -3.083 / 0.535 | 7.487 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | -56.175 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `cabricmonting` /ˈkʰæ.brək.mənt.ɪŋ/ · root 3 · `K AE B R AH K M AH N T IH NG` · fold 3 / 200 peers · U 1.838 / 76.500 · B 1.223 / 81.000 · T -2.435 / 7.500 | 37.000 |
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
| 101601885/5779 | `en` /ɛn/ · root 1 · `EH N` · fold 1 / 73 peers · U 1.091 / 79.452 · B 1.007 / 98.630 · T -2.846 / 89.041 · dictionary pronunciation · dictionary spelling | `oach` /əʊtʃ/ · root 1 · `OW CH` · fold 0 / 54 peers · U 1.010 / 1.852 · B 1.000 / 0.000 · T -4.825 / 3.704 | -98.630 | -0.006633 (different held-out models, folds 1 → 0) | Position 1 · `EH N` 316/45888 → `OW CH` 0/45888 | Different winning attempts (before 5, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `əʊ` · retry count changed |
| 101601885/6379 | `ooksed` /ukst/ · root 1 · `UW K S T` · fold 2 / 976 peers · U 1.201 / 56.865 · B 1.036 / 98.361 · T -3.759 / 2.254 | `elthed` /ɛlθt/ · root 1 · `EH L TH T` · fold 3 / 1005 peers · U 1.163 / 25.373 · B 1.001 / 0.498 · T -3.453 / 4.378 | -97.863 | -0.035176 (different held-out models, folds 2 → 3) | Position 1 · `UW K` 0/45888 → `EH L` 53/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɛ` |
| 3921817393/8270 | `bossed` /bʌst/ · root 1 · `B AH S T` · fold 0 / 930 peers · U 1.306 / 97.581 · B 1.036 / 97.903 · T -2.256 / 76.183 · dictionary pronunciation · dictionary spelling | `vonged` /vɔŋd/ · root 1 · `V AO NG D` · fold 4 / 920 peers · U 1.104 / 5.652 · B 1.002 / 1.413 · T -3.303 / 6.739 | -96.490 | -0.034357 (different held-out models, folds 0 → 4) | Position 1 · `B AH` 240/45888 → `V AO` 9/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `v` |
| 3948943232/1088 | `ins` /ɪnz/ · root 1 · `IH N Z` · fold 1 / 401 peers · U 1.146 / 58.105 · B 1.031 / 99.002 · T -1.974 / 98.753 · dictionary pronunciation · dictionary spelling | `oles` /əʊlz/ · root 1 · `OW L Z` · fold 0 / 447 peers · U 1.078 / 10.403 · B 1.001 / 3.915 · T -2.670 / 56.711 · dictionary pronunciation · dictionary spelling | -95.088 | -0.030093 (different held-out models, folds 1 → 0) | Position 1 · `IH N` 1425/45888 → `OW L` 15/45888 | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · retry count changed |
| 3948943232/9318 | `rese` /ri:z/ · root 1 · `R IY Z` · fold 2 / 414 peers · U 1.134 / 48.309 · B 1.023 / 96.860 · T -1.703 / 99.517 | `toid` /tʰɔɪd/ · root 1 · `T OY D` · fold 2 / 414 peers · U 1.085 / 15.580 · B 1.000 / 2.053 · T -2.733 / 56.159 · dictionary pronunciation | -94.807 | -0.022251 | Position 1 · `R IY` 965/45888 → `T OY` 13/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `t` · retry count changed · aspiration events differ |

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
| 69212153/6535 | `hoclirweak` /ˈhʌ.klɪr.wi:k/ · root 3 · `HH AH K L IH R W IY K` · fold 1 / 846 peers · U 1.395 / 8.038 · B 1.018 / 1.537 · T -3.491 / 0.473 | `fantinsan` /ˈfæn.tʰən.sən/ · root 3 · `F AE N T AH N S AH N` · fold 1 / 846 peers · U 1.747 / 99.645 · B 1.158 / 99.054 · T -2.081 / 61.229 | 97.518 | 0.139852 | Position 1 · `HH AH` 132/45888 → `F AE` 143/45888 | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `f` · retry count changed · boundary events differ · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7671 | `nugeanon` /ˈnudʒ.ənˌʌn/ · root 3 · `N UW JH AH N AH N` · fold 1 / 1429 peers · U 1.430 / 72.778 · B 1.089 / 98.111 · T -2.897 / 7.908 | `wishemern` /ˈwɪ.ʃi:.mɚn/ · root 3 · `W IH SH IY M ER N` · fold 2 / 1367 peers · U 1.307 / 19.312 · B 1.009 / 1.683 · T -3.949 / 0.146 | -96.428 | -0.079516 (different held-out models, folds 1 → 2) | Position 1 · `N UW` 119/45888 → `W IH` 233/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `w` · retry count changed |
| 2089697863/7452 | `aftilan` /ˈæft.ə.lən/ · root 3 · `AE F T AH L AH N` · fold 2 / 1367 peers · U 1.463 / 85.296 · B 1.094 / 98.830 · T -2.459 / 29.993 | `apliekerfe` /ˈæˌpʰli:.kɚv/ · root 3 · `AE P L IY K ER V` · fold 1 / 1429 peers · U 1.225 / 3.149 · B 1.011 / 2.729 · T -3.402 / 1.819 | -96.100 | -0.082959 (different held-out models, folds 2 → 1) | Position 1 · `AE F` 47/45888 → `AE P` 52/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, coda 1 before `f`, after absent · retry count changed · aspiration events differ |
| 69212153/1464 | `maliling` /ˈmeɪ.lə.lɪŋ/ · root 3 · `M EY L AH L IH NG` · fold 1 / 1429 peers · U 1.449 / 80.476 · B 1.094 / 99.090 · T -2.555 / 22.323 | `durbijad` /dɚˈbɪ.dʒəd/ · root 3 · `D ER B IH JH AH D` · fold 0 / 1435 peers · U 1.361 / 41.882 · B 1.013 / 4.599 · T -3.239 / 2.509 | -94.491 | -0.081350 (different held-out models, folds 1 → 0) | Position 1 · `M EY` 106/45888 → `D ER` 47/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` |
| 2089697863/7236 | `innozans` /ˌɪˈnʌ.zənz/ · root 3 · `IH N AH Z AH N Z` · fold 0 / 1435 peers · U 1.450 / 79.652 · B 1.077 / 92.892 · T -2.183 / 60.488 | `issigiefs` /ɪˈsɪˌgi:fs/ · root 3 · `IH S IH G IY F S` · fold 3 / 1430 peers · U 1.228 / 3.427 · B 1.003 / 0.000 · T -3.429 / 1.678 | -92.892 | -0.073759 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `IH S` 26/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `s` |
| 2089697863/4897 | `innipal` /əˈnɪp.əl/ · root 3 · `AH N IH P AH L` · fold 1 / 1541 peers · U 1.367 / 76.184 · B 1.063 / 95.393 · T -2.219 / 60.286 | `abarkish` /ˈæ.bɚ.kʰɪʃ/ · root 3 · `AE B ER K IH SH` · fold 4 / 1540 peers · U 1.179 / 3.117 · B 1.010 / 6.494 · T -3.283 / 3.377 | -88.899 | -0.053294 (different held-out models, folds 1 → 4) | Position 1 · `AH N` 885/45888 → `AE B` 76/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/8058 | `menlimpatilking` /ˈmɛnˌlɪmp.ɑt.aɪlk.ɪŋ/ · root 4 · `M EH N L IH M P AA T AY L K IH NG` · fold 1 / 34 peers · U 1.685 / 8.824 · B 1.065 / 2.941 · T -2.970 / 0.000 | `dintinbozanting` /ˈdɪn.tʰənˌbəʊʒ.ənt.ɪŋ/ · root 4 · `D IH N T AH N B OW ZH AH N T IH NG` · fold 1 / 34 peers · U 1.976 / 61.765 · B 1.298 / 100.000 · T -2.311 / 14.706 | 97.059 | 0.232981 | Position 1 · `M EH` 247/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · boundary events differ · aspiration events differ |
| 3921817393/7498 | `thacackafoil` /θəˈkʰæk.ə.fɔɪl/ · root 4 · `TH AH K AE K AH F OY L` · fold 4 / 906 peers · U 1.369 / 4.525 · B 1.017 / 0.773 · T -3.939 / 0.000 | `pagelinan` /ˈpʰɑˌdʒɛ.lə.nən/ · root 4 · `P AA JH EH L AH N AH N` · fold 0 / 880 peers · U 1.627 / 88.750 · B 1.140 / 96.364 · T -2.715 / 6.136 | 95.591 | 0.123162 (different held-out models, folds 4 → 0) | Position 1 · `TH AH` 28/45888 → `P AA` 284/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `θ`, after `p` · retry count changed · aspiration events differ |
| 101601885/8696 | `aniggivuret` /æ.nəˈgɪ.vɚt/ · root 4 · `AE N AH G IH V ER T` · fold 3 / 1203 peers · U 1.373 / 18.786 · B 1.017 / 1.829 · T -2.588 / 14.464 | `abborcolan` /æˈbɚ.kə.lən/ · root 4 · `AE B ER K AH L AH N` · fold 0 / 1228 peers · U 1.469 / 57.736 · B 1.107 / 97.068 · T -2.546 / 17.915 | 95.240 | 0.089762 (different held-out models, folds 3 → 0) | Position 1 · `AE N` 241/45888 → `AE B` 76/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 2, onset 1 before `n`, after `b` · retry count changed · aspiration events differ |
| 69212153/7038 | `hiffachaso` /ˈhɪˌfæ.tʃəz.əʊ/ · root 4 · `HH IH F AE CH AH Z OW` · fold 2 / 1236 peers · U 1.376 / 21.036 · B 1.014 / 1.214 · T -3.849 / 0.324 | `dimenusy` /ˈdɪ.mə.nə.si:/ · root 4 · `D IH M AH N AH S IY` · fold 2 / 1236 peers · U 1.635 / 98.948 · B 1.107 / 96.117 · T -2.011 / 74.434 | 94.903 | 0.092664 | Position 1 · `HH IH` 136/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 69212153/7126 | `etnetilreep` /ˈɛt.nɪ.tɪl.ri:p/ · root 4 · `EH T N IH T IH L R IY P` · fold 3 / 607 peers · U 1.495 / 13.180 · B 1.040 / 4.942 · T -3.942 / 0.000 | `eckilinshan` /ˈɛk.sɪ.lən.ʃən/ · root 4 · `EH K S IH L AH N SH AH N` · fold 3 / 607 peers · U 1.700 / 85.502 · B 1.199 / 99.176 · T -2.149 / 38.221 | 94.234 | 0.159003 | Position 1 · `EH T` 3/45888 → `EH K` 234/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `t`, after `k` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/5945 | `wicataton` /ˈwaɪ.kʰə.tʰə.tʰən/ · root 4 · `W AY K AH T AH T AH N` · fold 3 / 889 peers · U 1.732 / 99.325 · B 1.137 / 94.488 · T -3.007 / 1.687 | `cakerbeper` /ˈkʰeɪ.kʰɚˌbi:.pʰɪr/ · root 4 · `K EY K ER B IY P IH R` · fold 2 / 870 peers · U 1.400 / 10.000 · B 1.010 / 0.230 · T -2.949 / 2.989 | -94.258 | -0.127229 (different held-out models, folds 3 → 2) | Position 1 · `W AY` 98/45888 → `K EY` 64/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `w`, after `k` · aspiration events differ |
| 3948943232/6443 | `songanican` /ˈsɑŋ.ə.nɪ.kʰən/ · root 4 · `S AA NG AH N IH K AH N` · fold 1 / 846 peers · U 1.691 / 97.991 · B 1.128 / 91.017 · T -3.343 / 0.827 · rare `NG AH` | `titahorjork` /ˈtʰɪ.tə.hɚ.dʒɚk/ · root 4 · `T IH T AH HH ER JH ER K` · fold 1 / 846 peers · U 1.441 / 18.440 · B 1.021 / 2.128 · T -3.956 / 0.000 | -88.889 | -0.106856 | Position 1 · `S AA` 95/45888 → `T IH` 109/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `t` · retry count changed · boundary events differ · hiatus events differ · aspiration events differ |
| 69212153/1394 | `ohateacan` /ˈɑ.hə.tʰɪ.kən/ · root 4 · `AA HH AH T IH K AH N` · fold 0 / 1228 peers · U 1.440 / 46.010 · B 1.087 / 87.296 · T -3.017 / 3.013 | `avaipernead` /æˈveɪ.pʰɚ.ni:d/ · root 4 · `AE V EY P ER N IY D` · fold 4 / 1188 peers · U 1.305 / 5.387 · B 1.009 / 0.758 · T -3.401 / 0.926 | -86.539 | -0.078046 (different held-out models, folds 0 → 4) | Position 1 · `AA HH` 1/45888 → `AE V` 16/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `æ` · hiatus events differ · aspiration events differ |
| 3921817393/282 | `azzelkintan` /əˈzɜl.kən.tʰən/ · root 4 · `AH Z ER L K AH N T AH N` · fold 1 / 571 peers · U 1.664 / 74.606 · B 1.168 / 92.644 · T -3.277 / 0.350 | `alaindilbat` /əˈleɪn.dɪl.bət/ · root 4 · `AH L EY N D IH L B AH T` · fold 3 / 607 peers · U 1.571 / 35.091 · B 1.048 / 9.061 · T -2.802 / 3.130 | -83.584 | -0.120529 (different held-out models, folds 1 → 3) | Position 1 · `AH Z` 2/45888 → `AH L` 103/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 2, onset 1 before `z`, after `l` · aspiration events differ |
| 69212153/2936 | `worennodin` /wɔˈrɛn.ə.dən/ · root 4 · `W AO R EH N AH D AH N` · fold 3 / 889 peers · U 1.596 / 75.478 · B 1.117 / 86.389 · T -2.753 / 4.387 | `dedekipis` /ˈdi:.di:.kə.pɪs/ · root 4 · `D IY D IY K AH P IH S` · fold 4 / 906 peers · U 1.503 / 39.625 · B 1.028 / 3.863 · T -2.759 / 4.857 | -82.526 | -0.089225 (different held-out models, folds 3 → 4) | Position 1 · `W AO` 131/45888 → `D IY` 153/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `d` · retry count changed · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/3268 | `tabbenumibowls` /ˈtʰæˌbɛ.nə.mə.bəʊlz/ · root 5 · `T AE B EH N AH M AH B OW L Z` · fold 4 / 193 peers · U 1.691 / 24.352 · B 1.054 / 2.591 · T -2.976 / 0.518 | `tanenesenans` /ˈtʰɑ.nəˌni:.ʃə.nənz/ · root 5 · `T AA N AH N IY SH AH N AH N Z` · fold 0 / 210 peers · U 1.998 / 100.000 · B 1.304 / 100.000 · T -2.690 / 2.857 | 97.409 | 0.249253 (different held-out models, folds 4 → 0) | Position 1 · `T AE` 172/45888 → `T AA` 92/45888 | Same winning attempt 2 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɑ` |
| 101601885/2012 | `tomaptactitreeks` /ˌtʰɔm.əpˈtʰækt.ə.tri:ks/ · root 5 · `T AO M AH P T AE K T AH T R IY K S` · fold 4 / 16 peers · U 1.977 / 56.250 · B 1.074 / 0.000 · T -3.312 / 0.000 | `dingintintermans` /ˈdɪŋ.gənˌtʰɪn.tɚ.mənz/ · root 5 · `D IH NG G AH N T IH N T ER M AH N Z` · fold 1 / 14 peers · U 2.138 / 100.000 · B 1.320 / 92.857 · T -1.915 / 64.286 | 92.857 | 0.245942 (different held-out models, folds 4 → 1) | Position 1 · `T AO` 72/45888 → `D IH` 1369/45888 | Different winning attempts (before 15, after 10) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `d` · boundary events differ · aspiration events differ |
| 69212153/5890 | `fappipesabcidots` /fæˌpʰɪ.pʰɪˈsæb.sə.dəts/ · root 6 · `F AE P IH P IH S AE B S AH D AH T S` · fold 3 / 25 peers · U 1.942 / 52.000 · B 1.085 / 4.000 · T -3.136 / 0.000 | `restetatorfasans` /ˈrɛˌsti:.tʰæ.tʰɚ.fə.sənz/ · root 6 · `R EH S T IY T AE T ER F AH S AH N Z` · fold 2 / 14 peers · U 2.108 / 92.857 · B 1.238 / 92.857 · T -2.472 / 0.000 | 88.857 | 0.153025 (different held-out models, folds 3 → 2) | Position 1 · `F AE` 143/45888 → `R EH` 400/45888 | Different winning attempts (before 13, after 19) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `r` · aspiration events differ |
| 69212153/1592 | `mavitorbilick` /ˈmeɪ.və.tərb.ɪ.lɪk/ · root 5 · `M EY V AH T AH R B IH L IH K` · fold 4 / 193 peers · U 1.716 / 33.679 · B 1.068 / 6.218 · T -2.947 / 0.518 | `dileranfashan` /ˈdɪ.lɪ.rən.fə.ʃən/ · root 5 · `D IH L IH R AH N F AH SH AH N` · fold 1 / 200 peers · U 1.934 / 97.000 · B 1.261 / 95.000 · T -2.748 / 2.500 | 88.782 | 0.192596 (different held-out models, folds 4 → 1) | Position 1 · `M EY` 106/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · boundary events differ · aspiration events differ |
| 101601885/4216 | `unfolkinidsubis` /ˌʌnˈfɑk.ən.ədz.u.bɪs/ · root 5 · `AH N F AA K AH N AH D Z UW B IH S` · fold 3 / 46 peers · U 1.797 / 17.391 · B 1.101 / 6.522 · T -3.362 / 0.000 | `unbostormeabinan` /ˌʌnˈbʌ.stɚ.meɪ.bə.nən/ · root 5 · `AH N B AH S T ER M EY B AH N AH N` · fold 2 / 31 peers · U 1.962 / 70.968 · B 1.312 / 93.548 · T -2.669 / 9.677 | 87.027 | 0.211083 (different held-out models, folds 3 → 2) | Position 2 · `N F` 207/45573 → `N B` 39/45573 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `b` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/590 | `saptaplisulenonsy` /ˈsɑp.təpˌlɪ.sʌ.lən.ən.si:/ · root 7 · `S AA P T AH P L IH S AH L AH N AH N S IY` · fold 3 / 4 peers · U 2.635 / 100.000 · B 1.324 / 100.000 · T -2.533 / 25.000 | `kesibesunximenwy` /ˈkɛ.səˌbɛ.səŋk.sɪ.mən.waɪ/ · root 7 · `K EH S AH B EH S AH NG K S IH M AH N W AY` · fold 2 / 1 peers · U 2.004 / 0.000 · B 1.125 / 0.000 · T -2.936 / 0.000 | -100.000 | -0.198429 (different held-out models, folds 3 → 2) | Position 1 · `S AA` 95/45888 → `K EH` 70/45888 | Different winning attempts (before 9, after 3) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · aspiration events differ |
| 3948943232/6542 | `vodvockolinan` /ˈvɔd.vəˌkʰʌ.lən.ən/ · root 5 · `V AO D V AH K AH L AH N AH N` · fold 3 / 200 peers · U 1.875 / 86.500 · B 1.257 / 96.500 · T -3.162 / 0.500 | `limandapacole` /lɪˈmɑnˌdɑ.pʰə.kʰəʊl/ · root 5 · `L IH M AA N D AA P AH K OW L` · fold 4 / 193 peers · U 1.591 / 6.218 · B 1.033 / 0.000 · T -3.065 / 0.518 | -96.500 | -0.224291 (different held-out models, folds 3 → 4) | Position 1 · `V AO` 9/45888 → `L IH` 221/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `l` · retry count changed · aspiration events differ |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `califferovicherla` /ˈkʰɑ.ləˌfɛ.rə.və.tʃɚ.lə/ · root 7 · `K AA L AH F EH R AH V AH CH ER L AH` · fold 2 / 31 peers · U 1.866 / 45.161 · B 1.049 / 0.000 · T -2.733 / 6.452 | -90.323 | -0.227235 | Position 1 · `R IY` 965/45888 → `K AA` 681/45888 | Different winning attempts (before 11, after 16) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 101601885/4991 | `vickenipiman` /ˈvɪk.əˌnɪp.ə.mən/ · root 5 · `V IH K AH N IH P AH M AH N` · fold 1 / 376 peers · U 1.834 / 92.819 · B 1.182 / 81.915 · T -2.459 / 7.979 | `lalividertorm` /ˈlæ.lɪ.və.dɚ.tɚm/ · root 5 · `L AE L IH V AH D ER T ER M` · fold 3 / 329 peers · U 1.582 / 18.237 · B 1.036 / 1.216 · T -3.563 / 0.000 | -80.699 | -0.145497 (different held-out models, folds 1 → 3) | Position 1 · `V IH` 122/45888 → `L AE` 186/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `l` · retry count changed · aspiration events differ |
| 3921817393/6494 | `habichedanal` /həbˈaɪk.ɪ.dən.əl/ · root 5 · `HH AH B AY K IH D AH N AH L` · fold 1 / 376 peers · U 1.741 / 69.947 · B 1.170 / 77.926 · T -2.541 / 4.787 | `sekehasedert` /sɛˈkʰi:.hɑ.si:.dɚt/ · root 5 · `S EH K IY HH AA S IY D ER T` · fold 2 / 347 peers · U 1.582 / 16.138 · B 1.020 / 0.000 · T -3.223 / 0.288 | -77.926 | -0.149904 (different held-out models, folds 1 → 2) | Position 1 · `HH AH` 132/45888 → `S EH` 317/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `s` · retry count changed · aspiration events differ |
