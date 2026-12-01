# Surface positional UCI comparison

Paired lexicon-default / validation with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `validation-legacy-weighted-integrated` | `645a40ffaa51804f3412bd24067b4009d2944d60` (dirty) · source `3ef41640e0753e21791033e34b65c5472283e948f8d320bc821f5c439c4fb5f1` | `35218dc93ac4fc1ce480d13558a90233f4e699d6e58473f5f0a5874ca3dacd8f` | `legacy-weighted` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `validation-joint-rime-onset-integrated` | `645a40ffaa51804f3412bd24067b4009d2944d60` (dirty) · source `3ef41640e0753e21791033e34b65c5472283e948f8d320bc821f5c439c4fb5f1` | `7c014f144ff043cfc1474cf89a4882a072c3c9b90db13eb7ee93f9efc7e6f991` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `4e16c41c26893d6fc3e61a350ed53000319fadccfe6647fa6a502306adbaa035`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49993 | 49987 | 49987 | 49986/50000 | 0 | 0 | 30243 |
| Before root 1 | 10627 | 10623 | 10617 | 10617 | 10617/10627 | 0 | 0 | 5076 |
| Before root 2 | 26428 | 26425 | 26425 | 26425 | 26424/26428 | 0 | 0 | 16716 |
| Before root 3 | 8788 | 8788 | 8788 | 8788 | 8788/8788 | 0 | 0 | 5492 |
| Before root 4 | 3137 | 3137 | 3137 | 3137 | 3137/3137 | 0 | 0 | 2113 |
| Before root 5+ | 1020 | 1020 | 1020 | 1020 | 1020/1020 | 0 | 0 | 846 |
| Seed 343148695 | 10000 | 9999 | 9997 | 9997 | 9997/10000 | 0 | 0 | 6024 |
| Seed 588155434 | 10000 | 10000 | 9998 | 9999 | 9999/10000 | 0 | 0 | 6081 |
| Seed 3368386746 | 10000 | 9998 | 9997 | 9997 | 9997/10000 | 0 | 0 | 6092 |
| Seed 3898123730 | 10000 | 9999 | 9999 | 9998 | 9998/10000 | 0 | 0 | 5985 |
| Seed 1246218775 | 10000 | 9997 | 9996 | 9996 | 9995/10000 | 0 | 0 | 6061 |

Showing 20 of 49993 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 343148695/0 | `schurnazzes` /ˈskɚnˌæz.ɪz/ | `gridoaks` /ˈgrɪ.dəʊks/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `g` · retry count changed · aspiration events differ |
| 343148695/1 | `megreant` /ˈmi:ˌgri:nt/ | `diprield` /ˈdɪˌpʰri:ld/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · aspiration events differ |
| 343148695/2 | `rebotting` /ˌrɪˈbʌt.ɪŋ/ | `relawling` /ˌrɪˈlɔl.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `l` · retry count changed |
| 343148695/3 | `prelatcer` /ˌpʰri:ˈlɑt.sɚ/ | `precampur` /ˌpʰri:ˈkʰæm.pʰɚ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |
| 343148695/4 | `erepe` /ɪˈri:p/ | `ivern` /ˈɪ.vɚn/ | spelling, IPA, projected phones | Same winning attempt 4 · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɪ` |
| 343148695/5 | `enole` /ˈɛn.əʊl/ | `icheave` /ˈɪ.tʃi:v/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ə` · retry count changed |
| 343148695/6 | `yints` /jaɪnts/ | `coints` /kʰɔɪnts/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 343148695/7 | `mooties` /ˈmut.i:z/ | `lakers` /ˈlɑ.kʰɚz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 7) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `l` · retry count changed · aspiration events differ |
| 343148695/8 | `randesed` /ˈrænd.i:st/ | `surlteled` /ˈsɚl.təld/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · boundary events differ · aspiration events differ |
| 343148695/9 | `itisave` /ˈaɪ.tʰə.səv/ | `oneviff` /ˈʌ.nɪˌvɪf/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `aɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 343148695/10 | `iltcecose` /ɪltˈsɜkˌəʊz/ | `atcolthid` /ˈæt.kʌl.θɪd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed · aspiration events differ |
| 343148695/11 | `slotcume` /ˈslɔt.kum/ | `flimlol` /ˈflɪm.ləl/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 7, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 343148695/12 | `nemsickying` /ˌnɛmsˈɪk.i:.ɪŋ/ | `vicintring` /ˈvɪ.sɪn.tɚ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `v` · retry count changed · hiatus events differ · aspiration events differ |
| 343148695/13 | `vanniludal` /væˌnɪˈlud.əl/ | `recowleechal` /ri:ˌkʰəʊˈli:tʃ.əl/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` · aspiration events differ |
| 343148695/14 | `smevy` /ˈsmɜ.vi:/ | `staca` /ˈstæ.kə/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, onset 2 before `m`, after `t` · retry count changed · aspiration events differ |
| 343148695/15 | `adreled` /ˌæˈdri:ld/ | `ograned` /ˌəʊˈgreɪnd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `əʊ` |
| 343148695/16 | `vumainging` /ˈvum.eɪŋ.ɪŋ/ | `suceting` /sʌˈsi:t.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `s` · retry count changed |
| 343148695/17 | `lenty` /ˈlɛn.ti:/ | `pernty` /ˈpʰɚn.ti:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `p` · retry count changed · aspiration events differ |
| 343148695/18 | `quonmoft` /ˈkʰwɑnˌmʌft/ | `clecshent` /ˈkʰlɛk.ʃənt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 2 before `w`, after `l` · retry count changed · aspiration events differ |
| 343148695/19 | `mistazeap` /ˌmɪsˈtæˌzi:p/ | `missurmit` /ˌmɪsˈsɚ.mɪt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `s` · retry count changed · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 281549 adjacent tokens and after had 282211. Repeats count at every position within a word.

