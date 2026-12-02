# Surface positional UCI comparison

Paired lexicon-default / validation with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `english-legacy-final` | `b48f179f79718fe64f18a611d7c4c959e275d7d6` (clean) · source `b702185281051916df50eac228c73cd45ff8f34e65e089e81c25bc768c25389f` | `35218dc93ac4fc1ce480d13558a90233f4e699d6e58473f5f0a5874ca3dacd8f` | `legacy-weighted` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `english-default-final` | `b48f179f79718fe64f18a611d7c4c959e275d7d6` (clean) · source `b702185281051916df50eac228c73cd45ff8f34e65e089e81c25bc768c25389f` | `7c014f144ff043cfc1474cf89a4882a072c3c9b90db13eb7ee93f9efc7e6f991` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `4e16c41c26893d6fc3e61a350ed53000319fadccfe6647fa6a502306adbaa035`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49993 | 49985 | 49986 | 49985/50000 | 0 | 0 | 30201 |
| Before root 1 | 10627 | 10623 | 10615 | 10616 | 10616/10627 | 0 | 0 | 5045 |
| Before root 2 | 26428 | 26425 | 26425 | 26425 | 26424/26428 | 0 | 0 | 16703 |
| Before root 3 | 8788 | 8788 | 8788 | 8788 | 8788/8788 | 0 | 0 | 5485 |
| Before root 4 | 3137 | 3137 | 3137 | 3137 | 3137/3137 | 0 | 0 | 2119 |
| Before root 5+ | 1020 | 1020 | 1020 | 1020 | 1020/1020 | 0 | 0 | 849 |
| Seed 343148695 | 10000 | 9999 | 9997 | 9997 | 9997/10000 | 0 | 0 | 6027 |
| Seed 588155434 | 10000 | 10000 | 9997 | 9999 | 9999/10000 | 0 | 0 | 6045 |
| Seed 3368386746 | 10000 | 9998 | 9996 | 9996 | 9996/10000 | 0 | 0 | 6087 |
| Seed 3898123730 | 10000 | 9999 | 9999 | 9998 | 9998/10000 | 0 | 0 | 5990 |
| Seed 1246218775 | 10000 | 9997 | 9996 | 9996 | 9995/10000 | 0 | 0 | 6052 |

Showing 20 of 49993 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 343148695/0 | `schurnazzes` /ˈskɚnˌæz.ɪz/ | `gridoaks` /ˈgrɪ.dəʊks/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `g` · retry count changed · aspiration events differ |
| 343148695/1 | `megreant` /ˈmi:ˌgri:nt/ | `diprield` /ˈdɪˌpʰri:ld/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · aspiration events differ |
| 343148695/2 | `rebotting` /ˌrɪˈbʌt.ɪŋ/ | `relauging` /ˌrɪˈlɔg.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `l` · retry count changed |
| 343148695/3 | `prelatcer` /ˌpʰri:ˈlɑt.sɚ/ | `presisemee` /ˌpʰri:.saɪzˈmi:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `s` · retry count changed · aspiration events differ |
| 343148695/4 | `erepe` /ɪˈri:p/ | `ovash` /ˈɑˌvɑʃ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɑ` · retry count changed |
| 343148695/5 | `enole` /ˈɛn.əʊl/ | `icheave` /ˈɪ.tʃi:v/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ə` · retry count changed |
| 343148695/6 | `yints` /jaɪnts/ | `coints` /kʰɔɪnts/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 343148695/7 | `mooties` /ˈmut.i:z/ | `lakers` /ˈlɑ.kʰɚz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 7) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `l` · retry count changed · aspiration events differ |
| 343148695/8 | `randesed` /ˈrænd.i:st/ | `surltesed` /ˈsɚl.təst/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · boundary events differ · aspiration events differ |
| 343148695/9 | `itisave` /ˈaɪ.tʰə.səv/ | `oneviff` /ˈʌ.nɪˌvɪf/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `aɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 343148695/10 | `iltcecose` /ɪltˈsɜkˌəʊz/ | `atcolthid` /ˈæt.kʌl.θɪd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed · aspiration events differ |
| 343148695/11 | `slotcume` /ˈslɔt.kum/ | `flimlod` /ˈflɪm.ləd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 7, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 343148695/12 | `nemsickying` /ˌnɛmsˈɪk.i:.ɪŋ/ | `vicintring` /ˈvɪ.sɪn.tɚ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `v` · retry count changed · hiatus events differ · aspiration events differ |
| 343148695/13 | `vanniludal` /væˌnɪˈlud.əl/ | `recowleechal` /ri:ˌkʰəʊˈli:tʃ.əl/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` · aspiration events differ |
| 343148695/14 | `smevy` /ˈsmɜ.vi:/ | `staca` /ˈstæ.kə/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, onset 2 before `m`, after `t` · retry count changed · aspiration events differ |
| 343148695/15 | `adreled` /ˌæˈdri:ld/ | `ograned` /ˌəʊˈgreɪnd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `əʊ` |
| 343148695/16 | `vumainging` /ˈvum.eɪŋ.ɪŋ/ | `suceting` /sʌˈsi:t.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `s` · retry count changed |
| 343148695/17 | `lenty` /ˈlɛn.ti:/ | `pernty` /ˈpʰɚn.ti:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `p` · retry count changed · aspiration events differ |
| 343148695/18 | `quonmoft` /ˈkʰwɑnˌmʌft/ | `clecshent` /ˈkʰlɛk.ʃənt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 2 before `w`, after `l` · retry count changed · aspiration events differ |
| 343148695/19 | `mistazeap` /ˌmɪsˈtæˌzi:p/ | `missurmit` /ˌmɪsˈsɚ.mɪt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `s` · retry count changed · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 281549 adjacent tokens and after had 282264. Repeats count at every position within a word.

