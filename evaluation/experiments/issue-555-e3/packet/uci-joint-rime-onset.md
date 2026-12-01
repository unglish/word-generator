# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `e3-full-legacy-weighted` | `93a9f1bfb4b34dda1b7ad7838ec1a37176871e7f` (dirty) · source `0ae37fb1954f887e2ba7fe44ad663c65886835950577b9f6077ed66c74de3999` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v22.23.4 · linux/x64 · lock `1829034f50d0b2c86323d83dcb19ec162514b2d2e27693892235321d6a903b24` |
| After `e3-full-joint-rime-onset` | `93a9f1bfb4b34dda1b7ad7838ec1a37176871e7f` (dirty) · source `0ae37fb1954f887e2ba7fe44ad663c65886835950577b9f6077ed66c74de3999` | `7c014f144ff043cfc1474cf89a4882a072c3c9b90db13eb7ee93f9efc7e6f991` | `joint-rime-onset` (declared) | v22.23.4 · linux/x64 · lock `1829034f50d0b2c86323d83dcb19ec162514b2d2e27693892235321d6a903b24` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `9642fe1d8b4cbcef1acb02c5d1c585e16a34262867dee69e17bd6227145ad9e0`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49994 | 49978 | 49978 | 49978/50000 | 0 | 0 | 30239 |
| Before root 1 | 10710 | 10704 | 10688 | 10688 | 10688/10710 | 0 | 0 | 5043 |
| Before root 2 | 26554 | 26554 | 26554 | 26554 | 26554/26554 | 0 | 0 | 16871 |
| Before root 3 | 8769 | 8769 | 8769 | 8769 | 8769/8769 | 0 | 0 | 5488 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 2013 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 824 |
| Seed 69212153 | 10000 | 10000 | 9993 | 9994 | 9994/10000 | 0 | 0 | 6102 |
| Seed 101601885 | 10000 | 9999 | 9996 | 9997 | 9997/10000 | 0 | 0 | 6050 |
| Seed 3921817393 | 10000 | 9998 | 9995 | 9995 | 9995/10000 | 0 | 0 | 6069 |
| Seed 3948943232 | 10000 | 9997 | 9996 | 9994 | 9994/10000 | 0 | 0 | 6028 |
| Seed 2089697863 | 10000 | 10000 | 9998 | 9998 | 9998/10000 | 0 | 0 | 5990 |