1087 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4152 | 6732 | +2580 | 147.470 | 238.545 |
| `S T` | 2744 | 5223 | +2479 | 97.461 | 185.074 |
| `SH AH` | 433 | 2476 | +2043 | 15.379 | 87.736 |
| `AO R` | 248 | 1427 | +1179 | 8.808 | 50.565 |
| `AH L` | 3534 | 4579 | +1045 | 125.520 | 162.254 |
| `AH K` | 2620 | 1001 | -1619 | 93.057 | 35.470 |
| `AH R` | 1362 | 246 | -1116 | 48.375 | 8.717 |
| `AH T` | 2831 | 2076 | -755 | 100.551 | 73.562 |
| `IH L` | 1957 | 1231 | -726 | 69.508 | 43.620 |
| `R AH` | 2852 | 2136 | -716 | 101.297 | 75.688 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.874 | 27.862 | 12192/49997 | 50000 | 0 | 5 | 49.545 | 40.523 | 8041/49995 | 3.671 | 12.661 | -8.302 |
| 1 | 10627 | 0 | 0 | 57.938 | 55.130 | 675/10627 | 10627 | 0 | 0 | 56.345 | 56.643 | 554/10627 | -1.593 | 1.513 | -1.139 |
| 2 | 26428 | 0 | 0 | 44.419 | 26.304 | 6159/26428 | 26428 | 0 | 0 | 50.714 | 40.767 | 3820/26428 | 6.295 | 14.463 | -8.850 |
| 3 | 8788 | 0 | 0 | 38.241 | 17.072 | 3236/8788 | 8788 | 0 | 0 | 43.236 | 29.318 | 2033/8788 | 4.994 | 12.246 | -13.689 |
| 4 | 3137 | 0 | 0 | 34.083 | 10.500 | 1540/3137 | 3137 | 0 | 0 | 31.016 | 18.280 | 1162/3137 | -3.067 | 7.780 | -12.050 |
| 5+ | 1020 | 0 | 3 | 36.827 | 7.180 | 582/1017 | 1020 | 0 | 5 | 27.158 | 12.500 | 472/1015 | -9.669 | 5.320 | -10.725 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.649 | 29841/49997 (59.69%) | 3608/50000 (7.22%) | 2481/50000 (4.96%) | 1736/50000 (3.47%) | 0.83% to 1.06% (mean 0.89%) per seed | 0.82% to 0.99% (mean 0.91%) per seed |
| Pooled | after | 14.561 | 21568/49995 (43.14%) | 2349/50000 (4.70%) | 3317/50000 (6.63%) | 1951/50000 (3.90%) | 1.01% to 1.22% (mean 1.08%) per seed | 1.25% to 1.60% (mean 1.38%) per seed |
| Seed 343148695 | before | 5.651 | 5989/10000 (59.89%) | 748/10000 (7.48%) | 497/10000 (4.97%) | 360/10000 (3.60%) | 89/10000 (0.89%) | 99/10000 (0.99%) |
| Seed 343148695 | after | 14.460 | 4320/10000 (43.20%) | 448/10000 (4.48%) | 684/10000 (6.84%) | 437/10000 (4.37%) | 112/10000 (1.12%) | 136/10000 (1.36%) |
| Seed 588155434 | before | 5.777 | 5946/10000 (59.46%) | 701/10000 (7.01%) | 506/10000 (5.06%) | 341/10000 (3.41%) | 106/10000 (1.06%) | 97/10000 (0.97%) |
| Seed 588155434 | after | 14.719 | 4296/9999 (42.96%) | 468/10000 (4.68%) | 688/10000 (6.88%) | 402/10000 (4.02%) | 122/10000 (1.22%) | 160/10000 (1.60%) |
| Seed 3368386746 | before | 5.522 | 5957/10000 (59.57%) | 693/10000 (6.93%) | 476/10000 (4.76%) | 338/10000 (3.38%) | 83/10000 (0.83%) | 93/10000 (0.93%) |
| Seed 3368386746 | after | 15.069 | 4264/10000 (42.64%) | 481/10000 (4.81%) | 664/10000 (6.64%) | 364/10000 (3.64%) | 102/10000 (1.02%) | 131/10000 (1.31%) |
| Seed 3898123730 | before | 5.782 | 5939/9999 (59.40%) | 731/10000 (7.31%) | 513/10000 (5.13%) | 347/10000 (3.47%) | 83/10000 (0.83%) | 84/10000 (0.84%) |
| Seed 3898123730 | after | 14.770 | 4326/9998 (43.27%) | 475/10000 (4.75%) | 664/10000 (6.64%) | 381/10000 (3.81%) | 105/10000 (1.05%) | 140/10000 (1.40%) |
| Seed 1246218775 | before | 5.524 | 6010/9998 (60.11%) | 735/10000 (7.35%) | 489/10000 (4.89%) | 350/10000 (3.50%) | 86/10000 (0.86%) | 82/10000 (0.82%) |
| Seed 1246218775 | after | 13.995 | 4362/9998 (43.63%) | 477/10000 (4.77%) | 617/10000 (6.17%) | 367/10000 (3.67%) | 101/10000 (1.01%) | 125/10000 (1.25%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.522 to 5.782 (mean 5.651) | 13.995 to 15.069 (mean 14.602) | 8.470 to 9.547 (mean 8.951) | 8.912 |
| T < 10 | 59.40% to 60.11% (mean 59.69%) | 42.64% to 43.63% (mean 43.14%) | -16.93 to -16.13 (mean -16.55) | -16.55 |
| Rare pair | 6.93% to 7.48% (mean 7.22%) | 4.48% to 4.81% (mean 4.70%) | -3.00 to -2.12 (mean -2.52) | -2.52 |
| Dictionary pronunciation | 4.76% to 5.13% (mean 4.96%) | 6.17% to 6.88% (mean 6.63%) | +1.28 to +1.88 (mean +1.67) | +1.67 |
| Dictionary spelling | 3.38% to 3.60% (mean 3.47%) | 3.64% to 4.37% (mean 3.90%) | +0.17 to +0.77 (mean +0.43) | +0.43 |
| Duplicate spelling | 0.83% to 1.06% (mean 0.89%) | 1.01% to 1.22% (mean 1.08%) | +0.15 to +0.23 (mean +0.19) | — |
| Duplicate IPA | 0.82% to 0.99% (mean 0.91%) | 1.25% to 1.60% (mean 1.38%) | +0.37 to +0.63 (mean +0.47) | — |

245 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 262 | 87 |
| before | `IY NG` | 1 | 178 | 4 |
| before | `L L` | 3 | 118 | 95 |
| before | `F K` | 4 | 115 | 8 |
| before | `OW NG` | 0 | 106 | 0 |
| before | `AH IH` | 1 | 101 | 190 |
| before | `AW K` | 0 | 87 | 3 |
| before | `Y EY` | 4 | 87 | 21 |
| before | `NG AH` | 4 | 81 | 288 |
| before | `AY SH` | 0 | 79 | 6 |
| after | `NG AH` | 4 | 81 | 288 |
| after | `AH IH` | 1 | 101 | 190 |
| after | `ZH M` | 1 | 1 | 171 |
| after | `L L` | 3 | 118 | 95 |
| after | `UH N` | 4 | 262 | 87 |
| after | `NG IY` | 3 | 62 | 82 |
| after | `NG EY` | 1 | 7 | 77 |
| after | `ZH EY` | 0 | 5 | 68 |
| after | `AH ER` | 0 | 35 | 63 |
| after | `ZH IY` | 4 | 12 | 56 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 343148695 | 1.603 | 10000 | 5.919 | 10000 |
| 588155434 | 2.371 | 9999 | 6.447 | 9999 |
| 3368386746 | 1.690 | 10000 | 6.669 | 10000 |
| 3898123730 | 1.316 | 9998 | 6.347 | 9998 |
| 1246218775 | 1.760 | 9998 | 6.201 | 9998 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 2.333 to 5.083 (5 seeds) | 12.184 to 13.460 (5 seeds) | -8.949 to -7.320 (5 seeds) |
| 1 | -4.013 to 0.486 (5 seeds) | -1.009 to 3.947 (5 seeds) | -1.945 to 0.283 (5 seeds) |
| 2 | 4.957 to 8.615 (5 seeds) | 13.522 to 15.311 (5 seeds) | -9.797 to -8.028 (5 seeds) |
| 3 | 1.792 to 7.512 (5 seeds) | 11.054 to 14.530 (5 seeds) | -16.705 to -11.710 (5 seeds) |
| 4 | -6.410 to -1.965 (5 seeds) | 6.187 to 10.844 (5 seeds) | -13.681 to -9.063 (5 seeds) |
| 5+ | -14.386 to -4.744 (5 seeds) | 1.460 to 7.429 (5 seeds) | -13.511 to -3.684 (5 seeds) |

### Seed 343148695

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.277 | 28.011 | 2435/10000 | 10000 | 0 | 0 | 49.378 | 40.210 | 1703/10000 | 4.101 | 12.199 | -7.320 |
| 1 | 2173 | 0 | 0 | 57.273 | 56.418 | 146/2173 | 2173 | 0 | 0 | 56.110 | 56.782 | 128/2173 | -1.163 | 0.364 | -0.828 |
| 2 | 5182 | 0 | 0 | 43.976 | 26.176 | 1205/5182 | 5182 | 0 | 0 | 50.629 | 40.452 | 789/5182 | 6.653 | 14.276 | -8.028 |
| 3 | 1780 | 0 | 0 | 39.491 | 16.944 | 642/1780 | 1780 | 0 | 0 | 41.282 | 28.053 | 424/1780 | 1.792 | 11.109 | -12.247 |
| 4 | 640 | 0 | 0 | 34.909 | 10.522 | 311/640 | 640 | 0 | 0 | 30.646 | 16.709 | 253/640 | -4.263 | 6.187 | -9.063 |
| 5+ | 225 | 0 | 0 | 32.642 | 6.452 | 131/225 | 225 | 0 | 0 | 26.471 | 11.828 | 109/225 | -6.172 | 5.376 | -9.778 |

### Seed 588155434

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.859 | 27.823 | 2438/10000 | 10000 | 0 | 1 | 49.513 | 41.283 | 1574/9999 | 3.654 | 13.460 | -8.638 |
| 1 | 2172 | 0 | 0 | 57.890 | 54.107 | 139/2172 | 2172 | 0 | 0 | 58.376 | 58.054 | 107/2172 | 0.486 | 3.947 | -1.473 |
| 2 | 5347 | 0 | 0 | 44.156 | 26.263 | 1275/5347 | 5347 | 0 | 0 | 50.097 | 39.785 | 773/5347 | 5.941 | 13.522 | -9.388 |
| 3 | 1669 | 0 | 0 | 38.274 | 17.692 | 604/1669 | 1669 | 0 | 0 | 41.575 | 29.358 | 385/1669 | 3.301 | 11.666 | -13.122 |
| 4 | 608 | 0 | 0 | 32.512 | 10.152 | 303/608 | 608 | 0 | 0 | 30.548 | 20.385 | 220/608 | -1.965 | 10.233 | -13.651 |
| 5+ | 204 | 0 | 0 | 40.103 | 7.757 | 117/204 | 204 | 0 | 1 | 33.810 | 14.186 | 89/203 | -6.294 | 6.428 | -13.511 |

### Seed 3368386746

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.315 | 28.282 | 2441/10000 | 10000 | 0 | 0 | 50.398 | 40.466 | 1567/10000 | 5.083 | 12.184 | -8.740 |
| 1 | 2120 | 0 | 0 | 57.964 | 54.600 | 116/2120 | 2120 | 0 | 0 | 55.742 | 55.965 | 122/2120 | -2.222 | 1.365 | 0.283 |
| 2 | 5267 | 0 | 0 | 44.080 | 26.710 | 1244/5267 | 5267 | 0 | 0 | 52.694 | 42.021 | 728/5267 | 8.615 | 15.311 | -9.797 |
| 3 | 1767 | 0 | 0 | 38.091 | 16.853 | 641/1767 | 1767 | 0 | 0 | 45.603 | 31.383 | 380/1767 | 7.512 | 14.530 | -14.771 |
| 4 | 653 | 0 | 0 | 33.273 | 9.693 | 329/653 | 653 | 0 | 0 | 30.481 | 16.489 | 252/653 | -2.792 | 6.797 | -11.792 |
| 5+ | 193 | 0 | 0 | 34.650 | 7.009 | 111/193 | 193 | 0 | 0 | 29.907 | 14.439 | 85/193 | -4.744 | 7.429 | -13.472 |

### Seed 3898123730

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 46.543 | 27.214 | 2444/9999 | 10000 | 0 | 2 | 48.875 | 40.500 | 1549/9998 | 2.333 | 13.286 | -8.949 |
| 1 | 2105 | 0 | 0 | 58.883 | 55.678 | 134/2105 | 2105 | 0 | 0 | 54.869 | 54.670 | 97/2105 | -4.013 | -1.009 | -1.758 |
| 2 | 5331 | 0 | 0 | 45.043 | 25.716 | 1226/5331 | 5331 | 0 | 0 | 50.000 | 40.659 | 761/5331 | 4.957 | 14.943 | -8.723 |
| 3 | 1736 | 0 | 0 | 37.525 | 16.511 | 665/1736 | 1736 | 0 | 0 | 44.336 | 29.757 | 375/1736 | 6.811 | 13.245 | -16.705 |
| 4 | 622 | 0 | 0 | 35.595 | 11.036 | 300/622 | 622 | 0 | 0 | 29.185 | 18.994 | 224/622 | -6.410 | 7.958 | -12.219 |
| 5+ | 206 | 0 | 1 | 37.850 | 7.000 | 119/205 | 206 | 0 | 2 | 25.000 | 13.200 | 92/204 | -12.850 | 6.200 | -12.951 |

### Seed 1246218775

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 46.144 | 27.999 | 2434/9998 | 10000 | 0 | 2 | 49.511 | 40.253 | 1648/9998 | 3.368 | 12.254 | -7.862 |
| 1 | 2057 | 0 | 0 | 57.173 | 54.810 | 140/2057 | 2057 | 0 | 0 | 56.404 | 57.032 | 100/2057 | -0.769 | 2.222 | -1.945 |
| 2 | 5301 | 0 | 0 | 44.882 | 26.862 | 1209/5301 | 5301 | 0 | 0 | 50.591 | 40.909 | 769/5301 | 5.709 | 14.047 | -8.300 |
| 3 | 1836 | 0 | 0 | 38.292 | 17.316 | 684/1836 | 1836 | 0 | 0 | 43.543 | 28.370 | 469/1836 | 5.251 | 11.054 | -11.710 |
| 4 | 614 | 0 | 0 | 35.692 | 10.490 | 297/614 | 614 | 0 | 0 | 33.670 | 21.334 | 213/614 | -2.022 | 10.844 | -13.681 |
| 5+ | 192 | 0 | 2 | 39.286 | 7.941 | 104/190 | 192 | 0 | 2 | 24.900 | 9.401 | 97/190 | -14.386 | 1.460 | -3.684 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 343148695/0 | `schurnazzes` /ˈskɚnˌæz.ɪz/ · root 2 · `S K ER N AE Z IH Z` · fold 4 / 1188 peers · U 1.445 / 50.000 · B 1.029 / 12.963 · T -3.145 / 2.441 | `gridoaks` /ˈgrɪ.dəʊks/ · root 2 · `G R IH D OW K S` · fold 4 / 1471 peers · U 1.317 / 22.638 · B 1.029 / 27.940 · T -2.847 / 8.973 | 14.977 |
| 343148695/1 | `megreant` /ˈmi:ˌgri:nt/ · root 2 · `M IY G R IY N T` · fold 4 / 1471 peers · U 1.368 / 45.071 · B 1.026 / 21.958 · T -3.211 / 2.719 | `diprield` /ˈdɪˌpʰri:ld/ · root 2 · `D IH P R IY L D` · fold 2 / 1367 peers · U 1.400 / 60.571 · B 1.051 / 63.058 · T -2.123 / 66.130 | 41.100 |
| 343148695/2 | `rebotting` /ˌrɪˈbʌt.ɪŋ/ · root 1 · `R IH B AH T IH NG` · fold 0 / 1435 peers · U 1.504 / 93.206 · B 1.085 / 97.038 · T -1.806 / 95.436 · dictionary pronunciation | `relawling` /ˌrɪˈlɔl.ɪŋ/ · root 1 · `R IH L AO L IH NG` · fold 4 / 1471 peers · U 1.422 / 69.545 · B 1.070 / 88.851 · T -2.598 / 18.627 | -8.187 |
| 343148695/3 | `prelatcer` /ˌpʰri:ˈlɑt.sɚ/ · root 2 · `P R IY L AA T S ER` · fold 1 / 1121 peers · U 1.425 / 39.786 · B 1.049 / 40.232 · T -2.936 / 4.282 | `precampur` /ˌpʰri:ˈkʰæm.pʰɚ/ · root 2 · `P R IY K AE M P ER` · fold 0 / 1228 peers · U 1.316 / 7.410 · B 1.037 / 24.674 · T -2.078 / 69.055 | -15.558 |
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
| 1246218775/1 | `sowpern` /ˈsəʊ.pɚn/ · root 2 · `S OW P ER N` · fold 2 / 1396 peers · U 1.310 / 80.946 · B 1.012 / 22.493 · T -3.437 / 2.436 | `hamese` /ˈhæˌmi:z/ · root 2 · `HH AE M IY Z` · fold 3 / 1392 peers · U 1.227 / 35.920 · B 1.015 / 32.328 · T -2.491 / 37.787 | 9.835 |
| 1246218775/2 | `bulzepang` /ˈbʊl.zəˌpʰɑŋ/ · root 3 · `B UH L Z AH P AA NG` · fold 1 / 1121 peers · U 1.342 / 10.080 · B 1.013 / 1.070 · T -4.462 / 0.000 | `potecter` /ˈpʰəʊ.tɪkˌtʰɛr/ · root 3 · `P OW T IH K T EH R` · fold 3 / 1203 peers · U 1.388 / 23.774 · B 1.033 / 17.872 · T -3.040 / 2.494 | 16.802 |
| 1246218775/3 | `hatonds` /ˈhɑˌtɔndz/ · root 2 · `HH AA T AO N D Z` · fold 3 / 1430 peers · U 1.361 / 42.098 · B 1.023 / 20.210 · T -3.065 / 5.105 | `misixt` /ˈmɪ.sɪkst/ · root 2 · `M IH S IH K S T` · fold 4 / 1471 peers · U 1.501 / 91.910 · B 1.069 / 88.307 · T -2.061 / 72.468 | 68.097 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 1246218775/4633 | `coon` /kʰʊn/ · root 1 · `K UH N` · fold 3 / 431 peers · U 1.188 / 86.079 · B 1.000 / 0.928 · T -4.376 / 1.392 · rare `UH N` · dictionary spelling | `reep` /ri:p/ · root 1 · `R IY P` · fold 3 / 431 peers · U 1.152 / 60.905 · B 1.025 / 97.564 · T -2.473 / 81.555 · dictionary pronunciation | 96.636 | 0.024473 | Position 1 · `K UH` 19/45888 → `R IY` 965/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `r` · retry count changed · aspiration events differ |
| 3898123730/289 | `roch` /rɔtʃ/ · root 1 · `R AO CH` · fold 0 / 447 peers · U 1.105 / 21.924 · B 1.000 / 2.013 · T -4.817 / 0.447 · rare `AO CH` | `soll` /sʌl/ · root 1 · `S AH L` · fold 4 / 394 peers · U 1.257 / 99.492 · B 1.022 / 97.208 · T -1.829 / 99.746 | 95.195 | 0.021406 (different held-out models, folds 0 → 4) | Position 1 · `R AO` 20/45888 → `S AH` 528/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` |
| 1246218775/1142 | `hoogs` /hʊgz/ · root 1 · `HH UH G Z` · fold 4 / 920 peers · U 1.088 / 2.826 · B 1.002 / 2.391 · T -3.836 / 2.174 | `ricks` /rɪks/ · root 1 · `R IH K S` · fold 3 / 1005 peers · U 1.285 / 95.174 · B 1.032 / 96.070 · T -1.733 / 99.353 · dictionary pronunciation · dictionary spelling | 93.678 | 0.029683 (different held-out models, folds 4 → 3) | Position 1 · `HH UH` 25/45888 → `R IH` 635/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `h`, after `r` |
| 3898123730/9379 | `hinged` /hɜŋd/ · root 1 · `HH ER NG D` · fold 4 / 920 peers · U 1.127 / 11.413 · B 1.002 / 2.283 · T -3.441 / 4.783 · rare `ER NG` · dictionary spelling | `coused` /kʰaʊst/ · root 1 · `K AW S T` · fold 3 / 1005 peers · U 1.269 / 91.045 · B 1.029 / 94.428 · T -3.062 / 12.537 | 92.145 | 0.027167 (different held-out models, folds 4 → 3) | Position 1 · `HH ER` 62/45888 → `K AW` 110/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `k` · retry count changed · aspiration events differ |
| 3368386746/5690 | `ya` /jeɪ/ · root 1 · `Y EY` · fold 2 / 55 peers · U 1.035 / 22.727 · B 1.000 / 4.545 · T -5.582 / 4.545 · rare `Y EY` · dictionary pronunciation · dictionary spelling | `mye` /maɪ/ · root 1 · `M AY` · fold 3 / 65 peers · U 1.087 / 68.462 · B 1.003 / 96.154 · T -4.465 / 10.000 · dictionary pronunciation | 91.608 | 0.002899 (different held-out models, folds 2 → 3) | Position 1 · `Y EY` 2/45888 → `M AY` 134/45888 | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, onset 1 before `j`, after `m` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3898123730/1887 | `kessed` /kʰɛst/ · root 1 · `K EH S T` · fold 4 / 920 peers · U 1.325 / 99.348 · B 1.032 / 97.391 · T -2.541 / 44.022 | `cufed` /kʰuvd/ · root 1 · `K UW V D` · fold 2 / 976 peers · U 1.182 / 40.881 · B 1.002 / 1.434 · T -3.195 / 9.119 | -95.957 | -0.030429 (different held-out models, folds 4 → 2) | Position 1 · `K EH` 70/45888 → `K UW` 41/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `u` · retry count changed · aspiration events differ |
| 3898123730/7130 | `ean` /ɛn/ · root 1 · `EH N` · fold 1 / 73 peers · U 1.091 / 79.452 · B 1.007 / 98.630 · T -2.846 / 89.041 · dictionary pronunciation | `urk` /ɚk/ · root 1 · `ER K` · fold 3 / 65 peers · U 1.032 / 31.538 · B 1.000 / 3.077 · T -3.872 / 19.231 · dictionary pronunciation | -95.553 | -0.006579 (different held-out models, folds 1 → 3) | Position 1 · `EH N` 316/45888 → `ER K` 4/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɚ` |
| 3368386746/4968 | `rick` /rɪk/ · root 1 · `R IH K` · fold 2 / 414 peers · U 1.228 / 94.807 · B 1.022 / 96.256 · T -1.879 / 99.396 · dictionary pronunciation · dictionary spelling | `coid` /kʰɔɪd/ · root 1 · `K OY D` · fold 3 / 431 peers · U 1.134 / 46.172 · B 1.000 / 0.928 · T -3.513 / 9.049 | -95.328 | -0.021809 (different held-out models, folds 2 → 3) | Position 1 · `R IH` 635/45888 → `K OY` 15/45888 | Different winning attempts (before 1, after 3) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 343148695/8452 | `dished` /dɪʃt/ · root 1 · `D IH SH T` · fold 3 / 1005 peers · U 1.265 / 90.100 · B 1.032 / 96.269 · T -1.921 / 96.169 · dictionary pronunciation · dictionary spelling | `joised` /dʒɔɪzd/ · root 1 · `JH OY Z D` · fold 0 / 930 peers · U 1.084 / 2.151 · B 1.002 / 1.828 · T -2.818 / 23.871 | -94.441 | -0.030152 (different held-out models, folds 3 → 0) | Position 1 · `D IH` 1369/45888 → `JH OY` 21/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `dʒ` |
| 343148695/9919 | `ries` /ri:z/ · root 1 · `R IY Z` · fold 2 / 414 peers · U 1.134 / 48.309 · B 1.023 / 96.860 · T -1.703 / 99.517 | `choys` /tʃɔɪz/ · root 1 · `CH OY Z` · fold 1 / 401 peers · U 1.034 / 0.748 · B 1.000 / 2.494 · T -3.608 / 7.731 · rare `CH OY` | -94.366 | -0.022141 (different held-out models, folds 2 → 1) | Position 1 · `R IY` 965/45888 → `CH OY` 4/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `tʃ` · retry count changed |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3368386746/9434 | `turevoum` /ˈtʰurˌvaʊm/ · root 2 · `T UW R V AW M` · fold 4 / 1540 peers · U 1.178 / 2.987 · B 1.002 / 0.065 · T -4.625 / 0.000 · rare `AW M` | `tanton` /ˈtʰænˌtʰʌn/ · root 2 · `T AE N T AH N` · fold 4 / 1540 peers · U 1.468 / 98.377 · B 1.075 / 99.221 · T -2.018 / 80.649 | 99.156 | 0.073103 | Position 1 · `T UW` 68/45888 → `T AE` 172/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `æ` · aspiration events differ |
| 588155434/4027 | `orlgobe` /ˈɔrl.gəʊb/ · root 2 · `AO R L G OW B` · fold 1 / 1541 peers · U 1.202 / 4.478 · B 1.004 / 0.519 · T -4.787 / 0.000 | `intras` /ˈɪn.trəs/ · root 2 · `IH N T R AH S` · fold 0 / 1543 peers · U 1.414 / 90.408 · B 1.079 / 99.222 · T -1.720 / 98.121 | 98.703 | 0.074773 (different held-out models, folds 1 → 0) | Position 1 · `AO R` 132/45888 → `IH N` 1425/45888 | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `ɪ` · retry count changed · aspiration events differ |
| 3898123730/5852 | `amwar` /ˈɑm.wɚ/ · root 2 · `AA M W ER` · fold 2 / 976 peers · U 1.100 / 4.508 · B 1.001 / 0.512 · T -4.320 / 0.717 | `insor` /ˈɪn.sɚ/ · root 2 · `IH N S ER` · fold 0 / 930 peers · U 1.276 / 93.011 · B 1.042 / 99.140 · T -2.000 / 93.118 | 98.627 | 0.040386 (different held-out models, folds 2 → 0) | Position 1 · `AA M` 17/45888 → `IH N` 1425/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ɪ` |
| 3368386746/2300 | `edder` /ˈɜd.ɚ/ · root 2 · `ER D ER` · fold 3 / 431 peers · U 1.029 / 0.696 · B 1.000 / 0.232 · T -4.509 / 0.464 | `inor` /ɪˈnɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation | 98.626 | 0.032668 (different held-out models, folds 3 → 4) | Position 1 · `ER D` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 14, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɜ`, after `æ` · retry count changed |
| 3368386746/371 | `donloub` /ˈdɔnˌlaʊb/ · root 2 · `D AO N L AW B` · fold 4 / 1540 peers · U 1.239 / 14.351 · B 1.004 / 0.325 · T -4.400 / 0.065 | `pintal` /ˈpʰɪn.tʰəl/ · root 2 · `P IH N T AH L` · fold 0 / 1543 peers · U 1.534 / 99.870 · B 1.075 / 98.704 · T -2.049 / 79.456 | 98.379 | 0.071150 (different held-out models, folds 4 → 0) | Position 1 · `D AO` 59/45888 → `P IH` 200/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `p` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3898123730/6921 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `izer` /ˈɪ.zɚ/ · root 2 · `IH Z ER` · fold 0 / 447 peers · U 1.077 / 10.067 · B 1.000 / 0.447 · T -3.790 / 5.593 | -99.329 | -0.035032 | Position 1 · `IH N` 1425/45888 → `IH Z` 3/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, coda 1 before `n`, after absent |
| 343148695/1177 | `rattal` /ˈræt.əl/ · root 2 · `R AE T AH L` · fold 1 / 1389 peers · U 1.381 / 96.868 · B 1.052 / 97.084 · T -1.995 / 88.301 · dictionary pronunciation | `foubap` /ˈfaʊˌbæp/ · root 2 · `F AW B AE P` · fold 2 / 1396 peers · U 1.121 / 1.146 · B 1.003 / 0.430 · T -4.002 / 0.788 | -96.654 | -0.049104 (different held-out models, folds 1 → 2) | Position 1 · `R AE` 207/45888 → `F AW` 21/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `f` · retry count changed |
| 3368386746/122 | `inners` /ˈɪn.ɚz/ · root 2 · `IH N ER Z` · fold 2 / 976 peers · U 1.167 / 30.430 · B 1.034 / 97.439 · T -1.813 / 98.566 | `achays` /ˈæˌtʃeɪz/ · root 2 · `AE CH EY Z` · fold 1 / 998 peers · U 1.065 / 0.902 · B 1.001 / 0.802 · T -5.349 / 0.000 | -96.637 | -0.032288 (different held-out models, folds 2 → 1) | Position 1 · `IH N` 1425/45888 → `AE CH` 0/45888 | Different winning attempts (before 14, after 12) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed |
| 343148695/3782 | `tallal` /ˈtʰæl.əl/ · root 2 · `T AE L AH L` · fold 0 / 1430 peers · U 1.364 / 95.105 · B 1.053 / 98.322 · T -2.549 / 32.308 | `houzeat` /ˈhaʊ.zi:t/ · root 2 · `HH AW Z IY T` · fold 0 / 1430 peers · U 1.178 / 10.000 · B 1.004 / 2.587 · T -3.599 / 2.308 | -95.734 | -0.048136 | Position 1 · `T AE` 172/45888 → `HH AW` 37/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `h` · retry count changed · aspiration events differ |
| 3898123730/7667 | `censan` /ˈsɛn.sən/ · root 2 · `S EH N S AH N` · fold 1 / 1541 peers · U 1.505 / 99.805 · B 1.067 / 96.690 · T -1.988 / 84.945 | `moazworb` /ˈməʊʒ.wɚb/ · root 2 · `M OW ZH W ER B` · fold 2 / 1504 peers · U 1.154 / 1.130 · B 1.005 / 1.130 · T -4.885 / 0.066 | -95.560 | -0.061391 (different held-out models, folds 1 → 2) | Position 1 · `S EH` 317/45888 → `M OW` 105/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `m` · retry count changed |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 1246218775/2136 | `yapsubsanks` /ˈjæp.səbˌsɑŋks/ · root 3 · `Y AE P S AH B S AA NG K S` · fold 3 / 329 peers · U 1.512 / 4.863 · B 1.023 / 0.000 · T -3.163 / 0.912 | `mumpenshents` /ˈmʌm.pʰən.ʃənts/ · root 3 · `M AH M P AH N SH AH N T S` · fold 4 / 374 peers · U 1.828 / 93.583 · B 1.238 / 98.930 · T -2.100 / 44.385 | 98.930 | 0.214628 (different held-out models, folds 3 → 4) | Position 1 · `Y AE` 11/45888 → `M AH` 355/45888 | Different winning attempts (before 8, after 4) · `engineDraws` (after), syllable 1, onset 1 before `j`, after `m` · retry count changed · aspiration events differ |
| 343148695/7835 | `vohiram` /ˈvɔ.hɪˌræm/ · root 3 · `V AO HH IH R AE M` · fold 2 / 1367 peers · U 1.192 / 0.951 · B 1.007 / 0.658 · T -3.535 / 0.512 · rare `AO HH` | `rallonal` /ˈræ.lə.nəl/ · root 3 · `R AE L AH N AH L` · fold 3 / 1430 peers · U 1.557 / 98.881 · B 1.096 / 99.510 · T -2.420 / 33.427 | 98.852 | 0.088987 (different held-out models, folds 2 → 3) | Position 1 · `V AO` 9/45888 → `R AE` 207/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` |
| 3368386746/9818 | `smeggapud` /ˈsmɛg.ə.pʰʊd/ · root 3 · `S M EH G AH P UH D` · fold 1 / 1121 peers · U 1.348 / 11.597 · B 1.010 / 0.446 · T -3.148 / 1.873 | `cressanen` /ˈkʰrɛ.sə.nən/ · root 3 · `K R EH S AH N AH N` · fold 4 / 1188 peers · U 1.638 / 98.906 · B 1.123 / 99.074 · T -2.212 / 48.401 | 98.628 | 0.113273 (different held-out models, folds 1 → 4) | Position 1 · `S M` 104/45888 → `K R` 444/45888 | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 588155434/729 | `elwireler` /ˈɛl.wə.ri:l.ɚ/ · root 3 · `EH L W AH R IY L ER` · fold 1 / 1121 peers · U 1.364 / 16.860 · B 1.011 / 0.803 · T -3.961 / 0.000 | `intotaner` /ˈɪn.tʰə.tən.ɚ/ · root 3 · `IH N T AH T AH N ER` · fold 0 / 1228 peers · U 1.598 / 96.091 · B 1.121 / 99.267 · T -2.298 / 40.309 | 98.464 | 0.109090 (different held-out models, folds 1 → 0) | Position 1 · `EH L` 53/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɪ` · aspiration events differ |
| 343148695/4762 | `ordernlote` /ərdˈɚn.ləʊt/ · root 3 · `AH R D ER N L OW T` · fold 4 / 1188 peers · U 1.485 / 65.657 · B 1.011 / 1.010 · T -3.812 / 0.253 | `intorcran` /ɪnˈtʰɚ.kʰrən/ · root 3 · `IH N T ER K R AH N` · fold 1 / 1121 peers · U 1.517 / 78.591 · B 1.122 / 99.108 · T -2.225 / 47.458 | 98.098 | 0.111178 (different held-out models, folds 4 → 1) | Position 1 · `AH R` 2/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `ɛ` · retry count changed · aspiration events differ |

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
| 1246218775/5222 | `cifecripirm` /ˈsaɪ.fəˌkrɪ.pʰaɪrm/ · root 4 · `S AY F AH K R IH P AY R M` · fold 0 / 353 peers · U 1.484 / 4.533 · B 1.023 / 0.000 · T -3.008 / 0.567 | `direeptingant` /dɪˈri:p.tʰɪŋ.ənt/ · root 4 · `D IH R IY P T IH NG AH N T` · fold 4 / 374 peers · U 1.855 / 96.257 · B 1.239 / 98.930 · T -2.916 / 0.535 · rare `NG AH` | 98.930 | 0.215759 (different held-out models, folds 0 → 4) | Position 1 · `S AY` 162/45888 → `D IH` 1369/45888 | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `d` · retry count changed · aspiration events differ |
| 588155434/3488 | `datoolerneek` /ˈdeɪˌtʰu.lɚ.ni:k/ · root 4 · `D EY T UW L ER N IY K` · fold 3 / 889 peers · U 1.405 / 9.449 · B 1.011 / 0.225 · T -3.578 / 0.337 | `jigenalan` /ˈdʒaɪ.gə.nə.lən/ · root 4 · `JH AY G AH N AH L AH N` · fold 4 / 906 peers · U 1.635 / 89.294 · B 1.160 / 98.565 · T -2.670 / 7.064 | 98.340 | 0.149099 (different held-out models, folds 3 → 4) | Position 1 · `D EY` 56/45888 → `JH AY` 20/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `dʒ` · aspiration events differ |
| 343148695/9791 | `uclimliren` /ˈʌ.klɪmˌlɪ.rɛn/ · root 4 · `AH K L IH M L IH R EH N` · fold 3 / 607 peers · U 1.508 / 15.815 · B 1.028 / 1.977 · T -3.570 / 0.329 | `agrentenen` /ˈɑ.grən.tə.nən/ · root 4 · `AA G R AH N T AH N AH N` · fold 3 / 607 peers · U 1.782 / 97.364 · B 1.219 / 99.835 · T -2.453 / 13.344 | 97.858 | 0.191223 | Position 1 · `AH K` 134/45888 → `AA G` 4/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `ɑ` · aspiration events differ |
| 588155434/1502 | `racklenliked` /ˈrɑk.lɛn.lɪ.kɛd/ · root 4 · `R AA K L EH N L IH K EH D` · fold 0 / 353 peers · U 1.536 / 9.632 · B 1.043 / 1.983 · T -3.840 / 0.000 | `simepintanan` /ˈsaɪm.pən.tə.nən/ · root 4 · `S AY M P AH N T AH N AH N` · fold 0 / 353 peers · U 1.967 / 99.717 · B 1.255 / 99.150 · T -2.639 / 3.683 | 97.167 | 0.211810 | Position 1 · `R AA` 47/45888 → `S AY` 162/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · aspiration events differ |
| 588155434/3354 | `utamsewsrip` /ˈu.təmˌsus.rɪp/ · root 4 · `UW T AH M S UW S R IH P` · fold 2 / 578 peers · U 1.348 / 1.384 · B 1.013 / 0.000 · T -3.663 / 0.000 | `eriektansan` /ˈɛˌri:k.tən.ʃən/ · root 4 · `EH R IY K T AH N SH AH N` · fold 0 / 546 peers · U 1.683 / 78.388 · B 1.195 / 97.070 · T -2.242 / 32.784 | 97.070 | 0.182799 (different held-out models, folds 2 → 0) | Position 1 · `UW T` 1/45888 → `EH R` 108/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `u`, after `ɛ` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 588155434/8497 | `anickelont` /ˈeɪn.ə.kʰə.lʌnt/ · root 4 · `EY N AH K AH L AH N T` · fold 3 / 889 peers · U 1.637 / 87.514 · B 1.139 / 94.938 · T -2.751 / 4.499 | `alelliveenth` /ˈæ.lɪˌlɪ.vi:nθ/ · root 4 · `AE L IH L IH V IY N TH` · fold 1 / 846 peers · U 1.338 / 2.128 · B 1.019 / 1.773 · T -3.126 / 1.418 | -93.165 | -0.119403 (different held-out models, folds 3 → 1) | Position 1 · `EY N` 7/45888 → `AE L` 94/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `æ` · aspiration events differ |
| 588155434/8455 | `acidilan` /ˈæs.ɪ.də.lən/ · root 4 · `AE S IH D AH L AH N` · fold 0 / 1228 peers · U 1.487 / 68.160 · B 1.107 / 97.068 · T -2.630 / 13.274 | `iraisenil` /ɪˈreɪ.ʃi:.nɪl/ · root 4 · `IH R EY SH IY N IH L` · fold 1 / 1121 peers · U 1.406 / 31.401 · B 1.021 / 5.442 · T -3.313 / 0.624 | -91.627 | -0.086596 (different held-out models, folds 0 → 1) | Position 1 · `AE S` 62/45888 → `IH R` 102/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɛ` · retry count changed |
| 588155434/4018 | `abaikining` /əˈbeɪk.ə.nɪŋ/ · root 4 · `AH B EY K AH N IH NG` · fold 2 / 1236 peers · U 1.429 / 41.181 · B 1.094 / 90.696 · T -2.275 / 41.667 | `ingaibamage` /ɪŋˈeɪ.bæ.mədʒ/ · root 4 · `IH NG EY B AE M AH JH` · fold 1 / 1121 peers · U 1.256 / 1.249 · B 1.017 / 2.230 · T -4.082 / 0.000 · rare `NG EY` | -88.466 | -0.077224 (different held-out models, folds 2 → 1) | Position 1 · `AH B` 191/45888 → `IH NG` 28/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed |
| 1246218775/842 | `reckoltiran` /ˈrɛk.əltˌɪr.ən/ · root 4 · `R EH K AH L T IH R AH N` · fold 3 / 607 peers · U 1.789 / 98.023 · B 1.175 / 93.410 · T -2.342 / 19.769 | `supnowborout` /ˌsʌpˈnəʊ.bɔ.rət/ · root 4 · `S AH P N OW B AO R AH T` · fold 0 / 546 peers · U 1.564 / 30.952 · B 1.041 / 5.495 · T -2.820 / 1.648 | -87.916 | -0.134033 (different held-out models, folds 3 → 0) | Position 1 · `R EH` 400/45888 → `S AH` 528/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · retry count changed |
| 3898123730/2671 | `ozuckilan` /ˌɔˈzʌ.kʰə.lən/ · root 4 · `AO Z AH K AH L AH N` · fold 4 / 1188 peers · U 1.467 / 59.175 · B 1.105 / 95.202 · T -2.970 / 4.209 | `appisilide` /əˈpʰɪˌsɪ.laɪd/ · root 4 · `AH P IH S IH L AY D` · fold 2 / 1236 peers · U 1.357 / 16.019 · B 1.025 / 9.385 · T -2.777 / 6.634 | -85.817 | -0.079210 (different held-out models, folds 4 → 2) | Position 1 · `AO Z` 1/45888 → `AH P` 244/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `ə` · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 1246218775/2293 | `yopiritereck` /ˌjɔˈpʰɪ.rə.tʰə.rɪk/ · root 5 · `Y AO P IH R AH T AH R IH K` · fold 1 / 376 peers · U 1.632 / 30.851 · B 1.064 / 10.638 · T -3.094 / 1.064 | `coroceninan` /ˌkʰɔˈrʌ.sɪ.nə.nən/ · root 5 · `K AO R AH S IH N AH N AH N` · fold 0 / 353 peers · U 1.969 / 99.717 · B 1.245 / 98.300 · T -2.340 / 16.714 | 87.662 | 0.181507 (different held-out models, folds 1 → 0) | Position 1 · `Y AO` 8/45888 → `K AO` 191/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 343148695/6511 | `sovemidlickils` /sʌˌvɛ.mədˈlɪk.ɪlz/ · root 5 · `S AH V EH M AH D L IH K IH L Z` · fold 2 / 100 peers · U 1.880 / 68.000 · B 1.064 / 3.000 · T -3.136 / 1.000 | `ratanfinnermans` /ˌræ.tən.fəˈnɚ.mənz/ · root 5 · `R AE T AH N F AH N ER M AH N Z` · fold 1 / 100 peers · U 1.975 / 91.000 · B 1.280 / 90.000 · T -2.402 / 6.000 | 87.000 | 0.216183 (different held-out models, folds 2 → 1) | Position 1 · `S AH` 528/45888 → `R AE` 207/45888 | Different winning attempts (before 1, after 5) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `r` · retry count changed · boundary events differ · aspiration events differ |
| 3368386746/6727 | `ecukigickeen` /ˈɛ.kʰʊ.kɪ.gɪk.i:n/ · root 5 · `EH K UH K IH G IH K IY N` · fold 4 / 556 peers · U 1.442 / 4.676 · B 1.024 / 0.899 · T -3.979 / 0.000 | `icoralunan` /ˈɪˌkʰɔ.rə.lu.nən/ · root 5 · `IH K AO R AH L UW N AH N` · fold 2 / 578 peers · U 1.638 / 61.765 · B 1.157 / 86.851 · T -2.609 / 7.958 | 85.952 | 0.132855 (different held-out models, folds 4 → 2) | Position 1 · `EH K` 234/45888 → `IH K` 244/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ə` · retry count changed · aspiration events differ |
| 343148695/8661 | `donilsagisare` /ˈdɔ.nɪl.sə.gə.seɪr/ · root 5 · `D AO N IH L S AH G AH S EY R` · fold 3 / 200 peers · U 1.715 / 30.500 · B 1.041 / 2.500 · T -3.812 / 0.000 | `cabirjoninsan` /kʰə.bɚ.dʒəˈnɪn.ʃən/ · root 5 · `K AH B ER JH AH N IH N SH AH N` · fold 1 / 200 peers · U 1.892 / 89.500 · B 1.242 / 87.500 · T -2.444 / 9.000 | 85.000 | 0.201128 (different held-out models, folds 3 → 1) | Position 1 · `D AO` 59/45888 → `K AH` 1021/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `k` · retry count changed · aspiration events differ |
| 343148695/9422 | `achilicoled` /ətʃ.əlˈɪ.kɔl.əd/ · root 5 · `AH CH AH L IH K AO L AH D` · fold 0 / 546 peers · U 1.479 / 10.073 · B 1.033 / 2.930 · T -3.031 / 1.282 | `itoforteshan` /ˈɪ.tʰə.fɚ.tɪ.ʃən/ · root 5 · `IH T AH F ER T IH SH AH N` · fold 4 / 556 peers · U 1.626 / 57.554 · B 1.159 / 87.770 · T -2.394 / 14.748 | 84.839 | 0.126440 (different held-out models, folds 0 → 4) | Position 1 · `AH CH` 9/45888 → `IH T` 14/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 1246218775/8226 | `sessolitenactity` /ˌsɛs.əlˌɪ.tənˈɑkt.ɪ.ti:/ · root 5 · `S EH S AH L IH T AH N AA K T IH T IY` · fold 2 / 14 peers · U 2.224 / 100.000 · B 1.242 / 92.857 · T -2.296 / 28.571 | `wisalleracansity` /ˌwaɪ.sæˌlɛ.rəˈkʰæns.ə.ti:/ · root 5 · `W AY S AE L EH R AH K AE N S AH T IY` · fold 4 / 16 peers · U 1.925 / 25.000 · B 1.077 / 0.000 · T -3.005 / 0.000 | -92.857 | -0.164528 (different held-out models, folds 2 → 4) | Position 1 · `S EH` 317/45888 → `W AY` 98/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `w` · retry count changed · aspiration events differ |
| 588155434/5739 | `elinnatekents` /i:lˈɪn.ə.tʰɪ.kʰənts/ · root 5 · `IY L IH N AH T IH K AH N T S` · fold 1 / 200 peers · U 1.863 / 82.500 · B 1.236 / 86.000 · T -2.323 / 14.000 | `egecorfifilds` /i:.dʒɛ.kɚˈfɪ.faɪldz/ · root 5 · `IY JH EH K ER F IH F AY L D Z` · fold 1 / 200 peers · U 1.470 / 2.000 · B 1.015 / 0.000 · T -2.970 / 0.500 | -86.000 | -0.220507 | Position 1 · `IY L` 5/45888 → `IY JH` 2/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, coda 1 before `l`, after absent · retry count changed · aspiration events differ |
| 343148695/4164 | `vanehutihinel` /ˈvæn.ɛ.hə.tɪ.hən.əl/ · root 6 · `V AE N EH HH AH T IH HH AH N AH L` · fold 1 / 100 peers · U 1.959 / 86.000 · B 1.258 / 80.000 · T -3.853 / 0.000 · rare `EH HH` | `rosheanekecelit` /ˈrəʊ.ʃi:ˌnɛ.ki:ˌsɛ.lɪt/ · root 6 · `R OW SH IY N EH K IY S EH L IH T` · fold 0 / 97 peers · U 1.648 / 3.093 · B 1.031 / 1.031 · T -3.125 / 0.000 | -78.969 | -0.226940 (different held-out models, folds 1 → 0) | Position 1 · `V AE` 80/45888 → `R OW` 125/45888 | Different winning attempts (before 0, after 7) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` · retry count changed · aspiration events differ |
| 1246218775/6510 | `movotitinil` /ˈmɔ.və.tɪt.ən.əl/ · root 5 · `M AO V AH T IH T AH N AH L` · fold 3 / 329 peers · U 1.904 / 99.088 · B 1.195 / 81.459 · T -2.698 / 3.647 · rare `AO V` | `vitizaidosat` /ˈvɪ.tə.zeɪ.dɑ.sət/ · root 5 · `V IH T AH Z EY D AA S AH T` · fold 1 / 376 peers · U 1.740 / 69.947 · B 1.043 / 2.926 · T -3.218 / 1.064 | -78.533 | -0.151585 (different held-out models, folds 3 → 1) | Position 1 · `M AO` 87/45888 → `V IH` 122/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `v` · retry count changed · aspiration events differ |
| 3898123730/3131 | `eddifalikinilan` /ˈɜd.ə.fəlˌɪ.kɪ.nəl.ən/ · root 7 · `ER D AH F AH L IH K IH N AH L AH N` · fold 4 / 43 peers · U 2.004 / 76.744 · B 1.276 / 83.721 · T -3.023 / 0.000 | `ansimagorgozorad` /ˈɑn.səˌmɑ.gɚ.gəʊʒˌɔ.rəd/ · root 7 · `AA N S AH M AA G ER G OW ZH AO R AH D` · fold 1 / 14 peers · U 1.536 / 0.000 · B 1.046 / 7.143 · T -3.379 / 0.000 · rare `ZH AO` | -76.578 | -0.230412 (different held-out models, folds 4 → 1) | Position 1 · `ER D` 0/45888 → `AA N` 44/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɜ`, after `ɑ` · aspiration events differ |