1084 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `S T` | 2744 | 5373 | +2629 | 97.461 | 190.354 |
| `AH N` | 4152 | 6769 | +2617 | 147.470 | 239.811 |
| `SH AH` | 433 | 2462 | +2029 | 15.379 | 87.223 |
| `AO R` | 248 | 1435 | +1187 | 8.808 | 50.839 |
| `D IH` | 1602 | 2593 | +991 | 56.900 | 91.864 |
| `AH K` | 2620 | 985 | -1635 | 93.057 | 34.896 |
| `AH R` | 1362 | 245 | -1117 | 48.375 | 8.680 |
| `AH T` | 2831 | 2013 | -818 | 100.551 | 71.316 |
| `IH L` | 1957 | 1229 | -728 | 69.508 | 43.541 |
| `K IY` | 1092 | 383 | -709 | 38.785 | 13.569 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.874 | 27.862 | 12192/49997 | 50000 | 0 | 3 | 49.882 | 40.588 | 7885/49997 | 4.008 | 12.726 | -8.615 |
| 1 | 10627 | 0 | 0 | 57.938 | 55.130 | 675/10627 | 10627 | 0 | 0 | 56.789 | 56.823 | 520/10627 | -1.150 | 1.693 | -1.459 |
| 2 | 26428 | 0 | 0 | 44.419 | 26.304 | 6159/26428 | 26428 | 0 | 0 | 51.538 | 41.283 | 3713/26428 | 7.119 | 14.980 | -9.255 |
| 3 | 8788 | 0 | 0 | 38.241 | 17.072 | 3236/8788 | 8788 | 0 | 0 | 43.238 | 29.093 | 1989/8788 | 4.997 | 12.021 | -14.190 |
| 4 | 3137 | 0 | 0 | 34.083 | 10.500 | 1540/3137 | 3137 | 0 | 0 | 30.000 | 17.847 | 1175/3137 | -4.083 | 7.347 | -11.635 |
| 5+ | 1020 | 0 | 3 | 36.827 | 7.180 | 582/1017 | 1020 | 0 | 3 | 25.455 | 11.968 | 488/1017 | -11.373 | 4.788 | -9.243 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.649 | 29841/49997 (59.69%) | 3608/50000 (7.22%) | 2481/50000 (4.96%) | 1736/50000 (3.47%) | 0.83% to 1.06% (mean 0.89%) per seed | 0.82% to 0.99% (mean 0.91%) per seed |
| Pooled | after | 15.395 | 21122/49997 (42.25%) | 2302/50000 (4.60%) | 3371/50000 (6.74%) | 1960/50000 (3.92%) | 0.99% to 1.24% (mean 1.09%) per seed | 1.27% to 1.57% (mean 1.37%) per seed |
| Seed 343148695 | before | 5.651 | 5989/10000 (59.89%) | 748/10000 (7.48%) | 497/10000 (4.97%) | 360/10000 (3.60%) | 89/10000 (0.89%) | 99/10000 (0.99%) |
| Seed 343148695 | after | 15.391 | 4216/10000 (42.16%) | 437/10000 (4.37%) | 701/10000 (7.01%) | 445/10000 (4.45%) | 116/10000 (1.16%) | 127/10000 (1.27%) |
| Seed 588155434 | before | 5.777 | 5946/10000 (59.46%) | 701/10000 (7.01%) | 506/10000 (5.06%) | 341/10000 (3.41%) | 106/10000 (1.06%) | 97/10000 (0.97%) |
| Seed 588155434 | after | 15.401 | 4220/9999 (42.20%) | 472/10000 (4.72%) | 686/10000 (6.86%) | 404/10000 (4.04%) | 124/10000 (1.24%) | 157/10000 (1.57%) |
| Seed 3368386746 | before | 5.522 | 5957/10000 (59.57%) | 693/10000 (6.93%) | 476/10000 (4.76%) | 338/10000 (3.38%) | 83/10000 (0.83%) | 93/10000 (0.93%) |
| Seed 3368386746 | after | 15.636 | 4195/10000 (41.95%) | 453/10000 (4.53%) | 676/10000 (6.76%) | 368/10000 (3.68%) | 99/10000 (0.99%) | 127/10000 (1.27%) |
| Seed 3898123730 | before | 5.782 | 5939/9999 (59.40%) | 731/10000 (7.31%) | 513/10000 (5.13%) | 347/10000 (3.47%) | 83/10000 (0.83%) | 84/10000 (0.84%) |
| Seed 3898123730 | after | 15.619 | 4209/9999 (42.09%) | 470/10000 (4.70%) | 671/10000 (6.71%) | 376/10000 (3.76%) | 101/10000 (1.01%) | 142/10000 (1.42%) |
| Seed 1246218775 | before | 5.524 | 6010/9998 (60.11%) | 735/10000 (7.35%) | 489/10000 (4.89%) | 350/10000 (3.50%) | 86/10000 (0.86%) | 82/10000 (0.82%) |
| Seed 1246218775 | after | 14.796 | 4282/9999 (42.82%) | 470/10000 (4.70%) | 637/10000 (6.37%) | 367/10000 (3.67%) | 106/10000 (1.06%) | 132/10000 (1.32%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.522 to 5.782 (mean 5.651) | 14.796 to 15.636 (mean 15.368) | 9.271 to 10.114 (mean 9.717) | 9.746 |
| T < 10 | 59.40% to 60.11% (mean 59.69%) | 41.95% to 42.82% (mean 42.25%) | -17.73 to -17.26 (mean -17.44) | -17.44 |
| Rare pair | 6.93% to 7.48% (mean 7.22%) | 4.37% to 4.72% (mean 4.60%) | -3.11 to -2.29 (mean -2.61) | -2.61 |
| Dictionary pronunciation | 4.76% to 5.13% (mean 4.96%) | 6.37% to 7.01% (mean 6.74%) | +1.48 to +2.04 (mean +1.78) | +1.78 |
| Dictionary spelling | 3.38% to 3.60% (mean 3.47%) | 3.67% to 4.45% (mean 3.92%) | +0.17 to +0.85 (mean +0.45) | +0.45 |
| Duplicate spelling | 0.83% to 1.06% (mean 0.89%) | 0.99% to 1.24% (mean 1.09%) | +0.16 to +0.27 (mean +0.20) | — |
| Duplicate IPA | 0.82% to 0.99% (mean 0.91%) | 1.27% to 1.57% (mean 1.37%) | +0.28 to +0.60 (mean +0.46) | — |

240 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 262 | 85 |
| before | `IY NG` | 1 | 178 | 13 |
| before | `L L` | 3 | 118 | 95 |
| before | `F K` | 4 | 115 | 8 |
| before | `OW NG` | 0 | 106 | 0 |
| before | `AH IH` | 1 | 101 | 184 |
| before | `AW K` | 0 | 87 | 2 |
| before | `Y EY` | 4 | 87 | 8 |
| before | `NG AH` | 4 | 81 | 289 |
| before | `AY SH` | 0 | 79 | 5 |
| after | `NG AH` | 4 | 81 | 289 |
| after | `ZH M` | 1 | 1 | 185 |
| after | `AH IH` | 1 | 101 | 184 |
| after | `L L` | 3 | 118 | 95 |
| after | `NG IY` | 3 | 62 | 86 |
| after | `UH N` | 4 | 262 | 85 |
| after | `NG EY` | 1 | 7 | 78 |
| after | `ZH EY` | 0 | 5 | 67 |
| after | `AH ER` | 0 | 35 | 64 |
| after | `EH HH` | 0 | 50 | 60 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 343148695 | 2.000 | 10000 | 6.339 | 10000 |
| 588155434 | 2.657 | 9999 | 6.578 | 9999 |
| 3368386746 | 2.221 | 10000 | 6.717 | 10000 |
| 3898123730 | 1.768 | 9999 | 6.682 | 9999 |
| 1246218775 | 1.767 | 9998 | 6.183 | 9998 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 2.726 to 5.174 (5 seeds) | 12.235 to 13.457 (5 seeds) | -9.201 to -7.863 (5 seeds) |
| 1 | -3.858 to 0.743 (5 seeds) | -0.919 to 4.148 (5 seeds) | -2.042 to -0.236 (5 seeds) |
| 2 | 6.037 to 8.956 (5 seeds) | 14.315 to 15.655 (5 seeds) | -10.480 to -8.414 (5 seeds) |
| 3 | 1.922 to 7.250 (5 seeds) | 10.882 to 13.232 (5 seeds) | -17.569 to -12.146 (5 seeds) |
| 4 | -8.983 to -1.902 (5 seeds) | 6.437 to 10.283 (5 seeds) | -12.829 to -10.720 (5 seeds) |
| 5+ | -18.333 to -5.642 (5 seeds) | -0.322 to 7.618 (5 seeds) | -14.988 to 0.237 (5 seeds) |

### Seed 343148695

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.277 | 28.011 | 2435/10000 | 10000 | 0 | 0 | 49.858 | 40.531 | 1633/10000 | 4.581 | 12.520 | -8.020 |
| 1 | 2173 | 0 | 0 | 57.273 | 56.418 | 146/2173 | 2173 | 0 | 0 | 57.049 | 57.413 | 114/2173 | -0.223 | 0.995 | -1.473 |
| 2 | 5182 | 0 | 0 | 43.976 | 26.176 | 1205/5182 | 5182 | 0 | 0 | 51.824 | 40.827 | 766/5182 | 7.848 | 14.651 | -8.472 |
| 3 | 1780 | 0 | 0 | 39.491 | 16.944 | 642/1780 | 1780 | 0 | 0 | 41.413 | 28.532 | 398/1780 | 1.922 | 11.587 | -13.708 |
| 4 | 640 | 0 | 0 | 34.909 | 10.522 | 311/640 | 640 | 0 | 0 | 30.710 | 16.959 | 242/640 | -4.199 | 6.437 | -10.781 |
| 5+ | 225 | 0 | 0 | 32.642 | 6.452 | 131/225 | 225 | 0 | 0 | 27.000 | 9.677 | 113/225 | -5.642 | 3.226 | -8.000 |

### Seed 588155434

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.859 | 27.823 | 2438/10000 | 10000 | 0 | 1 | 49.919 | 41.280 | 1549/9999 | 4.060 | 13.457 | -8.888 |
| 1 | 2172 | 0 | 0 | 57.890 | 54.107 | 139/2172 | 2172 | 0 | 0 | 58.633 | 58.255 | 102/2172 | 0.743 | 4.148 | -1.703 |
| 2 | 5347 | 0 | 0 | 44.156 | 26.263 | 1275/5347 | 5347 | 0 | 0 | 50.860 | 40.717 | 752/5347 | 6.704 | 14.454 | -9.781 |
| 3 | 1669 | 0 | 0 | 38.274 | 17.692 | 604/1669 | 1669 | 0 | 0 | 41.531 | 28.923 | 384/1669 | 3.257 | 11.231 | -13.182 |
| 4 | 608 | 0 | 0 | 32.512 | 10.152 | 303/608 | 608 | 0 | 0 | 30.610 | 20.435 | 225/608 | -1.902 | 10.283 | -12.829 |
| 5+ | 204 | 0 | 0 | 40.103 | 7.757 | 117/204 | 204 | 0 | 1 | 31.000 | 14.186 | 86/203 | -9.103 | 6.428 | -14.988 |

### Seed 3368386746

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.315 | 28.282 | 2441/10000 | 10000 | 0 | 0 | 50.489 | 40.517 | 1531/10000 | 5.174 | 12.235 | -9.100 |
| 1 | 2120 | 0 | 0 | 57.964 | 54.600 | 116/2120 | 2120 | 0 | 0 | 56.190 | 56.504 | 111/2120 | -1.775 | 1.904 | -0.236 |
| 2 | 5267 | 0 | 0 | 44.080 | 26.710 | 1244/5267 | 5267 | 0 | 0 | 53.036 | 42.216 | 692/5267 | 8.956 | 15.506 | -10.480 |
| 3 | 1767 | 0 | 0 | 38.091 | 16.853 | 641/1767 | 1767 | 0 | 0 | 43.982 | 29.658 | 386/1767 | 5.891 | 12.805 | -14.431 |
| 4 | 653 | 0 | 0 | 33.273 | 9.693 | 329/653 | 653 | 0 | 0 | 29.907 | 16.667 | 259/653 | -3.367 | 6.974 | -10.720 |
| 5+ | 193 | 0 | 0 | 34.650 | 7.009 | 111/193 | 193 | 0 | 0 | 27.500 | 14.628 | 83/193 | -7.150 | 7.618 | -14.508 |

### Seed 3898123730

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 46.543 | 27.214 | 2444/9999 | 10000 | 0 | 1 | 49.269 | 40.418 | 1524/9999 | 2.726 | 13.204 | -9.201 |
| 1 | 2105 | 0 | 0 | 58.883 | 55.678 | 134/2105 | 2105 | 0 | 0 | 55.025 | 54.760 | 95/2105 | -3.858 | -0.919 | -1.853 |
| 2 | 5331 | 0 | 0 | 45.043 | 25.716 | 1226/5331 | 5331 | 0 | 0 | 51.080 | 41.371 | 740/5331 | 6.037 | 15.655 | -9.116 |
| 3 | 1736 | 0 | 0 | 37.525 | 16.511 | 665/1736 | 1736 | 0 | 0 | 44.775 | 29.743 | 360/1736 | 7.250 | 13.232 | -17.569 |
| 4 | 622 | 0 | 0 | 35.595 | 11.036 | 300/622 | 622 | 0 | 0 | 26.612 | 18.100 | 228/622 | -8.983 | 7.064 | -11.576 |
| 5+ | 206 | 0 | 1 | 37.850 | 7.000 | 119/205 | 206 | 0 | 1 | 21.429 | 10.638 | 101/205 | -16.422 | 3.638 | -8.780 |

### Seed 1246218775

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 46.144 | 27.999 | 2434/9998 | 10000 | 0 | 1 | 49.838 | 40.382 | 1648/9999 | 3.694 | 12.384 | -7.863 |
| 1 | 2057 | 0 | 0 | 57.173 | 54.810 | 140/2057 | 2057 | 0 | 0 | 56.823 | 56.866 | 98/2057 | -0.350 | 2.056 | -2.042 |
| 2 | 5301 | 0 | 0 | 44.882 | 26.862 | 1209/5301 | 5301 | 0 | 0 | 51.094 | 41.176 | 763/5301 | 6.212 | 14.315 | -8.414 |
| 3 | 1836 | 0 | 0 | 38.292 | 17.316 | 684/1836 | 1836 | 0 | 0 | 44.194 | 28.198 | 461/1836 | 5.902 | 10.882 | -12.146 |
| 4 | 614 | 0 | 0 | 35.692 | 10.490 | 297/614 | 614 | 0 | 0 | 32.577 | 19.355 | 221/614 | -3.114 | 8.865 | -12.378 |
| 5+ | 192 | 0 | 2 | 39.286 | 7.941 | 104/190 | 192 | 0 | 1 | 20.952 | 7.619 | 105/191 | -18.333 | -0.322 | 0.237 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 343148695/0 | `schurnazzes` /ˈskɚnˌæz.ɪz/ · root 2 · `S K ER N AE Z IH Z` · fold 4 / 1188 peers · U 1.445 / 50.000 · B 1.029 / 12.963 · T -3.145 / 2.441 | `gridoaks` /ˈgrɪ.dəʊks/ · root 2 · `G R IH D OW K S` · fold 4 / 1471 peers · U 1.317 / 22.638 · B 1.029 / 27.940 · T -2.847 / 8.973 | 14.977 |
| 343148695/1 | `megreant` /ˈmi:ˌgri:nt/ · root 2 · `M IY G R IY N T` · fold 4 / 1471 peers · U 1.368 / 45.071 · B 1.026 / 21.958 · T -3.211 / 2.719 | `diprield` /ˈdɪˌpʰri:ld/ · root 2 · `D IH P R IY L D` · fold 2 / 1367 peers · U 1.400 / 60.571 · B 1.051 / 63.058 · T -2.123 / 66.130 | 41.100 |
| 343148695/2 | `rebotting` /ˌrɪˈbʌt.ɪŋ/ · root 1 · `R IH B AH T IH NG` · fold 0 / 1435 peers · U 1.504 / 93.206 · B 1.085 / 97.038 · T -1.806 / 95.436 · dictionary pronunciation | `relauging` /ˌrɪˈlɔg.ɪŋ/ · root 1 · `R IH L AO G IH NG` · fold 4 / 1471 peers · U 1.366 / 44.052 · B 1.060 / 76.615 · T -2.327 / 41.128 | -20.424 |
| 343148695/3 | `prelatcer` /ˌpʰri:ˈlɑt.sɚ/ · root 2 · `P R IY L AA T S ER` · fold 1 / 1121 peers · U 1.425 / 39.786 · B 1.049 / 40.232 · T -2.936 / 4.282 | `presisemee` /ˌpʰri:.saɪzˈmi:/ · root 2 · `P R IY S AY Z M IY` · fold 1 / 1121 peers · U 1.373 / 19.804 · B 1.039 / 25.513 · T -2.680 / 12.400 | -14.719 |
| 588155434/0 | `varshidiezas` /vɚ.ʃɪˈdi:.zɑz/ · root 4 · `V ER SH IH D IY Z AA Z` · fold 2 / 870 peers · U 1.363 / 4.598 · B 1.013 / 0.345 · T -3.667 / 0.115 | `redowsealies` /ri:.dəʊˈsɛ.li:z/ · root 4 · `R IY D OW S EH L IY Z` · fold 2 / 870 peers · U 1.443 / 20.690 · B 1.054 / 26.667 · T -2.539 / 12.299 | 26.322 |
| 588155434/1 | `purky` /ˈpʰɚˌkʰi:/ · root 2 · `P ER K IY` · fold 1 / 998 peers · U 1.206 / 59.870 · B 1.012 / 56.964 · T -2.604 / 41.834 · dictionary pronunciation | `difey` /daɪˈfeɪ/ · root 2 · `D AY F EY` · fold 3 / 1005 peers · U 1.138 / 13.333 · B 1.006 / 20.498 · T -4.699 / 0.498 | -36.466 |
| 588155434/2 | `ishoage` /ˈaɪʃˌəʊdʒ/ · root 2 · `AY SH OW JH` · fold 3 / 1005 peers · U 1.029 / 0.100 · B 1.000 / 0.000 · T -5.112 / 0.299 · rare `AY SH` | `icome` /ˈɪˌkʰəʊm/ · root 2 · `IH K OW M` · fold 0 / 930 peers · U 1.132 / 12.043 · B 1.006 / 24.516 · T -3.337 / 5.484 | 24.516 |
| 588155434/3 | `yetimerl` /ˈjɛ.tə.mɚl/ · root 3 · `Y EH T AH M ER L` · fold 1 / 1429 peers · U 1.376 / 48.775 · B 1.026 / 22.883 · T -3.045 / 4.899 | `calaterb` /ˈkʰɑ.lə.tʰɚb/ · root 3 · `K AA L AH T ER B` · fold 0 / 1435 peers · U 1.458 / 81.951 · B 1.052 / 65.366 · T -2.290 / 48.084 | 42.483 |
| 3368386746/0 | `sodrinsote` /ˈsɑd.rən.səʊt/ · root 3 · `S AA D R AH N S OW T` · fold 2 / 870 peers · U 1.619 / 86.667 · B 1.058 / 31.494 · T -3.235 / 0.690 | `faurnundal` /ˈfɔr.nən.dəl/ · root 3 · `F AO R N AH N D AH L` · fold 1 / 846 peers · U 1.607 / 82.270 · B 1.115 / 85.343 · T -2.007 / 70.567 | 53.849 |
| 3368386746/1 | `tilitrean` /ˈtʰɪ.lɪ.tri:n/ · root 3 · `T IH L IH T R IY N` · fold 4 / 1188 peers · U 1.505 / 73.822 · B 1.042 / 30.724 · T -2.706 / 11.111 | `tericline` /ˈtʰɛ.rɪ.klaɪn/ · root 3 · `T EH R IH K L AY N` · fold 2 / 1236 peers · U 1.445 / 46.845 · B 1.037 / 23.058 · T -2.263 / 42.476 | -7.666 |
| 3368386746/2 | `phlanenity` /ˌfleɪˈni:n.ə.ti:/ · root 2 · `F L EY N IY N AH T IY` · fold 2 / 870 peers · U 1.531 / 54.483 · B 1.051 / 24.598 · T -2.360 / 25.747 | `stotordity` /ˌstʌˈtʰɚd.ə.ti:/ · root 2 · `S T AH T ER D AH T IY` · fold 3 / 889 peers · U 1.648 / 89.651 · B 1.075 / 47.694 · T -2.359 / 23.060 | 23.096 |
| 3368386746/3 | `eteverlt` /ɛˈtʰɛ.vɚlt/ · root 3 · `EH T EH V ER L T` · fold 0 / 1435 peers · U 1.301 / 18.467 · B 1.007 / 0.627 · T -4.886 / 0.000 | `enaiciance` /ˈɛ.neɪ.ʃəns/ · root 3 · `EH N EY SH AH N S` · fold 2 / 1367 peers · U 1.375 / 48.574 · B 1.053 / 64.667 · T -2.041 / 75.860 | 64.040 |
| 3898123730/0 | `timing` /ˈtʰaɪm.ɪŋ/ · root 2 · `T AY M IH NG` · fold 0 / 1430 peers · U 1.217 / 26.958 · B 1.031 / 77.448 · T -2.316 / 56.119 · dictionary pronunciation · dictionary spelling | `direen` /ˈdɪˌri:n/ · root 2 · `D IH R IY N` · fold 0 / 1430 peers · U 1.351 / 93.357 · B 1.043 / 93.497 · T -2.444 / 41.888 | 16.049 |
| 3898123730/1 | `bectoridat` /bɪktˈʌ.rəd.ət/ · root 4 · `B IH K T AH R AH D AH T` · fold 1 / 571 peers · U 1.867 / 99.825 · B 1.062 / 19.089 · T -2.826 / 2.802 | `ratraybucis` /ˈreɪ.treɪ.bə.sɪs/ · root 4 · `R EY T R EY B AH S IH S` · fold 1 / 571 peers · U 1.579 / 38.004 · B 1.052 / 13.835 · T -2.778 / 3.678 | -5.254 |
| 3898123730/2 | `penue` /ˈpʰi:.nu/ · root 2 · `P IY N UW` · fold 2 / 976 peers · U 1.223 / 72.029 · B 1.006 / 25.000 · T -3.404 / 6.250 | `susha` /ˈsu.ʃə/ · root 2 · `S UW SH AH` · fold 0 / 930 peers · U 1.262 / 89.355 · B 1.006 / 20.000 · T -3.500 / 3.763 | -5.000 |
| 3898123730/3 | `smarance` /ˈsmæ.rəns/ · root 2 · `S M AE R AH N S` · fold 1 / 1429 peers · U 1.453 / 81.456 · B 1.052 / 64.451 · T -2.496 / 26.312 | `clotild` /ˈkʰlʌ.tɪld/ · root 2 · `K L AH T IH L D` · fold 0 / 1435 peers · U 1.449 / 79.373 · B 1.041 / 47.944 · T -2.274 / 49.617 | -16.506 |
| 1246218775/0 | `yunteel` /ˈjʌnˌtʰi:l/ · root 2 · `Y AH N T IY L` · fold 2 / 1504 peers · U 1.355 / 69.947 · B 1.039 / 62.301 · T -2.954 / 8.178 | `cownyude` /ˈkʰaʊnˌjud/ · root 2 · `K AW N Y UW D` · fold 3 / 1578 peers · U 1.263 / 22.877 · B 1.015 / 18.124 · T -2.889 / 9.125 | -44.176 |
| 1246218775/1 | `sowpern` /ˈsəʊ.pɚn/ · root 2 · `S OW P ER N` · fold 2 / 1396 peers · U 1.310 / 80.946 · B 1.012 / 22.493 · T -3.437 / 2.436 | `hamele` /ˈhæˌmi:l/ · root 2 · `HH AE M IY L` · fold 0 / 1430 peers · U 1.253 / 51.469 · B 1.013 / 25.524 · T -2.890 / 13.986 | 3.032 |
| 1246218775/2 | `bulzepang` /ˈbʊl.zəˌpʰɑŋ/ · root 3 · `B UH L Z AH P AA NG` · fold 1 / 1121 peers · U 1.342 / 10.080 · B 1.013 / 1.070 · T -4.462 / 0.000 | `potecter` /ˈpʰəʊ.tɪkˌtʰɛr/ · root 3 · `P OW T IH K T EH R` · fold 3 / 1203 peers · U 1.388 / 23.774 · B 1.033 / 17.872 · T -3.040 / 2.494 | 16.802 |
| 1246218775/3 | `hatonds` /ˈhɑˌtɔndz/ · root 2 · `HH AA T AO N D Z` · fold 3 / 1430 peers · U 1.361 / 42.098 · B 1.023 / 20.210 · T -3.065 / 5.105 | `misixt` /ˈmɪ.sɪkst/ · root 2 · `M IH S IH K S T` · fold 4 / 1471 peers · U 1.501 / 91.910 · B 1.069 / 88.307 · T -2.061 / 72.468 | 68.097 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 1246218775/4633 | `coon` /kʰʊn/ · root 1 · `K UH N` · fold 3 / 431 peers · U 1.188 / 86.079 · B 1.000 / 0.928 · T -4.376 / 1.392 · rare `UH N` · dictionary spelling | `rese` /ri:s/ · root 1 · `R IY S` · fold 2 / 414 peers · U 1.196 / 85.266 · B 1.025 / 98.551 · T -2.206 / 94.928 | 97.623 | 0.024386 (different held-out models, folds 3 → 2) | Position 1 · `K UH` 19/45888 → `R IY` 965/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `r` · retry count changed · aspiration events differ |
| 3898123730/289 | `roch` /rɔtʃ/ · root 1 · `R AO CH` · fold 0 / 447 peers · U 1.105 / 21.924 · B 1.000 / 2.013 · T -4.817 / 0.447 · rare `AO CH` | `soll` /sʌl/ · root 1 · `S AH L` · fold 4 / 394 peers · U 1.257 / 99.492 · B 1.022 / 97.208 · T -1.829 / 99.746 | 95.195 | 0.021406 (different held-out models, folds 0 → 4) | Position 1 · `R AO` 20/45888 → `S AH` 528/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` |
| 1246218775/1142 | `hoogs` /hʊgz/ · root 1 · `HH UH G Z` · fold 4 / 920 peers · U 1.088 / 2.826 · B 1.002 / 2.391 · T -3.836 / 2.174 | `ricks` /rɪks/ · root 1 · `R IH K S` · fold 3 / 1005 peers · U 1.285 / 95.174 · B 1.032 / 96.070 · T -1.733 / 99.353 · dictionary pronunciation · dictionary spelling | 93.678 | 0.029683 (different held-out models, folds 4 → 3) | Position 1 · `HH UH` 25/45888 → `R IH` 635/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `h`, after `r` |
| 3898123730/5364 | `roved` /rɔvd/ · root 1 · `R AO V D` · fold 0 / 930 peers · U 1.167 / 30.215 · B 1.001 / 0.645 · T -3.420 / 4.409 · rare `AO V` | `solled` /sʌld/ · root 1 · `S AH L D` · fold 2 / 976 peers · U 1.305 / 97.951 · B 1.028 / 94.160 · T -1.935 / 96.107 | 93.515 | 0.026901 (different held-out models, folds 0 → 2) | Position 1 · `R AO` 20/45888 → `S AH` 528/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` |
| 343148695/8294 | `voched` /vʌtʃt/ · root 1 · `V AH CH T` · fold 2 / 976 peers · U 1.188 / 46.209 · B 1.002 / 0.922 · T -3.292 / 7.582 | `reaped` /ri:pt/ · root 1 · `R IY P T` · fold 0 / 930 peers · U 1.236 / 79.839 · B 1.027 / 93.172 · T -2.364 / 65.538 · dictionary pronunciation · dictionary spelling | 92.250 | 0.025663 (different held-out models, folds 2 → 0) | Position 1 · `V AH` 28/45888 → `R IY` 965/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3898123730/7130 | `ean` /ɛn/ · root 1 · `EH N` · fold 1 / 73 peers · U 1.091 / 79.452 · B 1.007 / 98.630 · T -2.846 / 89.041 · dictionary pronunciation | `urk` /ɚk/ · root 1 · `ER K` · fold 3 / 65 peers · U 1.032 / 31.538 · B 1.000 / 3.077 · T -3.872 / 19.231 · dictionary pronunciation | -95.553 | -0.006579 (different held-out models, folds 1 → 3) | Position 1 · `EH N` 316/45888 → `ER K` 4/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɚ` |
| 3368386746/4968 | `rick` /rɪk/ · root 1 · `R IH K` · fold 2 / 414 peers · U 1.228 / 94.807 · B 1.022 / 96.256 · T -1.879 / 99.396 · dictionary pronunciation · dictionary spelling | `coid` /kʰɔɪd/ · root 1 · `K OY D` · fold 3 / 431 peers · U 1.134 / 46.172 · B 1.000 / 0.928 · T -3.513 / 9.049 | -95.328 | -0.021809 (different held-out models, folds 2 → 3) | Position 1 · `R IH` 635/45888 → `K OY` 15/45888 | Different winning attempts (before 1, after 3) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 343148695/8452 | `dished` /dɪʃt/ · root 1 · `D IH SH T` · fold 3 / 1005 peers · U 1.265 / 90.100 · B 1.032 / 96.269 · T -1.921 / 96.169 · dictionary pronunciation · dictionary spelling | `joised` /dʒɔɪzd/ · root 1 · `JH OY Z D` · fold 0 / 930 peers · U 1.084 / 2.151 · B 1.002 / 1.828 · T -2.818 / 23.871 | -94.441 | -0.030152 (different held-out models, folds 3 → 0) | Position 1 · `D IH` 1369/45888 → `JH OY` 21/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `dʒ` |
| 343148695/9919 | `ries` /ri:z/ · root 1 · `R IY Z` · fold 2 / 414 peers · U 1.134 / 48.309 · B 1.023 / 96.860 · T -1.703 / 99.517 | `choys` /tʃɔɪz/ · root 1 · `CH OY Z` · fold 1 / 401 peers · U 1.034 / 0.748 · B 1.000 / 2.494 · T -3.608 / 7.731 · rare `CH OY` | -94.366 | -0.022141 (different held-out models, folds 2 → 1) | Position 1 · `R IY` 965/45888 → `CH OY` 4/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `tʃ` · retry count changed |
| 1246218775/4119 | `bossed` /bʌst/ · root 1 · `B AH S T` · fold 0 / 930 peers · U 1.306 / 97.581 · B 1.036 / 97.903 · T -2.256 / 76.183 · dictionary pronunciation · dictionary spelling | `nonged` /nɔŋd/ · root 1 · `N AO NG D` · fold 2 / 976 peers · U 1.114 / 7.992 · B 1.002 / 4.098 · T -3.407 / 6.250 | -93.805 | -0.033540 (different held-out models, folds 0 → 2) | Position 1 · `B AH` 240/45888 → `N AO` 44/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `n` |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 588155434/4027 | `orlgobe` /ˈɔrl.gəʊb/ · root 2 · `AO R L G OW B` · fold 1 / 1541 peers · U 1.202 / 4.478 · B 1.004 / 0.519 · T -4.787 / 0.000 | `intras` /ˈɪn.trəs/ · root 2 · `IH N T R AH S` · fold 0 / 1543 peers · U 1.414 / 90.408 · B 1.079 / 99.222 · T -1.720 / 98.121 | 98.703 | 0.074773 (different held-out models, folds 1 → 0) | Position 1 · `AO R` 132/45888 → `IH N` 1425/45888 | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `ɪ` · retry count changed · aspiration events differ |
| 3898123730/5852 | `amwar` /ˈɑm.wɚ/ · root 2 · `AA M W ER` · fold 2 / 976 peers · U 1.100 / 4.508 · B 1.001 / 0.512 · T -4.320 / 0.717 | `insor` /ˈɪn.sɚ/ · root 2 · `IH N S ER` · fold 0 / 930 peers · U 1.276 / 93.011 · B 1.042 / 99.140 · T -2.000 / 93.118 | 98.627 | 0.040386 (different held-out models, folds 2 → 0) | Position 1 · `AA M` 17/45888 → `IH N` 1425/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ɪ` |
| 3368386746/2300 | `edder` /ˈɜd.ɚ/ · root 2 · `ER D ER` · fold 3 / 431 peers · U 1.029 / 0.696 · B 1.000 / 0.232 · T -4.509 / 0.464 | `inor` /ɪˈnɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation | 98.626 | 0.032668 (different held-out models, folds 3 → 4) | Position 1 · `ER D` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 14, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɜ`, after `æ` · retry count changed |
| 3368386746/371 | `donloub` /ˈdɔnˌlaʊb/ · root 2 · `D AO N L AW B` · fold 4 / 1540 peers · U 1.239 / 14.351 · B 1.004 / 0.325 · T -4.400 / 0.065 | `pintal` /ˈpʰɪn.tʰəl/ · root 2 · `P IH N T AH L` · fold 0 / 1543 peers · U 1.534 / 99.870 · B 1.075 / 98.704 · T -2.049 / 79.456 | 98.379 | 0.071150 (different held-out models, folds 4 → 0) | Position 1 · `D AO` 59/45888 → `P IH` 200/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `p` · retry count changed · aspiration events differ |
| 3368386746/169 | `airlzads` /ˈeɪrlˌzædz/ · root 2 · `EY R L Z AE D Z` · fold 4 / 1471 peers · U 1.318 / 22.774 · B 1.009 / 1.156 · T -4.989 / 0.000 | `intstans` /ˈɪnt.stənz/ · root 2 · `IH N T S T AH N Z` · fold 4 / 1188 peers · U 1.589 / 95.707 · B 1.125 / 99.327 · T -2.031 / 71.633 | 98.171 | 0.115419 | Position 1 · `EY R` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 7, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `ɪ` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3898123730/6921 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `izer` /ˈɪ.zɚ/ · root 2 · `IH Z ER` · fold 0 / 447 peers · U 1.077 / 10.067 · B 1.000 / 0.447 · T -3.790 / 5.593 | -99.329 | -0.035032 | Position 1 · `IH N` 1425/45888 → `IH Z` 3/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, coda 1 before `n`, after absent |
| 343148695/7289 | `tantin` /ˈtʰæn.tʰən/ · root 2 · `T AE N T AH N` · fold 4 / 1540 peers · U 1.468 / 98.377 · B 1.075 / 99.221 · T -2.018 / 80.649 | `losrois` /ˈlɔs.rɔɪs/ · root 2 · `L AO S R OY S` · fold 3 / 1578 peers · U 1.253 / 19.328 · B 1.004 / 0.444 · T -3.256 / 3.485 | -98.777 | -0.071191 (different held-out models, folds 4 → 3) | Position 1 · `T AE` 172/45888 → `L AO` 95/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `l` · retry count changed · aspiration events differ |
| 343148695/1177 | `rattal` /ˈræt.əl/ · root 2 · `R AE T AH L` · fold 1 / 1389 peers · U 1.381 / 96.868 · B 1.052 / 97.084 · T -1.995 / 88.301 · dictionary pronunciation | `foubap` /ˈfaʊˌbæp/ · root 2 · `F AW B AE P` · fold 2 / 1396 peers · U 1.121 / 1.146 · B 1.003 / 0.430 · T -4.002 / 0.788 | -96.654 | -0.049104 (different held-out models, folds 1 → 2) | Position 1 · `R AE` 207/45888 → `F AW` 21/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `f` · retry count changed |
| 3368386746/122 | `inners` /ˈɪn.ɚz/ · root 2 · `IH N ER Z` · fold 2 / 976 peers · U 1.167 / 30.430 · B 1.034 / 97.439 · T -1.813 / 98.566 | `achays` /ˈæˌtʃeɪz/ · root 2 · `AE CH EY Z` · fold 1 / 998 peers · U 1.065 / 0.902 · B 1.001 / 0.802 · T -5.349 / 0.000 | -96.637 | -0.032288 (different held-out models, folds 2 → 1) | Position 1 · `IH N` 1425/45888 → `AE CH` 0/45888 | Different winning attempts (before 14, after 12) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed |
| 343148695/3782 | `tallal` /ˈtʰæl.əl/ · root 2 · `T AE L AH L` · fold 0 / 1430 peers · U 1.364 / 95.105 · B 1.053 / 98.322 · T -2.549 / 32.308 | `houzeat` /ˈhaʊ.zi:t/ · root 2 · `HH AW Z IY T` · fold 0 / 1430 peers · U 1.178 / 10.000 · B 1.004 / 2.587 · T -3.599 / 2.308 | -95.734 | -0.048136 | Position 1 · `T AE` 172/45888 → `HH AW` 37/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `h` · retry count changed · aspiration events differ |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 343148695/7835 | `vohiram` /ˈvɔ.hɪˌræm/ · root 3 · `V AO HH IH R AE M` · fold 2 / 1367 peers · U 1.192 / 0.951 · B 1.007 / 0.658 · T -3.535 / 0.512 · rare `AO HH` | `rallonal` /ˈræ.lə.nəl/ · root 3 · `R AE L AH N AH L` · fold 3 / 1430 peers · U 1.557 / 98.881 · B 1.096 / 99.510 · T -2.420 / 33.427 | 98.852 | 0.088987 (different held-out models, folds 2 → 3) | Position 1 · `V AO` 9/45888 → `R AE` 207/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` |
| 588155434/729 | `elwireler` /ˈɛl.wə.ri:l.ɚ/ · root 3 · `EH L W AH R IY L ER` · fold 1 / 1121 peers · U 1.364 / 16.860 · B 1.011 / 0.803 · T -3.961 / 0.000 | `intotaner` /ˈɪn.tʰə.tən.ɚ/ · root 3 · `IH N T AH T AH N ER` · fold 0 / 1228 peers · U 1.598 / 96.091 · B 1.121 / 99.267 · T -2.298 / 40.309 | 98.464 | 0.109090 (different held-out models, folds 1 → 0) | Position 1 · `EH L` 53/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɪ` · aspiration events differ |
| 343148695/4762 | `ordernlote` /ərdˈɚn.ləʊt/ · root 3 · `AH R D ER N L OW T` · fold 4 / 1188 peers · U 1.485 / 65.657 · B 1.011 / 1.010 · T -3.812 / 0.253 | `intorcran` /ɪnˈtʰɚ.kʰrən/ · root 3 · `IH N T ER K R AH N` · fold 1 / 1121 peers · U 1.517 / 78.591 · B 1.122 / 99.108 · T -2.225 / 47.458 | 98.098 | 0.111178 (different held-out models, folds 4 → 1) | Position 1 · `AH R` 2/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `ɛ` · retry count changed · aspiration events differ |
| 343148695/6353 | `sopibbitches` /ˈsɔpˌɪb.ɪtʃ.ɪz/ · root 3 · `S AO P IH B IH CH IH Z` · fold 4 / 906 peers · U 1.517 / 45.143 · B 1.023 / 1.545 · T -3.721 / 0.110 | `dyelans` /ˈdɪ.jə.lənz/ · root 3 · `D IH Y AH L AH N Z` · fold 0 / 1228 peers · U 1.629 / 98.046 · B 1.122 / 99.267 · T -2.851 / 5.945 · rare `IH Y` | 97.722 | 0.099417 (different held-out models, folds 4 → 0) | Position 1 · `S AO` 95/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `d` · retry count changed · aspiration events differ |
| 3368386746/4136 | `islerdreled` /aɪˈlɚd.ri:ld/ · root 3 · `AY L ER D R IY L D` · fold 3 / 1203 peers · U 1.301 / 3.824 · B 1.017 / 1.829 · T -2.996 / 2.660 | `entelaned` /ˈɛn.tə.lənd/ · root 3 · `EH N T AH L AH N D` · fold 2 / 1236 peers · U 1.578 / 93.447 · B 1.120 / 99.272 · T -2.163 / 55.421 | 97.443 | 0.103435 (different held-out models, folds 3 → 2) | Position 1 · `AY L` 18/45888 → `EH N` 316/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `aɪ`, after `ɛ` · retry count changed · boundary events differ · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3898123730/7732 | `inmunzan` /ˈɪnˌmʌn.zən/ · root 3 · `IH N M AH N Z AH N` · fold 0 / 1228 peers · U 1.614 / 97.231 · B 1.134 / 99.674 · T -2.533 / 19.381 | `isroleyad` /ɪsˈrəʊl.jəd/ · root 3 · `IH S R OW L Y AH D` · fold 1 / 1121 peers · U 1.392 / 25.691 · B 1.014 / 1.338 · T -3.621 / 0.178 | -98.336 | -0.120046 (different held-out models, folds 0 → 1) | Position 1 · `IH N` 1425/45888 → `IH S` 26/45888 | Different winning attempts (before 8, after 0) · `engineDraws` (after), syllable 1, coda 1 before `n`, after `s` · retry count changed |
| 343148695/7776 | `innepan` /ˈɪn.ɪ.pən/ · root 3 · `IH N IH P AH N` · fold 2 / 1504 peers · U 1.387 / 82.114 · B 1.073 / 98.138 · T -2.324 / 46.543 | `idardeet` /ˈaɪ.dɚˌdi:t/ · root 3 · `AY D ER D IY T` · fold 4 / 1540 peers · U 1.200 / 5.714 · B 1.007 / 2.468 · T -3.277 / 3.442 | -95.671 | -0.065723 (different held-out models, folds 2 → 4) | Position 1 · `IH N` 1425/45888 → `AY D` 55/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `aɪ` · retry count changed · aspiration events differ |
| 3898123730/1008 | `bonnacand` /ˈbʌn.ə.kənd/ · root 3 · `B AH N AH K AH N D` · fold 3 / 1203 peers · U 1.616 / 97.756 · B 1.096 / 93.350 · T -2.355 / 31.920 | `popihange` /ˈpʰəʊ.pəˌheɪndʒ/ · root 3 · `P OW P AH HH EY N JH` · fold 2 / 1236 peers · U 1.372 / 19.822 · B 1.011 / 0.405 · T -3.732 / 0.405 | -92.945 | -0.085701 (different held-out models, folds 3 → 2) | Position 1 · `B AH` 240/45888 → `P OW` 110/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `p` · retry count changed · boundary events differ · hiatus events differ · aspiration events differ |
| 1246218775/2912 | `hesteran` /ˈhɛsˌtɛ.rən/ · root 3 · `HH EH S T EH R AH N` · fold 4 / 1188 peers · U 1.527 / 81.818 · B 1.105 / 95.455 · T -2.590 / 14.983 | `jitherbram` /dʒəˈθɚ.brəm/ · root 3 · `JH AH TH ER B R AH M` · fold 0 / 1228 peers · U 1.346 / 13.192 · B 1.019 / 4.153 · T -3.805 / 0.244 | -91.301 | -0.085889 (different held-out models, folds 4 → 0) | Position 1 · `HH EH` 232/45888 → `JH AH` 84/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `dʒ` · retry count changed · aspiration events differ |
| 3898123730/8459 | `momitan` /ˈmʌ.mə.tʰən/ · root 3 · `M AH M AH T AH N` · fold 0 / 1435 peers · U 1.553 / 98.885 · B 1.091 / 98.537 · T -2.402 / 35.052 | `doudecad` /ˈdaʊ.di:.kʰəd/ · root 3 · `D AW D IY K AH D` · fold 1 / 1429 peers · U 1.352 / 37.929 · B 1.016 / 8.188 · T -2.719 / 13.646 | -90.349 | -0.074737 (different held-out models, folds 0 → 1) | Position 1 · `M AH` 355/45888 → `D AW` 74/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 343148695/4965 | `maggiljidrild` /məˈgɪl.dʒə.drɪld/ · root 4 · `M AH G IH L JH AH D R IH L D` · fold 3 / 200 peers · U 1.680 / 21.000 · B 1.027 / 0.500 · T -2.995 / 0.500 | `diltiscunont` /ˈdɪl.tɪ.skə.nənt/ · root 4 · `D IH L T IH S K AH N AH N T` · fold 3 / 200 peers · U 2.014 / 100.000 · B 1.273 / 98.000 · T -2.270 / 18.500 | 97.500 | 0.245773 | Position 1 · `M AH` 355/45888 → `D IH` 1369/45888 | Different winning attempts (before 3, after 11) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · retry count changed · aspiration events differ |
| 588155434/1502 | `racklenliked` /ˈrɑk.lɛn.lɪ.kɛd/ · root 4 · `R AA K L EH N L IH K EH D` · fold 0 / 353 peers · U 1.536 / 9.632 · B 1.043 / 1.983 · T -3.840 / 0.000 | `simepintanan` /ˈsaɪm.pən.tə.nən/ · root 4 · `S AY M P AH N T AH N AH N` · fold 0 / 353 peers · U 1.967 / 99.717 · B 1.255 / 99.150 · T -2.639 / 3.683 | 97.167 | 0.211810 | Position 1 · `R AA` 47/45888 → `S AY` 162/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · aspiration events differ |
| 588155434/3354 | `utamsewsrip` /ˈu.təmˌsus.rɪp/ · root 4 · `UW T AH M S UW S R IH P` · fold 2 / 578 peers · U 1.348 / 1.384 · B 1.013 / 0.000 · T -3.663 / 0.000 | `eriektansan` /ˈɛˌri:k.tən.ʃən/ · root 4 · `EH R IY K T AH N SH AH N` · fold 0 / 546 peers · U 1.683 / 78.388 · B 1.195 / 97.070 · T -2.242 / 32.784 | 97.070 | 0.182799 (different held-out models, folds 2 → 0) | Position 1 · `UW T` 1/45888 → `EH R` 108/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `u`, after `ɛ` · aspiration events differ |
| 1246218775/7325 | `codutochlir` /ˈkʰɔ.duˌtɑtʃ.lɪr/ · root 4 · `K AO D UW T AA CH L IH R` · fold 1 / 571 peers · U 1.405 / 2.802 · B 1.014 / 0.000 · T -4.662 / 0.000 | `wibedinshan` /ˈwaɪ.bɪ.dən.ʃən/ · root 4 · `W AY B IH D AH N SH AH N` · fold 1 / 571 peers · U 1.632 / 60.771 · B 1.184 / 97.023 · T -2.834 / 2.802 | 97.023 | 0.170141 | Position 1 · `K AO` 191/45888 → `W AY` 98/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `k`, after `w` · aspiration events differ |
| 1246218775/6825 | `ikicailorn` /ɪ.kʰɪˈkʰeɪl.ɚn/ · root 4 · `IH K IH K EY L ER N` · fold 3 / 1203 peers · U 1.369 / 16.958 · B 1.016 / 1.496 · T -3.338 / 0.914 | `aretishan` /ɑ.ri:ˈtʰɪ.ʃən/ · root 4 · `AA R IY T IH SH AH N` · fold 0 / 1228 peers · U 1.483 / 66.205 · B 1.105 / 96.091 · T -2.384 / 30.945 | 94.595 | 0.088348 (different held-out models, folds 3 → 0) | Position 1 · `IH K` 244/45888 → `AA R` 164/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɑ` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 588155434/8497 | `anickelont` /ˈeɪn.ə.kʰə.lʌnt/ · root 4 · `EY N AH K AH L AH N T` · fold 3 / 889 peers · U 1.637 / 87.514 · B 1.139 / 94.938 · T -2.751 / 4.499 | `alelliveenth` /ˈæ.lɪˌlɪ.vi:nθ/ · root 4 · `AE L IH L IH V IY N TH` · fold 1 / 846 peers · U 1.338 / 2.128 · B 1.019 / 1.773 · T -3.126 / 1.418 | -93.165 | -0.119403 (different held-out models, folds 3 → 1) | Position 1 · `EY N` 7/45888 → `AE L` 94/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `æ` · aspiration events differ |
| 588155434/8586 | `ebbulenan` /ˈɛbˌʌ.lən.ən/ · root 4 · `EH B AH L AH N AH N` · fold 2 / 1236 peers · U 1.493 / 70.874 · B 1.109 / 96.359 · T -2.550 / 17.395 | `etterkedac` /ɪˈtʰɚ.kɪ.dək/ · root 4 · `IH T ER K IH D AH K` · fold 1 / 1121 peers · U 1.412 / 33.185 · B 1.022 / 5.798 · T -3.187 / 1.784 | -90.561 | -0.087298 (different held-out models, folds 2 → 1) | Position 1 · `EH B` 5/45888 → `IH T` 14/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, coda 1 before `b`, after absent · retry count changed · aspiration events differ |
| 588155434/8286 | `oapotin` /əˈəʊp.ə.tʰən/ · root 4 · `AH OW P AH T AH N` · fold 1 / 1429 peers · U 1.496 / 92.792 · B 1.070 / 89.363 · T -3.294 / 2.169 · rare `AH OW` | `ofowvinil` /əʊˈfəʊ.vaɪ.nɪl/ · root 4 · `OW F OW V AY N IH L` · fold 2 / 1236 peers · U 1.261 / 1.618 · B 1.012 / 0.647 · T -4.483 / 0.081 | -88.716 | -0.058494 (different held-out models, folds 1 → 2) | Position 1 · `AH OW` 0/45888 → `OW F` 0/45888 | Different winning attempts (before 13, after 10) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `əʊ` · retry count changed · hiatus events differ · aspiration events differ |
| 588155434/4018 | `abaikining` /əˈbeɪk.ə.nɪŋ/ · root 4 · `AH B EY K AH N IH NG` · fold 2 / 1236 peers · U 1.429 / 41.181 · B 1.094 / 90.696 · T -2.275 / 41.667 | `ingaibamage` /ɪŋˈeɪ.bæ.mədʒ/ · root 4 · `IH NG EY B AE M AH JH` · fold 1 / 1121 peers · U 1.256 / 1.249 · B 1.017 / 2.230 · T -4.082 / 0.000 · rare `NG EY` | -88.466 | -0.077224 (different held-out models, folds 2 → 1) | Position 1 · `AH B` 191/45888 → `IH NG` 28/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed |
| 1246218775/5926 | `ecowholing` /ɛkˌəʊˈhʌ.lɪŋ/ · root 4 · `EH K OW HH AH L IH NG` · fold 3 / 1203 peers · U 1.376 / 19.950 · B 1.090 / 89.942 · T -2.802 / 6.401 | `adihodad` /ˌɑ.dəˈhʌ.dəd/ · root 4 · `AA D AH HH AH D AH D` · fold 4 / 1188 peers · U 1.399 / 29.125 · B 1.016 / 2.189 · T -3.504 / 0.758 | -87.753 | -0.074573 (different held-out models, folds 3 → 4) | Position 1 · `EH K` 234/45888 → `AA D` 23/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɑ` |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 343148695/3722 | `fimlaniryijuting` /ˈfɪm.lə.nɪr.jə.dʒut.ɪŋ/ · root 5 · `F IH M L AH N IH R Y AH JH UW T IH NG` · fold 3 / 25 peers · U 1.819 / 28.000 · B 1.081 / 4.000 · T -3.631 / 0.000 · rare `R Y` | `cobealtaninganing` /ˌkʰʌˈbi:l.tʰə.nɪŋ.gən.ɪŋ/ · root 5 · `K AH B IY L T AH N IH NG G AH N IH NG` · fold 2 / 14 peers · U 2.007 / 85.714 · B 1.286 / 100.000 · T -2.472 / 0.000 | 96.000 | 0.205626 (different held-out models, folds 3 → 2) | Position 1 · `F IH` 212/45888 → `K AH` 1021/45888 | Different winning attempts (before 8, after 14) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `k` · retry count changed · boundary events differ · aspiration events differ |
| 1246218775/2293 | `yopiritereck` /ˌjɔˈpʰɪ.rə.tʰə.rɪk/ · root 5 · `Y AO P IH R AH T AH R IH K` · fold 1 / 376 peers · U 1.632 / 30.851 · B 1.064 / 10.638 · T -3.094 / 1.064 | `coroceninan` /ˌkʰɔˈrʌ.sɪ.nə.nən/ · root 5 · `K AO R AH S IH N AH N AH N` · fold 0 / 353 peers · U 1.969 / 99.717 · B 1.245 / 98.300 · T -2.340 / 16.714 | 87.662 | 0.181507 (different held-out models, folds 1 → 0) | Position 1 · `Y AO` 8/45888 → `K AO` 191/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 1246218775/6261 | `kinistoocletad` /kʰaɪ.nəˈstuk.lə.tʰəd/ · root 5 · `K AY N AH S T UW K L AH T AH D` · fold 2 / 100 peers · U 1.962 / 88.000 · B 1.080 / 4.000 · T -2.757 / 1.000 | `dintruninogan` /ˈdɪn.tʰru.nə.nə.gən/ · root 5 · `D IH N T R UW N AH N AH G AH N` · fold 2 / 100 peers · U 2.042 / 98.000 · B 1.277 / 90.000 · T -2.433 / 8.000 | 86.000 | 0.196620 | Position 1 · `K AY` 24/45888 → `D IH` 1369/45888 | Different winning attempts (before 9, after 6) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `d` · retry count changed · aspiration events differ |
| 3368386746/6727 | `ecukigickeen` /ˈɛ.kʰʊ.kɪ.gɪk.i:n/ · root 5 · `EH K UH K IH G IH K IY N` · fold 4 / 556 peers · U 1.442 / 4.676 · B 1.024 / 0.899 · T -3.979 / 0.000 | `icoralunan` /ˈɪˌkʰɔ.rə.lu.nən/ · root 5 · `IH K AO R AH L UW N AH N` · fold 2 / 578 peers · U 1.638 / 61.765 · B 1.157 / 86.851 · T -2.609 / 7.958 | 85.952 | 0.132855 (different held-out models, folds 4 → 2) | Position 1 · `EH K` 234/45888 → `IH K` 244/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ə` · retry count changed · aspiration events differ |
| 343148695/8661 | `donilsagisare` /ˈdɔ.nɪl.sə.gə.seɪr/ · root 5 · `D AO N IH L S AH G AH S EY R` · fold 3 / 200 peers · U 1.715 / 30.500 · B 1.041 / 2.500 · T -3.812 / 0.000 | `cabirjoninsan` /kʰə.bɚ.dʒəˈnɪn.ʃən/ · root 5 · `K AH B ER JH AH N IH N SH AH N` · fold 1 / 200 peers · U 1.892 / 89.500 · B 1.242 / 87.500 · T -2.444 / 9.000 | 85.000 | 0.201128 (different held-out models, folds 3 → 1) | Position 1 · `D AO` 59/45888 → `K AH` 1021/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `k` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 588155434/5739 | `elinnatekents` /i:lˈɪn.ə.tʰɪ.kʰənts/ · root 5 · `IY L IH N AH T IH K AH N T S` · fold 1 / 200 peers · U 1.863 / 82.500 · B 1.236 / 86.000 · T -2.323 / 14.000 | `egecorfifilds` /i:.dʒɛ.kɚˈfɪ.faɪldz/ · root 5 · `IY JH EH K ER F IH F AY L D Z` · fold 1 / 200 peers · U 1.470 / 2.000 · B 1.015 / 0.000 · T -2.970 / 0.500 | -86.000 | -0.220507 | Position 1 · `IY L` 5/45888 → `IY JH` 2/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, coda 1 before `l`, after absent · retry count changed · aspiration events differ |
| 1246218775/8226 | `sessolitenactity` /ˌsɛs.əlˌɪ.tənˈɑkt.ɪ.ti:/ · root 5 · `S EH S AH L IH T AH N AA K T IH T IY` · fold 2 / 14 peers · U 2.224 / 100.000 · B 1.242 / 92.857 · T -2.296 / 28.571 | `wisalleracantity` /ˌwaɪ.sæˌlɛ.rəˈkʰænt.ə.ti:/ · root 5 · `W AY S AE L EH R AH K AE N T AH T IY` · fold 0 / 8 peers · U 1.913 / 12.500 · B 1.100 / 12.500 · T -3.167 / 0.000 | -80.357 | -0.141363 (different held-out models, folds 2 → 0) | Position 1 · `S EH` 317/45888 → `W AY` 98/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `w` · retry count changed · aspiration events differ |
| 343148695/4164 | `vanehutihinel` /ˈvæn.ɛ.hə.tɪ.hən.əl/ · root 6 · `V AE N EH HH AH T IH HH AH N AH L` · fold 1 / 100 peers · U 1.959 / 86.000 · B 1.258 / 80.000 · T -3.853 / 0.000 · rare `EH HH` | `rosheanekecelit` /ˈrəʊ.ʃi:ˌnɛ.ki:ˌsɛ.lɪt/ · root 6 · `R OW SH IY N EH K IY S EH L IH T` · fold 0 / 97 peers · U 1.648 / 3.093 · B 1.031 / 1.031 · T -3.125 / 0.000 | -78.969 | -0.226940 (different held-out models, folds 1 → 0) | Position 1 · `V AE` 80/45888 → `R OW` 125/45888 | Different winning attempts (before 0, after 7) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` · retry count changed · aspiration events differ |
| 1246218775/6510 | `movotitinil` /ˈmɔ.və.tɪt.ən.əl/ · root 5 · `M AO V AH T IH T AH N AH L` · fold 3 / 329 peers · U 1.904 / 99.088 · B 1.195 / 81.459 · T -2.698 / 3.647 · rare `AO V` | `vitizaidosat` /ˈvɪ.tə.zeɪ.dɑ.sət/ · root 5 · `V IH T AH Z EY D AA S AH T` · fold 1 / 376 peers · U 1.740 / 69.947 · B 1.043 / 2.926 · T -3.218 / 1.064 | -78.533 | -0.151585 (different held-out models, folds 3 → 1) | Position 1 · `M AO` 87/45888 → `V IH` 122/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `v` · retry count changed · aspiration events differ |
| 3898123730/3131 | `eddifalikinilan` /ˈɜd.ə.fəlˌɪ.kɪ.nəl.ən/ · root 7 · `ER D AH F AH L IH K IH N AH L AH N` · fold 4 / 43 peers · U 2.004 / 76.744 · B 1.276 / 83.721 · T -3.023 / 0.000 | `ansimagorgozorad` /ˈɑn.səˌmɑ.gɚ.gəʊʒˌɔ.rəd/ · root 7 · `AA N S AH M AA G ER G OW ZH AO R AH D` · fold 1 / 14 peers · U 1.536 / 0.000 · B 1.046 / 7.143 · T -3.379 / 0.000 · rare `ZH AO` | -76.578 | -0.230412 (different held-out models, folds 4 → 1) | Position 1 · `ER D` 0/45888 → `AA N` 44/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɜ`, after `ɑ` · aspiration events differ |