Showing 20 of 49994 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ | `mantand` /ˈmæn.tənd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `m` · retry count changed · aspiration events differ |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ | `iteems` /əˈtʰi:mz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 5) · `generateSyllables` (after), syllable 2, onset 1 before `k`, after `t` · retry count changed · aspiration events differ |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ | `kitife` /ˈkʰaɪ.tʰɪv/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `v`, after `k` · retry count changed · aspiration events differ |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ | `bunaying` /ˈbʌ.neɪ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 6, after 4) · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `b` · retry count changed |
| 69212153/4 | `sigedas` /ˈsaɪdʒˌdɑz/ | `hanlim` /ˈhɑnˌlɪm/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `h` |
| 69212153/5 | `bivogral` /ˈbɪ.və.grəl/ | `whishospid` /ˈwɪ.ʃɔ.spəd/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `w` |
| 69212153/6 | `tocur` /ˈtʰɑ.kɚ/ | `tieney` /ˈtʰaɪˌneɪ/ | spelling, IPA, projected phones | Same winning attempt 4 · `generateSyllables` (after), syllable 1, nucleus 1 before `ɑ`, after `aɪ` · aspiration events differ |
| 69212153/7 | `ergast` /ˈɛr.gəst/ | `ithrast` /ˈɪ.θrəst/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 69212153/8 | `hoce` /hʌs/ | `mise` /maɪz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `m` · retry count changed |
| 69212153/9 | `fosh` /fɔʃ/ | `pire` /pʰaɪr/ | spelling, IPA, projected phones | Same winning attempt 1 · `generateSyllables` (after), syllable 1, onset 1 before `f`, after `p` · aspiration events differ |
| 69212153/10 | `spaw` /spɔ/ | `cra` /kʰreɪ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 3) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/11 | `rissed` /rɪst/ | `deshed` /dɛʃt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `d` · retry count changed |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `fyergeys` /ˈfjɚʒ.i:z/ | spelling, IPA, projected phones | Same winning attempt 2 · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `f` |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnustraming` /ˌʌnˈnʌ.strəm.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `w`, after `n` · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `cedes` /si:dz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `caspoin` /ˈkʰɑ.spɔɪn/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `finselange` /ˈfɪn.sɪ.ləndʒ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 3) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `streeftans` /ˈstri:f.tənz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 3) · `generateSyllables` (after), syllable 1, onset 2 before `k`, after `t` · retry count changed · aspiration events differ |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `coumlist` /ˈkʰaʊmˌlɪst/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `insortses` /ˌɪnˈsɔrts.ɪz/ | spelling, IPA, projected phones | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `s` · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281329. Repeats count at every position within a word.

1086 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4028 | 6688 | +2660 | 143.561 | 237.729 |
| `S T` | 2740 | 5169 | +2429 | 97.656 | 183.735 |
| `SH AH` | 388 | 2520 | +2132 | 13.829 | 89.575 |
| `AO R` | 285 | 1549 | +1264 | 10.158 | 55.060 |
| `D IH` | 1511 | 2545 | +1034 | 53.853 | 90.463 |
| `AH K` | 2599 | 994 | -1605 | 92.630 | 35.332 |
| `AH R` | 1297 | 262 | -1035 | 46.226 | 9.313 |
| `IH L` | 1993 | 1229 | -764 | 71.032 | 43.686 |
| `K IY` | 1127 | 380 | -747 | 40.167 | 13.507 |
| `R AH` | 2864 | 2155 | -709 | 102.075 | 76.601 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 1 | 49.305 | 40.309 | 8107/49999 | 3.804 | 12.377 | -8.173 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 56.034 | 55.956 | 581/10710 | -1.455 | 1.559 | -1.578 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 50.622 | 40.844 | 3876/26554 | 6.816 | 14.345 | -8.677 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 42.760 | 29.795 | 2062/8769 | 3.153 | 12.791 | -12.670 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 32.009 | 17.799 | 1112/2969 | -1.091 | 7.867 | -12.732 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 1 | 26.804 | 11.500 | 476/997 | -3.599 | 5.083 | -12.558 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 15.248 | 21104/49999 (42.21%) | 2035/50000 (4.07%) | 3348/50000 (6.70%) | 1957/50000 (3.91%) | 1.08% to 1.42% (mean 1.18%) per seed | 1.27% to 1.63% (mean 1.42%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 15.215 | 4255/10000 (42.55%) | 387/10000 (3.87%) | 682/10000 (6.82%) | 390/10000 (3.90%) | 142/10000 (1.42%) | 163/10000 (1.63%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 14.881 | 4263/10000 (42.63%) | 437/10000 (4.37%) | 665/10000 (6.65%) | 374/10000 (3.74%) | 108/10000 (1.08%) | 127/10000 (1.27%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 15.458 | 4188/10000 (41.88%) | 395/10000 (3.95%) | 682/10000 (6.82%) | 403/10000 (4.03%) | 111/10000 (1.11%) | 152/10000 (1.52%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 15.533 | 4188/10000 (41.88%) | 407/10000 (4.07%) | 669/10000 (6.69%) | 415/10000 (4.15%) | 112/10000 (1.12%) | 129/10000 (1.29%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 15.258 | 4210/9999 (42.10%) | 409/10000 (4.09%) | 650/10000 (6.50%) | 375/10000 (3.75%) | 117/10000 (1.17%) | 139/10000 (1.39%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 14.881 to 15.533 (mean 15.269) | 9.166 to 9.744 (mean 9.517) | 9.489 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 41.88% to 42.63% (mean 42.21%) | -17.48 to -16.76 (mean -17.16) | -17.16 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 3.87% to 4.37% (mean 4.07%) | -3.02 to -2.67 (mean -2.91) | -2.91 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 6.50% to 6.82% (mean 6.70%) | +1.21 to +1.75 (mean +1.49) | +1.49 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 3.74% to 4.15% (mean 3.91%) | +0.03 to +0.73 (mean +0.48) | +0.48 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 1.08% to 1.42% (mean 1.18%) | +0.08 to +0.63 (mean +0.29) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 1.27% to 1.63% (mean 1.42%) | +0.24 to +0.67 (mean +0.43) | — |

245 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 71 |
| before | `IY NG` | 1 | 179 | 2 |
| before | `L L` | 3 | 114 | 97 |
| before | `OW NG` | 0 | 111 | 0 |
| before | `F K` | 4 | 100 | 6 |
| before | `Y EY` | 4 | 98 | 6 |
| before | `V UW` | 2 | 86 | 14 |
| before | `AW K` | 0 | 77 | 2 |
| before | `Y AY` | 1 | 75 | 9 |
| before | `AY NG` | 0 | 73 | 1 |
| after | `NG AH` | 4 | 71 | 274 |
| after | `AH IH` | 1 | 72 | 199 |
| after | `ZH M` | 1 | 2 | 154 |
| after | `L L` | 3 | 114 | 97 |
| after | `NG IY` | 3 | 53 | 77 |
| after | `NG EY` | 1 | 7 | 72 |
| after | `UH N` | 4 | 248 | 71 |
| after | `ZH IY` | 4 | 17 | 65 |
| after | `ZH EY` | 0 | 4 | 64 |
| after | `AH ER` | 0 | 32 | 61 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 1.899 | 9999 | 6.250 | 9999 |
| 101601885 | 1.580 | 10000 | 6.149 | 10000 |
| 3921817393 | 2.320 | 10000 | 6.263 | 10000 |
| 3948943232 | 1.086 | 9999 | 5.297 | 9999 |
| 2089697863 | 1.631 | 9999 | 6.660 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 2.316 to 4.576 (5 seeds) | 11.633 to 12.900 (5 seeds) | -8.861 to -7.662 (5 seeds) |
| 1 | -2.499 to 0.375 (5 seeds) | 0.325 to 2.012 (5 seeds) | -2.232 to -1.226 (5 seeds) |
| 2 | 4.998 to 8.557 (5 seeds) | 13.644 to 15.062 (5 seeds) | -9.173 to -8.151 (5 seeds) |
| 3 | 0.180 to 5.170 (5 seeds) | 11.756 to 14.537 (5 seeds) | -13.938 to -12.030 (5 seeds) |
| 4 | -4.506 to 2.112 (5 seeds) | 5.399 to 12.668 (5 seeds) | -18.182 to -8.275 (5 seeds) |
| 5+ | -8.117 to 6.190 (5 seeds) | 3.230 to 6.798 (5 seeds) | -17.964 to -9.409 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 0 | 49.647 | 40.455 | 1635/10000 | 3.865 | 12.305 | -7.842 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 57.921 | 56.895 | 110/2120 | 0.375 | 1.810 | -1.226 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 51.220 | 40.832 | 798/5337 | 7.632 | 13.644 | -8.151 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 41.017 | 29.239 | 416/1729 | 0.180 | 11.756 | -12.030 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 35.956 | 21.038 | 205/616 | 2.112 | 10.664 | -15.747 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 0 | 22.899 | 9.197 | 106/198 | -8.117 | 4.419 | -9.409 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 0 | 48.752 | 39.790 | 1619/10000 | 4.265 | 12.460 | -8.390 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 54.023 | 55.203 | 114/2195 | -2.499 | 2.012 | -2.232 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 50.626 | 40.313 | 777/5298 | 7.410 | 14.136 | -9.173 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 42.075 | 29.396 | 420/1724 | 5.170 | 12.645 | -12.471 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 28.195 | 16.840 | 219/578 | -2.130 | 6.221 | -10.554 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 0 | 26.978 | 13.978 | 89/205 | -3.931 | 6.798 | -13.659 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 49.708 | 40.210 | 1661/10000 | 4.576 | 12.490 | -8.110 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 56.020 | 55.882 | 133/2145 | -1.430 | 1.752 | -1.305 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 51.205 | 40.870 | 742/5241 | 8.557 | 14.493 | -8.949 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 42.962 | 30.820 | 427/1792 | 2.554 | 14.537 | -12.779 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 30.374 | 14.286 | 259/613 | -4.506 | 5.399 | -10.604 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 27.540 | 11.230 | 100/209 | -3.710 | 3.230 | -9.569 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 0 | 49.490 | 40.381 | 1602/10000 | 2.316 | 11.633 | -7.662 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 57.035 | 56.627 | 104/2096 | -1.531 | 0.325 | -1.384 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 50.312 | 40.982 | 763/5359 | 4.998 | 14.243 | -8.378 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 43.657 | 29.951 | 410/1759 | 3.346 | 12.456 | -12.109 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 34.705 | 17.553 | 223/568 | 0.379 | 5.673 | -8.275 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 0 | 24.496 | 12.929 | 102/218 | -5.028 | 6.224 | -13.119 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 48.669 | 40.769 | 1590/9999 | 3.325 | 12.900 | -8.861 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 55.108 | 55.245 | 120/2154 | -1.911 | 1.041 | -1.718 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 49.890 | 41.283 | 796/5319 | 5.530 | 15.062 | -8.742 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 43.387 | 29.500 | 389/1765 | 3.848 | 12.497 | -13.938 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 32.500 | 20.928 | 206/594 | 0.664 | 12.668 | -18.182 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 34.762 | 11.230 | 79/167 | 6.190 | 6.090 | -17.964 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ · root 2 · `S AO N T OW R M` · fold 3 / 1430 peers · U 1.387 / 53.706 · B 1.020 / 14.545 · T -3.810 / 0.559 | `mantand` /ˈmæn.tənd/ · root 2 · `M AE N T AH N D` · fold 2 / 1367 peers · U 1.532 / 98.171 · B 1.091 / 98.610 · T -1.974 / 84.199 | 84.065 |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ · root 2 · `IH K OW TH S` · fold 2 / 1396 peers · U 1.166 / 6.805 · B 1.007 / 7.020 · T -3.599 / 1.719 | `iteems` /əˈtʰi:mz/ · root 2 · `AH T IY M Z` · fold 2 / 1396 peers · U 1.166 / 6.877 · B 1.006 / 4.011 · T -2.461 / 39.183 | -3.009 |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ · root 2 · `V AE CH OW L` · fold 1 / 1389 peers · U 1.168 / 6.911 · B 1.005 / 4.104 · T -4.276 / 0.360 | `kitife` /ˈkʰaɪ.tʰɪv/ · root 2 · `K AY T IH V` · fold 4 / 1376 peers · U 1.268 / 61.628 · B 1.013 / 26.599 · T -2.617 / 28.779 | 22.495 |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ · root 2 · `HH AH L EY IH NG` · fold 0 / 1543 peers · U 1.301 / 41.478 · B 1.046 / 75.049 · T -2.187 / 63.772 | `bunaying` /ˈbʌ.neɪ.ɪŋ/ · root 2 · `B AH N EY IH NG` · fold 0 / 1543 peers · U 1.344 / 66.623 · B 1.057 / 90.408 · T -2.858 / 12.443 | 15.360 |
| 101601885/0 | `insmilled` /ˌɪnˈsmɪld/ · root 1 · `IH N S M IH L D` · fold 3 / 1430 peers · U 1.419 / 69.441 · B 1.051 / 63.077 · T -2.250 / 51.189 | `insquocked` /ˌɪnˈskwɑkt/ · root 1 · `IH N S K W AA K T` · fold 0 / 1228 peers · U 1.416 / 35.423 · B 1.061 / 56.596 · T -2.312 / 38.844 | -6.481 |
| 101601885/1 | `cebues` /ˈsɜ.buz/ · root 2 · `S ER B UW Z` · fold 0 / 1430 peers · U 1.216 / 26.713 · B 1.007 / 8.392 · T -3.437 / 3.776 | `gotors` /ˈgəʊ.tɚz/ · root 2 · `G OW T ER Z` · fold 3 / 1392 peers · U 1.226 / 35.560 · B 1.028 / 69.325 · T -2.286 / 59.986 | 60.933 |
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `ibbanorvetaik` /ˈɪˌbæ.nɚ.və.teɪk/ · root 5 · `IH B AE N ER V AH T EY K` · fold 4 / 556 peers · U 1.484 / 13.129 · B 1.029 / 1.259 · T -3.455 / 0.000 | 0.567 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `cowscranted` /ˈkʰəʊ.skrənt.ɪd/ · root 2 · `K OW S K R AH N T IH D` · fold 1 / 571 peers · U 1.717 / 89.492 · B 1.149 / 81.611 · T -2.036 / 60.245 | 62.601 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | -17.912 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebocatest` /ˌpʰri:ˈbɑ.keɪt.ɪst/ · root 2 · `P R IY B AA K EY T IH S T` · fold 3 / 329 peers · U 1.662 / 39.514 · B 1.125 / 45.897 · T -2.290 / 19.757 | 36.387 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `fyood` /fjud/ · root 1 · `F Y UW D` · fold 3 / 1005 peers · U 1.117 / 6.517 · B 1.008 / 35.174 · T -2.220 / 79.751 · dictionary pronunciation | -56.565 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `rownlist` /ˈraʊnˌlɪst/ · root 2 · `R AW N L IH S T` · fold 1 / 1429 peers · U 1.438 / 75.997 · B 1.039 / 46.256 · T -2.477 / 27.152 | 45.767 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `bashelive` /ˌbæˈʃi:l.ɪv/ · root 2 · `B AE SH IY L IH V` · fold 2 / 1367 peers · U 1.322 / 24.653 · B 1.025 / 22.897 · T -2.783 / 11.046 | -19.551 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | 8.585 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snurcocad` /ˈsnɚ.kʰə.kʰəd/ · root 3 · `S N ER K AH K AH D` · fold 1 / 1121 peers · U 1.557 / 88.849 · B 1.026 / 9.902 · T -3.606 / 0.178 | -74.526 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `patitichurfis` /pʰə.tʰə.təˈtʃɚ.fɪz/ · root 5 · `P AH T AH T AH CH ER F IH Z` · fold 2 / 347 peers · U 1.727 / 65.706 · B 1.059 / 6.916 · T -2.981 / 0.576 | 6.916 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `muved` /muvd/ · root 1 · `M UW V D` · fold 3 / 1005 peers · U 1.143 / 14.577 · B 1.002 / 0.945 · T -2.142 / 86.219 · dictionary pronunciation | -78.413 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `hiquipnonting` /hɪˈkʰwɪp.nənt.ɪŋ/ · root 3 · `HH IH K W IH P N AH N T IH NG` · fold 3 / 200 peers · U 1.801 / 62.500 · B 1.209 / 75.000 · T -2.314 / 14.500 | 31.000 |
| 2089697863/2 | `tensborsing` /ˈtʰɛns.bɚs.ɪŋ/ · root 2 · `T EH N S B ER S IH NG` · fold 4 / 906 peers · U 1.506 / 41.060 · B 1.087 / 66.115 · T -2.744 / 5.408 | `pidstoning` /ˈpʰɪd.stəʊn.ɪŋ/ · root 2 · `P IH D S T OW N IH NG` · fold 2 / 870 peers · U 1.559 / 66.092 · B 1.079 / 53.448 · T -2.520 / 13.333 | -12.667 |
| 2089697863/3 | `humesher` /ˈhuˌmɛʃ.ɚ/ · root 2 · `HH UW M EH SH ER` · fold 2 / 1504 peers · U 1.182 / 2.726 · B 1.005 / 1.130 · T -3.080 / 5.785 | `rasheller` /ˈreɪˌʃɛl.ɚ/ · root 2 · `R EY SH EH L ER` · fold 0 / 1543 peers · U 1.228 / 10.434 · B 1.010 / 6.870 · T -3.169 / 5.703 | 5.739 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/4139 | `moove` /mʊv/ · root 1 · `M UH V` · fold 1 / 401 peers · U 1.082 / 13.466 · B 1.000 / 0.499 · T -4.324 / 0.998 · rare `UH V` | `diss` /dɪs/ · root 1 · `D IH S` · fold 4 / 394 peers · U 1.252 / 99.365 · B 1.052 / 99.873 · T -1.891 / 99.365 · dictionary pronunciation | 99.374 | 0.052033 (different held-out models, folds 1 → 4) | Position 1 · `M UH` 6/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` |
| 3921817393/7597 | `shouge` /ʃaʊdʒ/ · root 1 · `SH AW JH` · fold 2 / 414 peers · U 1.033 / 1.208 · B 1.000 / 0.966 · T -3.876 / 4.831 · rare `AW JH` | `faur` /fɔr/ · root 1 · `F AO R` · fold 4 / 394 peers · U 1.151 / 61.041 · B 1.023 / 98.096 · T -2.163 / 95.558 · dictionary pronunciation | 97.130 | 0.022847 (different held-out models, folds 2 → 4) | Position 1 · `SH AW` 8/45888 → `F AO` 256/45888 | Same winning attempt 1 · `generateSyllables` (after), syllable 1, onset 1 before `ʃ`, after `f` |
| 69212153/5579 | `goon` /gʊn/ · root 1 · `G UH N` · fold 0 / 447 peers · U 1.125 / 36.242 · B 1.000 / 2.013 · T -4.365 / 1.342 · rare `UH N` · dictionary spelling | `rete` /ri:t/ · root 1 · `R IY T` · fold 4 / 394 peers · U 1.176 / 77.157 · B 1.025 / 98.477 · T -2.133 / 96.193 | 96.464 | 0.024551 (different held-out models, folds 0 → 4) | Position 1 · `G UH` 14/45888 → `R IY` 965/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `g`, after `r` · retry count changed |
| 3921817393/3699 | `art` /ɚt/ · root 1 · `ER T` · fold 3 / 65 peers · U 1.031 / 27.692 · B 1.000 / 0.769 · T -4.977 / 1.538 · dictionary spelling | `ick` /ɪk/ · root 1 · `IH K` · fold 2 / 55 peers · U 1.089 / 76.364 · B 1.006 / 96.364 · T -2.133 / 100.000 | 95.594 | 0.005601 (different held-out models, folds 3 → 2) | Position 1 · `ER T` 0/45888 → `IH K` 244/45888 | Same winning attempt 3 · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` |
| 101601885/4249 | `twelled` /tʰwɜld/ · root 1 · `T W ER L D` · fold 0 / 1430 peers · U 1.151 / 4.650 · B 1.004 / 1.643 · T -2.268 / 60.594 · dictionary pronunciation | `pranned` /pʰrænd/ · root 1 · `P R AE N D` · fold 1 / 1389 peers · U 1.275 / 65.659 · B 1.050 / 96.688 · T -1.918 / 92.585 | 95.045 | 0.046526 (different held-out models, folds 0 → 1) | Position 1 · `T W` 61/45888 → `P R` 1002/45888 | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `t`, after `p` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/7955 | `en` /ɛn/ · root 1 · `EH N` · fold 1 / 73 peers · U 1.091 / 79.452 · B 1.007 / 98.630 · T -2.846 / 89.041 · dictionary pronunciation · dictionary spelling | `eep` /i:p/ · root 1 · `IY P` · fold 0 / 54 peers · U 1.023 / 7.407 · B 1.000 / 0.000 · T -5.115 / 1.852 | -98.630 | -0.006633 (different held-out models, folds 1 → 0) | Position 1 · `EH N` 316/45888 → `IY P` 0/45888 | Different winning attempts (before 5, after 3) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɛ`, after `i:` · retry count changed |
| 101601885/6379 | `ooksed` /ukst/ · root 1 · `UW K S T` · fold 2 / 976 peers · U 1.201 / 56.865 · B 1.036 / 98.361 · T -3.759 / 2.254 | `eenthed` /i:nθt/ · root 1 · `IY N TH T` · fold 0 / 930 peers · U 1.161 / 26.022 · B 1.001 / 0.538 · T -4.464 / 0.323 | -97.823 | -0.035804 (different held-out models, folds 2 → 0) | Position 1 · `UW K` 0/45888 → `IY N` 1/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `i:` · retry count changed |
| 3948943232/6851 | `sossed` /sʌst/ · root 1 · `S AH S T` · fold 2 / 976 peers · U 1.357 / 100.000 · B 1.044 / 99.590 · T -2.021 / 93.648 | `bonged` /bɔŋd/ · root 1 · `B AO NG D` · fold 0 / 930 peers · U 1.151 / 20.860 · B 1.003 / 5.269 · T -3.312 / 6.237 | -94.321 | -0.040644 (different held-out models, folds 2 → 0) | Position 1 · `S AH` 528/45888 → `B AO` 78/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `b` |
| 2089697863/348 | `bossed` /bʌst/ · root 1 · `B AH S T` · fold 0 / 930 peers · U 1.306 / 97.581 · B 1.036 / 97.903 · T -2.256 / 76.183 · dictionary pronunciation · dictionary spelling | `nonged` /nɔŋd/ · root 1 · `N AO NG D` · fold 2 / 976 peers · U 1.114 / 7.992 · B 1.002 / 4.098 · T -3.407 / 6.250 | -93.805 | -0.033540 (different held-out models, folds 0 → 2) | Position 1 · `B AH` 240/45888 → `N AO` 44/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `b`, after `n` |
| 101601885/3139 | `gised` /dʒaɪst/ · root 1 · `JH AY S T` · fold 4 / 920 peers · U 1.214 / 62.283 · B 1.027 / 93.913 · T -3.388 / 5.217 | `lersed` /lɚzd/ · root 1 · `L ER Z D` · fold 3 / 1005 peers · U 1.131 / 9.652 · B 1.001 / 0.299 · T -3.847 / 1.891 | -93.615 | -0.025731 (different held-out models, folds 4 → 3) | Position 1 · `JH AY` 20/45888 → `L ER` 14/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `dʒ`, after `l` |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/2668 | `irlgeask` /ˈɪrl.gi:sk/ · root 2 · `IH R L G IY S K` · fold 0 / 1435 peers · U 1.359 / 41.115 · B 1.005 / 0.209 · T -4.064 / 0.139 | `instost` /ˈɪn.stəst/ · root 2 · `IH N S T AH S T` · fold 2 / 1367 peers · U 1.578 / 99.561 · B 1.116 / 100.000 · T -1.907 / 91.075 | 99.791 | 0.110962 (different held-out models, folds 0 → 2) | Position 1 · `IH R` 102/45888 → `IH N` 1425/45888 | Different winning attempts (before 6, after 2) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 3948943232/1313 | `artyauve` /ˈɚtˌjɑv/ · root 2 · `ER T Y AA V` · fold 4 / 1376 peers · U 1.061 / 0.000 · B 1.000 / 0.000 · T -5.368 / 0.000 | `inshal` /ˈɪn.ʃəl/ · root 2 · `IH N SH AH L` · fold 3 / 1392 peers · U 1.318 / 85.489 · B 1.064 / 99.784 · T -2.141 / 75.790 | 99.784 | 0.063463 (different held-out models, folds 4 → 3) | Position 1 · `ER T` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 3948943232/1604 | `vurbmuge` /ˈvɚbˌmudʒ/ · root 2 · `V ER B M UW JH` · fold 0 / 1543 peers · U 1.122 / 0.194 · B 1.003 / 0.194 · T -4.303 / 0.065 | `thisting` /ˈθɪˌstɪŋ/ · root 2 · `TH IH S T IH NG` · fold 0 / 1543 peers · U 1.383 / 81.983 · B 1.096 / 99.935 · T -2.044 / 79.974 | 99.741 | 0.092425 | Position 1 · `V ER` 63/45888 → `TH IH` 36/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `v`, after `θ` · retry count changed |
| 3948943232/1942 | `uleher` /ˈul.hɚ/ · root 2 · `UW L HH ER` · fold 4 / 920 peers · U 1.119 / 9.674 · B 1.000 / 0.000 · T -5.949 / 0.000 | `inscy` /ˈɪn.si:/ · root 2 · `IH N S IY` · fold 3 / 1005 peers · U 1.247 / 82.985 · B 1.041 / 99.403 · T -1.832 / 98.806 | 99.403 | 0.040733 (different held-out models, folds 4 → 3) | Position 1 · `UW L` 0/45888 → `IH N` 1425/45888 | Same winning attempt 3 · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` |
| 3948943232/1285 | `apetho` /ˈeɪpˌθəʊ/ · root 2 · `EY P TH OW` · fold 0 / 930 peers · U 1.043 / 0.215 · B 1.000 / 0.000 · T -4.900 / 0.108 | `incur` /ˌɪnˈkʰɚ/ · root 2 · `IH N K ER` · fold 4 / 920 peers · U 1.248 / 86.033 · B 1.040 / 99.402 · T -2.032 / 91.576 · dictionary pronunciation · dictionary spelling | 99.402 | 0.039796 (different held-out models, folds 0 → 4) | Position 1 · `EY P` 9/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 8) · `generateSyllables` (after), syllable 1, nucleus 1 before `eɪ`, after `ɪ` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/7312 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `isia` /ˈɪʒ.ə/ · root 2 · `IH ZH AH` · fold 4 / 394 peers · U 1.101 / 21.827 · B 1.000 / 0.127 · T -4.020 / 5.076 | -99.649 | -0.035059 (different held-out models, folds 0 → 4) | Position 1 · `IH N` 1425/45888 → `IH ZH` 0/45888 | Different winning attempts (before 9, after 6) · `generateSyllables` (after), syllable 1, coda 1 before `n`, after `ʒ` |
| 3948943232/4021 | `inner` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation · dictionary spelling | `ephy` /ˈɜˌfi:/ · root 2 · `ER F IY` · fold 4 / 394 peers · U 1.027 / 0.508 · B 1.000 / 0.508 · T -4.684 / 1.269 | -98.350 | -0.032696 | Position 1 · `IH N` 1425/45888 → `ER F` 0/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` |
| 3948943232/7125 | `innur` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation | `ogay` /ˌɔˈgeɪ/ · root 2 · `AO G EY` · fold 4 / 394 peers · U 1.029 / 0.508 · B 1.000 / 0.508 · T -4.976 / 0.761 | -98.350 | -0.032642 | Position 1 · `IH N` 1425/45888 → `AO G` 7/45888 | Different winning attempts (before 2, after 1) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `ɔ` |
| 69212153/4566 | `inneas` /ˈɪnˌɛs/ · root 2 · `IH N EH S` · fold 4 / 920 peers · U 1.206 / 55.217 · B 1.035 / 98.261 · T -2.565 / 42.935 | `evise` /ɛˈvaɪz/ · root 2 · `EH V AY Z` · fold 2 / 976 peers · U 1.068 / 0.512 · B 1.001 / 0.000 · T -3.446 / 5.533 | -98.261 | -0.034390 (different held-out models, folds 4 → 2) | Position 1 · `IH N` 1425/45888 → `EH V` 24/45888 | Different winning attempts (before 2, after 5) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `ɛ` · retry count changed |
| 2089697863/6047 | `intap` /ˈɪnt.əp/ · root 2 · `IH N T AH P` · fold 2 / 1396 peers · U 1.334 / 89.040 · B 1.060 / 99.284 · T -2.322 / 54.298 | `ebzich` /ˈɛb.zɪtʃ/ · root 2 · `EH B Z IH CH` · fold 3 / 1392 peers · U 1.124 / 1.509 · B 1.004 / 1.365 · T -4.422 / 0.287 | -97.919 | -0.056102 (different held-out models, folds 2 → 3) | Position 1 · `IH N` 1425/45888 → `EH B` 5/45888 | Different winning attempts (before 4, after 1) · `generateSyllables` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` · retry count changed |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/4404 | `watemoaft` /ˈweɪ.tʰɛˌməʊft/ · root 3 · `W EY T EH M OW F T` · fold 2 / 1236 peers · U 1.292 / 3.641 · B 1.011 / 0.405 · T -3.788 / 0.405 | `kennulant` /ˈkʰɛ.nə.lənt/ · root 3 · `K EH N AH L AH N T` · fold 1 / 1121 peers · U 1.729 / 99.911 · B 1.122 / 99.108 · T -2.464 / 23.818 | 98.703 | 0.111221 (different held-out models, folds 2 → 1) | Position 1 · `W EY` 102/45888 → `K EH` 70/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `w`, after `k` · aspiration events differ |
| 3921817393/4477 | `meyimed` /ˈmɛ.jɪˌmɛd/ · root 3 · `M EH Y IH M EH D` · fold 3 / 1430 peers · U 1.283 / 13.007 · B 1.009 / 1.678 · T -3.832 / 0.559 · rare `EH Y` | `dililan` /ˈdɪ.lə.lən/ · root 3 · `D IH L AH L AH N` · fold 2 / 1367 peers · U 1.608 / 99.707 · B 1.131 / 100.000 · T -2.571 / 21.873 | 98.322 | 0.121534 (different held-out models, folds 3 → 2) | Position 1 · `M EH` 247/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` |
| 3921817393/2867 | `jebopone` /ˈdʒɛb.ɑp.əʊn/ · root 3 · `JH EH B AA P OW N` · fold 3 / 1430 peers · U 1.221 / 3.007 · B 1.008 / 0.909 · T -4.060 / 0.280 | `dickotes` /ˈdɪˌkʰʌ.tʰəs/ · root 3 · `D IH K AH T AH S` · fold 2 / 1367 peers · U 1.604 / 99.634 · B 1.092 / 98.683 · T -2.133 / 64.667 | 97.774 | 0.084197 (different held-out models, folds 3 → 2) | Position 1 · `JH EH` 123/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `dʒ`, after `d` · retry count changed · aspiration events differ |
| 2089697863/7346 | `hathisharls` /ˌhætˈθɪʃ.ɚlz/ · root 3 · `HH AE T TH IH SH ER L Z` · fold 0 / 880 peers · U 1.441 / 16.477 · B 1.023 / 1.818 · T -4.306 / 0.000 | `disensons` /ˈdɪ.sən.sənz/ · root 3 · `D IH S AH N S AH N Z` · fold 1 / 846 peers · U 1.796 / 99.882 · B 1.177 / 99.527 · T -1.753 / 93.735 | 97.709 | 0.154595 (different held-out models, folds 0 → 1) | Position 1 · `HH AE` 222/45888 → `D IH` 1369/45888 | Different winning attempts (before 2, after 0) · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 101601885/1146 | `zocaloar` /zəkˈɑ.ləʊr/ · root 3 · `Z AH K AA L OW R` · fold 4 / 1471 peers · U 1.262 / 7.206 · B 1.010 / 1.632 · T -4.913 / 0.000 | `dilutan` /ˈdɪ.lu.tən/ · root 3 · `D IH L UW T AH N` · fold 0 / 1435 peers · U 1.504 / 93.171 · B 1.095 / 99.233 · T -2.180 / 60.697 | 97.602 | 0.084689 (different held-out models, folds 4 → 0) | Position 1 · `Z AH` 0/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `z`, after `d` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7671 | `nugeanon` /ˈnudʒ.ənˌʌn/ · root 3 · `N UW JH AH N AH N` · fold 1 / 1429 peers · U 1.430 / 72.778 · B 1.089 / 98.111 · T -2.897 / 7.908 | `wishemern` /ˈwɪ.ʃi:.mɚn/ · root 3 · `W IH SH IY M ER N` · fold 2 / 1367 peers · U 1.307 / 19.312 · B 1.009 / 1.683 · T -3.949 / 0.146 | -96.428 | -0.079516 (different held-out models, folds 1 → 2) | Position 1 · `N UW` 119/45888 → `W IH` 233/45888 | Different winning attempts (before 0, after 6) · `generateSyllables` (after), syllable 1, onset 1 before `n`, after `w` · retry count changed |
| 2089697863/7452 | `aftilan` /ˈæft.ə.lən/ · root 3 · `AE F T AH L AH N` · fold 2 / 1367 peers · U 1.463 / 85.296 · B 1.094 / 98.830 · T -2.459 / 29.993 | `apliekerfe` /ˈæˌpʰli:.kɚv/ · root 3 · `AE P L IY K ER V` · fold 1 / 1429 peers · U 1.225 / 3.149 · B 1.011 / 2.729 · T -3.402 / 1.819 | -96.100 | -0.082959 (different held-out models, folds 2 → 1) | Position 1 · `AE F` 47/45888 → `AE P` 52/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, coda 1 before `f`, after absent · retry count changed · aspiration events differ |
| 69212153/1464 | `maliling` /ˈmeɪ.lə.lɪŋ/ · root 3 · `M EY L AH L IH NG` · fold 1 / 1429 peers · U 1.449 / 80.476 · B 1.094 / 99.090 · T -2.555 / 22.323 | `durbijad` /dɚˈbɪ.dʒəd/ · root 3 · `D ER B IH JH AH D` · fold 0 / 1435 peers · U 1.361 / 41.882 · B 1.013 / 4.599 · T -3.239 / 2.509 | -94.491 | -0.081350 (different held-out models, folds 1 → 0) | Position 1 · `M EY` 106/45888 → `D ER` 47/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` |
| 2089697863/7236 | `innozans` /ˌɪˈnʌ.zənz/ · root 3 · `IH N AH Z AH N Z` · fold 0 / 1435 peers · U 1.450 / 79.652 · B 1.077 / 92.892 · T -2.183 / 60.488 | `issigears` /ɪˈsɪˌgi:rz/ · root 3 · `IH S IH G IY R Z` · fold 0 / 1435 peers · U 1.253 / 7.108 · B 1.005 / 0.139 · T -3.062 / 4.808 | -92.753 | -0.071956 | Position 1 · `IH N` 1425/45888 → `IH S` 26/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 2, onset 1 before `n`, after `s` |
| 3921817393/5416 | `crilitant` /kʰrəlˈaɪ.tənt/ · root 3 · `K R AH L AY T AH N T` · fold 3 / 889 peers · U 1.661 / 92.238 · B 1.127 / 90.439 · T -2.049 / 61.980 | `flaradart` /fləˈrɑˌdɑrt/ · root 3 · `F L AH R AA D AA R T` · fold 4 / 906 peers · U 1.386 / 6.071 · B 1.021 / 1.104 · T -3.575 / 0.221 | -89.335 | -0.106636 (different held-out models, folds 3 → 4) | Position 1 · `K R` 444/45888 → `F L` 354/45888 | Different winning attempts (before 2, after 4) · `generateSyllables` (after), syllable 1, onset 1 before `k`, after `f` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/4230 | `dolivibloars` /ˈdɔl.əˌvɪ.bləʊrz/ · root 4 · `D AO L AH V IH B L OW R Z` · fold 4 / 374 peers · U 1.523 / 8.556 · B 1.022 / 0.535 · T -4.059 / 0.000 | `purdenenshans` /ˈpʰɚ.də.nən.ʃənz/ · root 4 · `P ER D AH N AH N SH AH N Z` · fold 2 / 347 peers · U 1.857 / 97.406 · B 1.251 / 99.712 · T -2.263 / 19.308 | 99.177 | 0.229464 (different held-out models, folds 4 → 2) | Position 1 · `D AO` 59/45888 → `P ER` 305/45888 | Different winning attempts (before 0, after 2) · `generateSyllables` (after), syllable 1, onset 1 before `d`, after `p` · retry count changed · aspiration events differ |
| 69212153/7038 | `hiffachaso` /ˈhɪˌfæ.tʃəz.əʊ/ · root 4 · `HH IH F AE CH AH Z OW` · fold 2 / 1236 peers · U 1.376 / 21.036 · B 1.014 / 1.214 · T -3.849 / 0.324 | `dimenusa` /ˈdɪ.mə.nə.sə/ · root 4 · `D IH M AH N AH S AH` · fold 4 / 1188 peers · U 1.707 / 99.916 · B 1.109 / 96.549 · T -2.475 / 21.549 | 95.335 | 0.095039 (different held-out models, folds 2 → 4) | Position 1 · `HH IH` 136/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 5) · `generateSyllables` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 101601885/8696 | `aniggivuret` /æ.nəˈgɪ.vɚt/ · root 4 · `AE N AH G IH V ER T` · fold 3 / 1203 peers · U 1.373 / 18.786 · B 1.017 / 1.829 · T -2.588 / 14.464 | `abborcolan` /æˈbɚ.kə.lən/ · root 4 · `AE B ER K AH L AH N` · fold 0 / 1228 peers · U 1.469 / 57.736 · B 1.107 / 97.068 · T -2.546 / 17.915 | 95.240 | 0.089762 (different held-out models, folds 3 → 0) | Position 1 · `AE N` 241/45888 → `AE B` 76/45888 | Different winning attempts (before 0, after 5) · `generateSyllables` (after), syllable 2, onset 1 before `n`, after `b` · retry count changed · aspiration events differ |
| 3921817393/9673 | `arralonerp` /əˈrælˌɑ.nɚp/ · root 4 · `AH R AE L AA N ER P` · fold 2 / 1236 peers · U 1.335 / 10.841 · B 1.018 / 3.236 · T -4.866 / 0.000 | `inalushan` /ˈɪ.nə.lu.ʃən/ · root 4 · `IH N AH L UW SH AH N` · fold 0 / 1228 peers · U 1.434 / 43.160 · B 1.114 / 98.046 · T -1.842 / 90.554 | 94.809 | 0.095248 (different held-out models, folds 2 → 0) | Position 1 · `AH R` 2/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 4) · `generateSyllables` (after), syllable 2, onset 1 before `r`, after `n` · retry count changed |
| 69212153/7126 | `etnetilreep` /ˈɛt.nɪ.tɪl.ri:p/ · root 4 · `EH T N IH T IH L R IY P` · fold 3 / 607 peers · U 1.495 / 13.180 · B 1.040 / 4.942 · T -3.942 / 0.000 | `eckilinshan` /ˈɛk.sɪ.lən.ʃən/ · root 4 · `EH K S IH L AH N SH AH N` · fold 3 / 607 peers · U 1.700 / 85.502 · B 1.199 / 99.176 · T -2.149 / 38.221 | 94.234 | 0.159003 | Position 1 · `EH T` 3/45888 → `EH K` 234/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, coda 1 before `t`, after `k` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/5945 | `wicataton` /ˈwaɪ.kʰə.tʰə.tʰən/ · root 4 · `W AY K AH T AH T AH N` · fold 3 / 889 peers · U 1.732 / 99.325 · B 1.137 / 94.488 · T -3.007 / 1.687 | `cacobeper` /ˈkʰeɪˌkʰʌ.bi:.pʰɪr/ · root 4 · `K EY K AH B IY P IH R` · fold 4 / 906 peers · U 1.457 / 22.627 · B 1.023 / 1.545 · T -3.079 / 0.993 | -92.943 | -0.114144 (different held-out models, folds 3 → 4) | Position 1 · `W AY` 98/45888 → `K EY` 64/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `w`, after `k` · aspiration events differ |
| 3921817393/282 | `azzelkintan` /əˈzɜl.kən.tʰən/ · root 4 · `AH Z ER L K AH N T AH N` · fold 1 / 571 peers · U 1.664 / 74.606 · B 1.168 / 92.644 · T -3.277 / 0.350 | `akesoxitach` /ˌeɪkˈsɔgʒ.ə.tɑtʃ/ · root 4 · `EY K S AO G ZH AH T AA CH` · fold 2 / 578 peers · U 1.359 / 1.730 · B 1.028 / 2.422 · T -5.005 / 0.000 · rare `G ZH` | -90.222 | -0.140375 (different held-out models, folds 1 → 2) | Position 1 · `AH Z` 2/45888 → `EY K` 12/45888 | Different winning attempts (before 1, after 0) · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `eɪ` · retry count changed · aspiration events differ |
| 101601885/4482 | `lorannital` /ˈlɔr.əˌnɪ.tʰəl/ · root 4 · `L AO R AH N IH T AH L` · fold 3 / 889 peers · U 1.674 / 95.163 · B 1.124 / 89.201 · T -2.293 / 30.146 | `tezeasofel` /tʰɪ.zeɪˈsɑ.fɛl/ · root 4 · `T IH Z EY S AA F EH L` · fold 2 / 870 peers · U 1.330 / 2.184 · B 1.008 / 0.230 · T -4.069 / 0.000 | -88.971 | -0.115791 (different held-out models, folds 3 → 2) | Position 1 · `L AO` 95/45888 → `T IH` 109/45888 | Different winning attempts (before 0, after 3) · `generateSyllables` (after), syllable 1, onset 1 before `l`, after `t` · retry count changed · aspiration events differ |
| 69212153/1394 | `ohateacan` /ˈɑ.hə.tʰɪ.kən/ · root 4 · `AA HH AH T IH K AH N` · fold 0 / 1228 peers · U 1.440 / 46.010 · B 1.087 / 87.296 · T -3.017 / 3.013 | `avaipernead` /æˈveɪ.pʰɚ.ni:d/ · root 4 · `AE V EY P ER N IY D` · fold 4 / 1188 peers · U 1.305 / 5.387 · B 1.009 / 0.758 · T -3.401 / 0.926 | -86.539 | -0.078046 (different held-out models, folds 0 → 4) | Position 1 · `AA HH` 1/45888 → `AE V` 16/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `æ` · hiatus events differ · aspiration events differ |
| 69212153/2936 | `worennodin` /wɔˈrɛn.ə.dən/ · root 4 · `W AO R EH N AH D AH N` · fold 3 / 889 peers · U 1.596 / 75.478 · B 1.117 / 86.389 · T -2.753 / 4.387 | `dedekipis` /ˈdi:.di:.kə.pɪs/ · root 4 · `D IY D IY K AH P IH S` · fold 4 / 906 peers · U 1.503 / 39.625 · B 1.028 / 3.863 · T -2.759 / 4.857 | -82.526 | -0.089225 (different held-out models, folds 3 → 4) | Position 1 · `W AO` 131/45888 → `D IY` 153/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `w`, after `d` · retry count changed · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/2248 | `fimopticlectiticies` /fɪˈmɔp.tək.ləkt.ɪ.tɪ.si:z/ · root 7 · `F IH M AO P T AH K L AH K T IH T IH S IY Z` · fold 1 / 1 peers · U 2.775 / 100.000 · B 1.098 / 0.000 · T -3.258 / 0.000 | `rupanvedansendulies` /ruˈpʰæn.vi:ˌdæn.sən.də.li:z/ · root 7 · `R UW P AE N V IY D AE N S AH N D AH L IY Z` · fold 0 / 1 peers · U 2.264 / 100.000 · B 1.209 / 100.000 · T -2.934 / 0.000 | 100.000 | 0.110909 (different held-out models, folds 1 → 0) | Position 1 · `F IH` 212/45888 → `R UW` 97/45888 | Different winning attempts (before 8, after 9) · `generateSyllables` (after), syllable 1, onset 1 before `f`, after `r` · boundary events differ · aspiration events differ |
| 3948943232/3268 | `tabbenumibowls` /ˈtʰæˌbɛ.nə.mə.bəʊlz/ · root 5 · `T AE B EH N AH M AH B OW L Z` · fold 4 / 193 peers · U 1.691 / 24.352 · B 1.054 / 2.591 · T -2.976 / 0.518 | `tisenesenans` /ˈtʰɪ.səˌni:.ʃə.nənz/ · root 5 · `T IH S AH N IY SH AH N AH N Z` · fold 3 / 200 peers · U 2.034 / 100.000 · B 1.317 / 100.000 · T -2.728 / 1.500 | 97.409 | 0.262324 (different held-out models, folds 4 → 3) | Position 1 · `T AE` 172/45888 → `T IH` 109/45888 | Same winning attempt 2 · `generateSyllables` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` |
| 69212153/1592 | `mavitorbilick` /ˈmeɪ.və.tərb.ɪ.lɪk/ · root 5 · `M EY V AH T AH R B IH L IH K` · fold 4 / 193 peers · U 1.716 / 33.679 · B 1.068 / 6.218 · T -2.947 / 0.518 | `dileranmishan` /ˈdɪ.lɪ.rən.mə.ʃən/ · root 5 · `D IH L IH R AH N M AH SH AH N` · fold 4 / 193 peers · U 1.943 / 98.964 · B 1.270 / 97.927 · T -2.429 / 10.881 | 91.710 | 0.201604 | Position 1 · `M EY` 106/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `d` · boundary events differ · aspiration events differ |
| 69212153/5890 | `fappipesabcidots` /fæˌpʰɪ.pʰɪˈsæb.sə.dəts/ · root 6 · `F AE P IH P IH S AE B S AH D AH T S` · fold 3 / 25 peers · U 1.942 / 52.000 · B 1.085 / 4.000 · T -3.136 / 0.000 | `restoratorfasans` /ˈrɛˌstɔ.rə.tɚ.fə.sənz/ · root 6 · `R EH S T AO R AH T ER F AH S AH N Z` · fold 2 / 14 peers · U 2.134 / 100.000 · B 1.260 / 92.857 · T -2.116 / 50.000 | 88.857 | 0.174947 (different held-out models, folds 3 → 2) | Position 1 · `F AE` 143/45888 → `R EH` 400/45888 | Different winning attempts (before 13, after 19) · `generateSyllables` (after), syllable 1, onset 1 before `f`, after `r` · aspiration events differ |
| 3921817393/1355 | `mirinsaicsidizas` /ˈmɪ.rɪns.eɪk.səˌdɪ.zəs/ · root 6 · `M IH R IH N S EY K S AH D IH Z AH S` · fold 3 / 25 peers · U 2.094 / 88.000 · B 1.073 / 4.000 · T -2.896 / 0.000 | `pameptotamenwam` /ˈpʰɑ.mɛp.tʰə.tə.mən.wəm/ · root 6 · `P AA M EH P T AH T AH M AH N W AH M` · fold 2 / 14 peers · U 2.081 / 92.857 · B 1.244 / 92.857 · T -3.428 / 0.000 | 88.857 | 0.170760 (different held-out models, folds 3 → 2) | Position 1 · `M IH` 453/45888 → `P AA` 284/45888 | Different winning attempts (before 3, after 9) · `generateSyllables` (after), syllable 1, onset 1 before `m`, after `p` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/590 | `saptaplisulenonsy` /ˈsɑp.təpˌlɪ.sʌ.lən.ən.si:/ · root 7 · `S AA P T AH P L IH S AH L AH N AH N S IY` · fold 3 / 4 peers · U 2.635 / 100.000 · B 1.324 / 100.000 · T -2.533 / 25.000 | `vambunshailindedola` /ˈvæm.bən.ʃeɪ.lɪnˌdi:.dɑ.lə/ · root 7 · `V AE M B AH N SH EY L IH N D IY D AA L AH` · fold 2 / 1 peers · U 2.011 / 0.000 · B 1.060 / 0.000 · T -3.321 / 0.000 | -100.000 | -0.263907 (different held-out models, folds 3 → 2) | Position 1 · `S AA` 95/45888 → `V AE` 80/45888 | Different winning attempts (before 9, after 18) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `v` · aspiration events differ |
| 3948943232/6542 | `vodvockolinan` /ˈvɔd.vəˌkʰʌ.lən.ən/ · root 5 · `V AO D V AH K AH L AH N AH N` · fold 3 / 200 peers · U 1.875 / 86.500 · B 1.257 / 96.500 · T -3.162 / 0.500 | `limandapacole` /lɪˈmɑnˌdɑ.pʰə.kʰəʊl/ · root 5 · `L IH M AA N D AA P AH K OW L` · fold 4 / 193 peers · U 1.591 / 6.218 · B 1.033 / 0.000 · T -3.065 / 0.518 | -96.500 | -0.224291 (different held-out models, folds 3 → 4) | Position 1 · `V AO` 9/45888 → `L IH` 221/45888 | Different winning attempts (before 0, after 1) · `generateSyllables` (after), syllable 1, onset 1 before `v`, after `l` · retry count changed · aspiration events differ |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `califferovicherla` /ˈkʰɑ.ləˌfɛ.rə.və.tʃɚ.lə/ · root 7 · `K AA L AH F EH R AH V AH CH ER L AH` · fold 2 / 31 peers · U 1.866 / 45.161 · B 1.049 / 0.000 · T -2.733 / 6.452 | -90.323 | -0.227235 | Position 1 · `R IY` 965/45888 → `K AA` 681/45888 | Different winning attempts (before 11, after 16) · `generateSyllables` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 101601885/4991 | `vickenipiman` /ˈvɪk.əˌnɪp.ə.mən/ · root 5 · `V IH K AH N IH P AH M AH N` · fold 1 / 376 peers · U 1.834 / 92.819 · B 1.182 / 81.915 · T -2.459 / 7.979 | `lalividertorm` /ˈlæ.lɪ.və.dɚ.tɚm/ · root 5 · `L AE L IH V AH D ER T ER M` · fold 3 / 329 peers · U 1.582 / 18.237 · B 1.036 / 1.216 · T -3.563 / 0.000 | -80.699 | -0.145497 (different held-out models, folds 1 → 3) | Position 1 · `V IH` 122/45888 → `L AE` 186/45888 | Different winning attempts (before 0, after 6) · `generateSyllables` (after), syllable 1, onset 1 before `v`, after `l` · retry count changed · aspiration events differ |
| 3921817393/3400 | `satitrittilan` /sæ.tʰə.trəˈtʰɪ.lən/ · root 5 · `S AE T AH T R AH T IH L AH N` · fold 4 / 193 peers · U 2.089 / 100.000 · B 1.219 / 81.865 · T -2.336 / 15.026 | `hivansecherlap` /ˈhaɪ.vənˌsɛ.tʃɚ.læp/ · root 5 · `HH AY V AH N S EH CH ER L AE P` · fold 3 / 200 peers · U 1.463 / 0.500 · B 1.050 / 4.000 · T -3.217 / 0.500 | -77.865 | -0.168293 (different held-out models, folds 4 → 3) | Position 1 · `S AE` 187/45888 → `HH AY` 162/45888 | Different winning attempts (before 0, after 5) · `generateSyllables` (after), syllable 1, onset 1 before `s`, after `h` · retry count changed · aspiration events differ |
