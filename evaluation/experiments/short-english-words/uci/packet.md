# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `merge-base-3c791f7cc174` | `3c791f7cc174a843144846ee44f61e9b165ecdc1` (clean) · source `4b4a8e0aa229fdfdb8bb450ed71afe3391838175a26f975f0eabbc81cdaa312f` | `1132000e33d41b8d58730aa79655d117fcc0b2f4dee68ca2bf60c4eac1cfdf3f` | unverified | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `five-letters` | `3c791f7cc174a843144846ee44f61e9b165ecdc1` (dirty) · source `43ae980b92c97566521b3f2bddd8bb5ba717ccfa85a68f1d44ebfc29f5c45faa` | `5cba811803a52bb23b172acee1821f0fe5e56da213f1325579afe4a39b50e429` | unverified | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `3f8db814dbb94350e2dd189dca2be5f54b8849ac609e2d0f58d21a3198ead464`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `da687b83ba8ee44e17a50ad79f8783e02ac1c8388bc458884b99b1e46ac1a06d`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 1642 | 1639 | 1638 | 1638/50000 | 0 | 0 | 1641 |
| Before root 1 | 10710 | 232 | 230 | 229 | 229/10710 | 0 | 0 | 231 |
| Before root 2 | 26554 | 1410 | 1409 | 1409 | 1409/26554 | 0 | 0 | 1410 |
| Before root 3 | 8769 | 0 | 0 | 0 | 0/8769 | 0 | 0 | 0 |
| Before root 4 | 2969 | 0 | 0 | 0 | 0/2969 | 0 | 0 | 0 |
| Before root 5+ | 998 | 0 | 0 | 0 | 0/998 | 0 | 0 | 0 |
| Seed 69212153 | 10000 | 329 | 329 | 328 | 328/10000 | 0 | 0 | 328 |
| Seed 101601885 | 10000 | 328 | 328 | 328 | 328/10000 | 0 | 0 | 328 |
| Seed 3921817393 | 10000 | 326 | 325 | 325 | 325/10000 | 0 | 0 | 326 |
| Seed 3948943232 | 10000 | 359 | 358 | 358 | 358/10000 | 0 | 0 | 359 |
| Seed 2089697863 | 10000 | 300 | 299 | 299 | 299/10000 | 0 | 0 | 300 |

Showing 20 of 1642 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/29 | `thely` /ˈθɛ.li:/ | `gacky` /ˈgæ.kʰi:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 7, after 2) · `engineDraws` (after), syllable 1, onset 1 before `θ`, after `g` · retry count changed · aspiration events differ |
| 69212153/48 | `baggle` /ˈbæ.gəl/ | `pojar` /ˈpʰəʊ.hɑr/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `p` · retry count changed · boundary events differ · hiatus events differ · aspiration events differ |
| 69212153/102 | `souther` /ˈsʌ.ðɚ/ | `keyba` /ˈkʰi:.bə/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/174 | `anotch` /ˈæˌnɑtʃ/ | `asin` /ˈæ.zɪn/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 2, onset 1 before `n`, after `z` · retry count changed |
| 69212153/218 | `mace` /meɪs/ | `hug` /hʌg/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `h` · retry count changed |
| 69212153/310 | `pitie` /ˈpʰɪˌtʰaɪ/ | `belly` /ˈbɛ.li:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `b` · retry count changed · aspiration events differ |
| 69212153/341 | `dewfa` /ˈdu.fɑ/ | `gady` /ˈgæ.di:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `g` · retry count changed |
| 69212153/367 | `pindor` /ˈpʰɪn.dɚ/ | `denzy` /ˈdɪn.zi:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `d` · retry count changed · aspiration events differ |
| 69212153/416 | `oreign` /ˈɔ.rən/ | `elize` /ˈɛˌlaɪz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `ɛ` · retry count changed |
| 69212153/456 | `inney` /ˈɪ.ni:/ | `easee` /ɪˈzi:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 2, onset 1 before `n`, after `z` · retry count changed |
| 69212153/493 | `otoun` /ˈəʊ.taʊn/ | `ocean` /ˈəʊ.ʃən/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 2, onset 1 before `t`, after `ʃ` · retry count changed · aspiration events differ |
| 69212153/494 | `ushist` /ˈʌˌʃɪst/ | `adipt` /ˈæˌdɪpt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `æ` · retry count changed |
| 69212153/497 | `inger` /ˈɪŋ.ɚ/ | `utter` /ˈʌ.tʰɚ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 14, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 69212153/504 | `lencer` /ˈlɛn.sɚ/ | `vably` /ˈvæ.bli:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `v` · retry count changed |
| 69212153/512 | `aphose` /əˈfəʊz/ | `irred` /ˈɪˌrɛd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 69212153/522 | `fie` /fi:/ | `sir` /sɚ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `s` · retry count changed |
| 69212153/530 | `calin` /ˈkʰæ.lən/ | `nagin` /ˈnæ.gən/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `n` · retry count changed · aspiration events differ |
| 69212153/562 | `feeper` /ˈfi:.pʰɚ/ | `fepot` /ˈfi:.pʰəʊ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 2, nucleus 1 before `ɚ`, after `əʊ` · retry count changed · aspiration events differ |
| 69212153/598 | `rhiner` /ˈraɪ.nɚ/ | `cotty` /ˈkʰɑ.ti:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 69212153/607 | `runto` /ˈrʌn.tʰəʊ/ | `cumno` /ˈkʰʌmˌnəʊ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280994 adjacent tokens and after had 280994. Repeats count at every position within a word.

623 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `R IY` | 1861 | 1914 | +53 | 66.229 | 68.115 |
| `T IY` | 1266 | 1317 | +51 | 45.054 | 46.869 |
| `AH L` | 5015 | 5042 | +27 | 178.474 | 179.434 |
| `S IY` | 776 | 800 | +24 | 27.616 | 28.470 |
| `T AH` | 2473 | 2496 | +23 | 88.009 | 88.828 |
| `T ER` | 1871 | 1830 | -41 | 66.585 | 65.126 |
| `D ER` | 680 | 654 | -26 | 24.200 | 23.275 |
| `DH ER` | 174 | 152 | -22 | 6.192 | 5.409 |
| `CH ER` | 293 | 275 | -18 | 10.427 | 9.787 |
| `IH NG` | 5789 | 5771 | -18 | 206.019 | 205.378 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 2 | 47.727 | 43.599 | 6901/49998 | 50000 | 0 | 2 | 47.980 | 43.948 | 6761/49998 | 0.253 | 0.349 | -0.280 |
| 1 | 10710 | 0 | 0 | 50.746 | 54.030 | 697/10710 | 10710 | 0 | 0 | 51.026 | 54.282 | 686/10710 | 0.281 | 0.252 | -0.103 |
| 2 | 26554 | 0 | 0 | 49.694 | 44.181 | 3443/26554 | 26554 | 0 | 0 | 49.932 | 44.597 | 3314/26554 | 0.238 | 0.416 | -0.486 |
| 3 | 8769 | 0 | 0 | 44.367 | 36.710 | 1620/8769 | 8769 | 0 | 0 | 44.367 | 36.710 | 1620/8769 | 0.000 | 0.000 | 0.000 |
| 4 | 2969 | 0 | 0 | 33.273 | 27.698 | 780/2969 | 2969 | 0 | 0 | 33.273 | 27.698 | 780/2969 | 0.000 | 0.000 | 0.000 |
| 5+ | 998 | 0 | 2 | 29.426 | 21.000 | 361/996 | 998 | 0 | 2 | 29.426 | 21.000 | 361/996 | 0.000 | 0.000 | 0.000 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 21.364 | 17346/49998 (34.69%) | 1064/50000 (2.13%) | 3552/50000 (7.10%) | 3141/50000 (6.28%) | 0.86% to 1.19% (mean 1.07%) per seed | 1.03% to 1.31% (mean 1.21%) per seed |
| Pooled | after | 21.686 | 17187/49998 (34.38%) | 1048/50000 (2.10%) | 3552/50000 (7.10%) | 3153/50000 (6.31%) | 0.80% to 1.19% (mean 1.04%) per seed | 0.98% to 1.30% (mean 1.17%) per seed |
| Seed 69212153 | before | 21.748 | 3415/10000 (34.15%) | 204/10000 (2.04%) | 709/10000 (7.09%) | 635/10000 (6.35%) | 118/10000 (1.18%) | 129/10000 (1.29%) |
| Seed 69212153 | after | 22.059 | 3377/10000 (33.77%) | 199/10000 (1.99%) | 714/10000 (7.14%) | 634/10000 (6.34%) | 119/10000 (1.19%) | 126/10000 (1.26%) |
| Seed 101601885 | before | 22.165 | 3395/10000 (33.95%) | 231/10000 (2.31%) | 720/10000 (7.20%) | 615/10000 (6.15%) | 101/10000 (1.01%) | 119/10000 (1.19%) |
| Seed 101601885 | after | 22.276 | 3380/10000 (33.80%) | 227/10000 (2.27%) | 722/10000 (7.22%) | 618/10000 (6.18%) | 95/10000 (0.95%) | 107/10000 (1.07%) |
| Seed 3921817393 | before | 21.181 | 3523/10000 (35.23%) | 229/10000 (2.29%) | 696/10000 (6.96%) | 629/10000 (6.29%) | 119/10000 (1.19%) | 122/10000 (1.22%) |
| Seed 3921817393 | after | 21.651 | 3478/10000 (34.78%) | 224/10000 (2.24%) | 695/10000 (6.95%) | 641/10000 (6.41%) | 114/10000 (1.14%) | 123/10000 (1.23%) |
| Seed 3948943232 | before | 20.341 | 3565/10000 (35.65%) | 204/10000 (2.04%) | 718/10000 (7.18%) | 645/10000 (6.45%) | 113/10000 (1.13%) | 131/10000 (1.31%) |
| Seed 3948943232 | after | 20.558 | 3531/10000 (35.31%) | 204/10000 (2.04%) | 707/10000 (7.07%) | 638/10000 (6.38%) | 110/10000 (1.10%) | 130/10000 (1.30%) |
| Seed 2089697863 | before | 21.242 | 3448/9998 (34.49%) | 196/10000 (1.96%) | 709/10000 (7.09%) | 617/10000 (6.17%) | 86/10000 (0.86%) | 103/10000 (1.03%) |
| Seed 2089697863 | after | 21.610 | 3421/9998 (34.22%) | 194/10000 (1.94%) | 714/10000 (7.14%) | 622/10000 (6.22%) | 80/10000 (0.80%) | 98/10000 (0.98%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 20.341 to 22.165 (mean 21.335) | 20.558 to 22.276 (mean 21.631) | 0.111 to 0.471 (mean 0.296) | 0.322 |
| T < 10 | 33.95% to 35.65% (mean 34.69%) | 33.77% to 35.31% (mean 34.38%) | -0.45 to -0.15 (mean -0.32) | -0.32 |
| Rare pair | 1.96% to 2.31% (mean 2.13%) | 1.94% to 2.27% (mean 2.10%) | -0.05 to 0.00 (mean -0.03) | -0.03 |
| Dictionary pronunciation | 6.96% to 7.20% (mean 7.10%) | 6.95% to 7.22% (mean 7.10%) | -0.11 to +0.05 (mean +0.00) | 0.00 |
| Dictionary spelling | 6.15% to 6.45% (mean 6.28%) | 6.18% to 6.41% (mean 6.31%) | -0.07 to +0.12 (mean +0.02) | +0.02 |
| Duplicate spelling | 0.86% to 1.19% (mean 1.07%) | 0.80% to 1.19% (mean 1.04%) | -0.06 to +0.01 (mean -0.04) | — |
| Duplicate IPA | 1.03% to 1.31% (mean 1.21%) | 0.98% to 1.30% (mean 1.17%) | -0.12 to +0.01 (mean -0.04) | — |

130 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `NG AH` | 4 | 113 | 115 |
| before | `L L` | 3 | 88 | 88 |
| before | `ZH M` | 1 | 69 | 66 |
| before | `EH HH` | 0 | 52 | 51 |
| before | `NG EY` | 1 | 35 | 32 |
| before | `NG IY` | 3 | 30 | 32 |
| before | `Y EY` | 4 | 26 | 25 |
| before | `NG OW` | 2 | 25 | 26 |
| before | `V UW` | 2 | 24 | 24 |
| before | `Y AY` | 1 | 20 | 21 |
| after | `NG AH` | 4 | 113 | 115 |
| after | `L L` | 3 | 88 | 88 |
| after | `ZH M` | 1 | 69 | 66 |
| after | `EH HH` | 0 | 52 | 51 |
| after | `NG EY` | 1 | 35 | 32 |
| after | `NG IY` | 3 | 30 | 32 |
| after | `NG OW` | 2 | 25 | 26 |
| after | `Y EY` | 4 | 26 | 25 |
| after | `V UW` | 2 | 24 | 24 |
| after | `Y AY` | 1 | 20 | 21 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 0.000 | 10000 | 0.000 | 10000 |
| 101601885 | 0.000 | 10000 | 0.000 | 10000 |
| 3921817393 | 0.000 | 10000 | 0.000 | 10000 |
| 3948943232 | 0.000 | 10000 | 0.000 | 10000 |
| 2089697863 | 0.000 | 9998 | 0.000 | 9998 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 0.140 to 0.413 (5 seeds) | 0.245 to 0.403 (5 seeds) | -0.420 to -0.210 (5 seeds) |
| 1 | 0.122 to 0.369 (5 seeds) | 0.170 to 0.604 (5 seeds) | -0.273 to 0.048 (5 seeds) |
| 2 | 0.201 to 0.664 (5 seeds) | 0.296 to 0.635 (5 seeds) | -0.763 to -0.321 (5 seeds) |
| 3 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 4 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 5+ | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.901 | 43.750 | 1405/10000 | 10000 | 0 | 0 | 48.076 | 44.153 | 1384/10000 | 0.175 | 0.403 | -0.210 |
| 1 | 2120 | 0 | 0 | 51.296 | 54.826 | 137/2120 | 2120 | 0 | 0 | 51.498 | 55.014 | 135/2120 | 0.202 | 0.188 | -0.094 |
| 2 | 5337 | 0 | 0 | 50.350 | 44.834 | 706/5337 | 5337 | 0 | 0 | 50.634 | 45.325 | 687/5337 | 0.284 | 0.491 | -0.356 |
| 3 | 1729 | 0 | 0 | 42.760 | 34.175 | 329/1729 | 1729 | 0 | 0 | 42.760 | 34.175 | 329/1729 | 0.000 | 0.000 | 0.000 |
| 4 | 616 | 0 | 0 | 33.429 | 24.669 | 159/616 | 616 | 0 | 0 | 33.429 | 24.669 | 159/616 | 0.000 | 0.000 | 0.000 |
| 5+ | 198 | 0 | 0 | 28.804 | 19.734 | 74/198 | 198 | 0 | 0 | 28.804 | 19.734 | 74/198 | 0.000 | 0.000 | 0.000 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.820 | 43.517 | 1369/10000 | 10000 | 0 | 0 | 47.999 | 43.825 | 1346/10000 | 0.179 | 0.308 | -0.230 |
| 1 | 2195 | 0 | 0 | 49.937 | 54.030 | 151/2195 | 2195 | 0 | 0 | 50.180 | 54.634 | 145/2195 | 0.243 | 0.604 | -0.273 |
| 2 | 5298 | 0 | 0 | 49.652 | 44.048 | 677/5298 | 5298 | 0 | 0 | 49.932 | 44.345 | 660/5298 | 0.280 | 0.296 | -0.321 |
| 3 | 1724 | 0 | 0 | 45.043 | 36.515 | 326/1724 | 1724 | 0 | 0 | 45.043 | 36.515 | 326/1724 | 0.000 | 0.000 | 0.000 |
| 4 | 578 | 0 | 0 | 34.129 | 29.033 | 146/578 | 578 | 0 | 0 | 34.129 | 29.033 | 146/578 | 0.000 | 0.000 | 0.000 |
| 5+ | 205 | 0 | 0 | 28.095 | 21.277 | 69/205 | 205 | 0 | 0 | 28.095 | 21.277 | 69/205 | 0.000 | 0.000 | 0.000 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.629 | 43.358 | 1384/10000 | 10000 | 0 | 0 | 48.042 | 43.604 | 1342/10000 | 0.413 | 0.245 | -0.420 |
| 1 | 2145 | 0 | 0 | 52.398 | 53.881 | 141/2145 | 2145 | 0 | 0 | 52.532 | 54.056 | 139/2145 | 0.135 | 0.175 | -0.093 |
| 2 | 5241 | 0 | 0 | 49.080 | 43.916 | 680/5241 | 5241 | 0 | 0 | 49.744 | 44.260 | 640/5241 | 0.664 | 0.344 | -0.763 |
| 3 | 1792 | 0 | 0 | 44.889 | 38.356 | 316/1792 | 1792 | 0 | 0 | 44.889 | 38.356 | 316/1792 | 0.000 | 0.000 | 0.000 |
| 4 | 613 | 0 | 0 | 31.728 | 27.338 | 164/613 | 613 | 0 | 0 | 31.728 | 27.338 | 164/613 | 0.000 | 0.000 | 0.000 |
| 5+ | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 0.000 | 0.000 | 0.000 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.601 | 43.397 | 1367/10000 | 10000 | 0 | 0 | 47.741 | 43.648 | 1340/10000 | 0.140 | 0.251 | -0.270 |
| 1 | 2096 | 0 | 0 | 50.093 | 53.635 | 126/2096 | 2096 | 0 | 0 | 50.462 | 54.056 | 127/2096 | 0.369 | 0.421 | 0.048 |
| 2 | 5359 | 0 | 0 | 49.556 | 44.042 | 686/5359 | 5359 | 0 | 0 | 49.757 | 44.394 | 658/5359 | 0.201 | 0.352 | -0.522 |
| 3 | 1759 | 0 | 0 | 42.908 | 35.744 | 329/1759 | 1759 | 0 | 0 | 42.908 | 35.744 | 329/1759 | 0.000 | 0.000 | 0.000 |
| 4 | 568 | 0 | 0 | 33.266 | 27.716 | 149/568 | 568 | 0 | 0 | 33.266 | 27.716 | 149/568 | 0.000 | 0.000 | 0.000 |
| 5+ | 218 | 0 | 0 | 30.918 | 25.257 | 77/218 | 218 | 0 | 0 | 30.918 | 25.257 | 77/218 | 0.000 | 0.000 | 0.000 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 47.726 | 44.086 | 1376/9998 | 10000 | 0 | 2 | 47.935 | 44.417 | 1349/9998 | 0.209 | 0.331 | -0.270 |
| 1 | 2154 | 0 | 0 | 49.488 | 53.930 | 142/2154 | 2154 | 0 | 0 | 49.610 | 54.100 | 140/2154 | 0.122 | 0.170 | -0.093 |
| 2 | 5319 | 0 | 0 | 49.545 | 44.336 | 694/5319 | 5319 | 0 | 0 | 49.837 | 44.971 | 669/5319 | 0.292 | 0.635 | -0.470 |
| 3 | 1765 | 0 | 0 | 45.734 | 37.570 | 320/1765 | 1765 | 0 | 0 | 45.734 | 37.570 | 320/1765 | 0.000 | 0.000 | 0.000 |
| 4 | 594 | 0 | 0 | 34.367 | 29.495 | 162/594 | 594 | 0 | 0 | 34.367 | 29.495 | 162/594 | 0.000 | 0.000 | 0.000 |
| 5+ | 168 | 0 | 2 | 37.560 | 19.397 | 58/166 | 168 | 0 | 2 | 37.560 | 19.397 | 58/166 | 0.000 | 0.000 | 0.000 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `homelist` /ˈhʌm.laɪst/ · root 2 · `HH AH M L AY S T` · fold 0 / 1435 peers · U 1.381 / 51.080 · B 1.038 / 43.484 · T -2.741 / 13.868 | `homelist` /ˈhʌm.laɪst/ · root 2 · `HH AH M L AY S T` · fold 0 / 1435 peers · U 1.381 / 51.080 · B 1.038 / 43.484 · T -2.741 / 13.868 | 0.000 |
| 69212153/1 | `eitherses` /ˈaɪ.ðɚs.ɪz/ · root 2 · `AY DH ER S IH Z` · fold 0 / 1543 peers · U 1.203 / 5.962 · B 1.011 / 9.592 · T -3.756 / 1.102 | `eitherses` /ˈaɪ.ðɚs.ɪz/ · root 2 · `AY DH ER S IH Z` · fold 0 / 1543 peers · U 1.203 / 5.962 · B 1.011 / 9.592 · T -3.756 / 1.102 | 0.000 |
| 69212153/2 | `coline` /kʰəˈlaɪn/ · root 2 · `K AH L AY N` · fold 3 / 1392 peers · U 1.319 / 85.776 · B 1.036 / 84.195 · T -1.876 / 95.402 | `coline` /kʰəˈlaɪn/ · root 2 · `K AH L AY N` · fold 3 / 1392 peers · U 1.319 / 85.776 · B 1.036 / 84.195 · T -1.876 / 95.402 | 0.000 |
| 69212153/3 | `midyeing` /ˈmɪˌdaɪ.ɪŋ/ · root 2 · `M IH D AY IH NG` · fold 3 / 1578 peers · U 1.315 / 50.063 · B 1.046 / 75.222 · T -2.407 / 38.150 | `midyeing` /ˈmɪˌdaɪ.ɪŋ/ · root 2 · `M IH D AY IH NG` · fold 3 / 1578 peers · U 1.315 / 50.063 · B 1.046 / 75.222 · T -2.407 / 38.150 | 0.000 |
| 101601885/0 | `insquared` /ˌɪnˈskwɛrd/ · root 1 · `IH N S K W EH R D` · fold 1 / 1121 peers · U 1.360 / 15.433 · B 1.057 / 50.847 · T -2.226 / 47.279 | `insquared` /ˌɪnˈskwɛrd/ · root 1 · `IH N S K W EH R D` · fold 1 / 1121 peers · U 1.360 / 15.433 · B 1.057 / 50.847 · T -2.226 / 47.279 | 0.000 |
| 101601885/1 | `veaders` /ˈvi:.dɚz/ · root 2 · `V IY D ER Z` · fold 4 / 1376 peers · U 1.209 / 22.529 · B 1.020 / 49.128 · T -2.594 / 30.741 | `veaders` /ˈvi:.dɚz/ · root 2 · `V IY D ER Z` · fold 4 / 1376 peers · U 1.209 / 22.529 · B 1.020 / 49.128 · T -2.594 / 30.741 | 0.000 |
| 101601885/2 | `oneratimid` /ˌɑ.nɪ.rəˈti:.məd/ · root 5 · `AA N IH R AH T IY M AH D` · fold 4 / 556 peers · U 1.597 / 48.022 · B 1.052 / 13.849 · T -2.683 / 4.317 | `oneratimid` /ˌɑ.nɪ.rəˈti:.məd/ · root 5 · `AA N IH R AH T IY M AH D` · fold 4 / 556 peers · U 1.597 / 48.022 · B 1.052 / 13.849 · T -2.683 / 4.317 | 0.000 |
| 101601885/3 | `miscranded` /ˈmɪˌskrænd.əd/ · root 2 · `M IH S K R AE N D AH D` · fold 3 / 607 peers · U 1.640 / 65.898 · B 1.070 / 25.371 · T -1.867 / 81.713 | `miscranded` /ˈmɪˌskrænd.əd/ · root 2 · `M IH S K R AE N D AH D` · fold 3 / 607 peers · U 1.640 / 65.898 · B 1.070 / 25.371 · T -1.867 / 81.713 | 0.000 |
| 3921817393/0 | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/1 | `preburgelest` /ˌpʰri:ˈbɚ.dʒəl.ɪst/ · root 2 · `P R IY B ER JH AH L IH S T` · fold 1 / 376 peers · U 1.698 / 56.383 · B 1.095 / 29.521 · T -2.653 / 2.926 | `preburgelest` /ˌpʰri:ˈbɚ.dʒəl.ɪst/ · root 2 · `P R IY B ER JH AH L IH S T` · fold 1 / 376 peers · U 1.698 / 56.383 · B 1.095 / 29.521 · T -2.653 / 2.926 | 0.000 |
| 3921817393/2 | `smash` /smæʃ/ · root 1 · `S M AE SH` · fold 3 / 1005 peers · U 1.167 / 27.711 · B 1.005 / 15.075 · T -2.862 / 21.144 · dictionary pronunciation · dictionary spelling | `smash` /smæʃ/ · root 1 · `S M AE SH` · fold 3 / 1005 peers · U 1.167 / 27.711 · B 1.005 / 15.075 · T -2.862 / 21.144 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/3 | `xorment` /ˈzɔrˌmɛnt/ · root 2 · `Z AO R M EH N T` · fold 0 / 1435 peers · U 1.333 / 29.199 · B 1.044 / 53.101 · T -2.914 / 7.317 | `xorment` /ˈzɔrˌmɛnt/ · root 2 · `Z AO R M EH N T` · fold 0 / 1435 peers · U 1.333 / 29.199 · B 1.044 / 53.101 · T -2.914 / 7.317 | 0.000 |
| 3948943232/0 | `bashogive` /ˌbæˈʃɔg.ɪv/ · root 2 · `B AE SH AO G IH V` · fold 4 / 1471 peers · U 1.234 / 3.127 · B 1.013 / 5.099 · T -3.538 / 0.680 | `bashogive` /ˌbæˈʃɔg.ɪv/ · root 2 · `B AE SH AO G IH V` · fold 4 / 1471 peers · U 1.234 / 3.127 · B 1.013 / 5.099 · T -3.538 / 0.680 | 0.000 |
| 3948943232/1 | `skass` /skæs/ · root 1 · `S K AE S` · fold 3 / 1005 peers · U 1.224 / 71.244 · B 1.015 / 67.562 · T -2.476 / 54.925 | `skass` /skæs/ · root 1 · `S K AE S` · fold 3 / 1005 peers · U 1.224 / 71.244 · B 1.015 / 67.562 · T -2.476 / 54.925 | 0.000 |
| 3948943232/2 | `glirculin` /ˈglɚ.kʰə.lən/ · root 3 · `G L ER K AH L AH N` · fold 3 / 1203 peers · U 1.511 / 78.387 · B 1.108 / 96.924 · T -2.475 / 22.278 | `glirculin` /ˈglɚ.kʰə.lən/ · root 3 · `G L ER K AH L AH N` · fold 3 / 1203 peers · U 1.511 / 78.387 · B 1.108 / 96.924 · T -2.475 / 22.278 | 0.000 |
| 3948943232/3 | `signinameisis` /ˌsaɪˌni:ˈneɪ.mə.zəs/ · root 5 · `S AY N IY N EY M AH Z AH S` · fold 2 / 347 peers · U 1.806 / 91.643 · B 1.054 / 4.611 · T -3.560 / 0.000 | `signinameisis` /ˌsaɪˌni:ˈneɪ.mə.zəs/ · root 5 · `S AY N IY N EY M AH Z AH S` · fold 2 / 347 peers · U 1.806 / 91.643 · B 1.054 / 4.611 · T -3.560 / 0.000 | 0.000 |
| 2089697863/0 | `whogged` /wɔgd/ · root 1 · `W AO G D` · fold 4 / 920 peers · U 1.119 / 9.674 · B 1.004 / 10.109 · T -3.272 / 7.283 | `whogged` /wɔgd/ · root 1 · `W AO G D` · fold 4 / 920 peers · U 1.119 / 9.674 · B 1.004 / 10.109 · T -3.272 / 7.283 | 0.000 |
| 2089697863/1 | `renpegranding` /ˈrɪn.pʰi:ˌgrænd.ɪŋ/ · root 3 · `R IH N P IY G R AE N D IH NG` · fold 3 / 200 peers · U 1.646 / 15.500 · B 1.083 / 14.500 · T -2.905 / 0.500 | `renpegranding` /ˈrɪn.pʰi:ˌgrænd.ɪŋ/ · root 3 · `R IH N P IY G R AE N D IH NG` · fold 3 / 200 peers · U 1.646 / 15.500 · B 1.083 / 14.500 · T -2.905 / 0.500 | 0.000 |
| 2089697863/2 | `metsmining` /ˈmɛtˌsmi:n.ɪŋ/ · root 2 · `M EH T S M IY N IH NG` · fold 1 / 846 peers · U 1.496 / 38.534 · B 1.070 / 45.863 · T -2.536 / 14.421 | `metsmining` /ˈmɛtˌsmi:n.ɪŋ/ · root 2 · `M EH T S M IY N IH NG` · fold 1 / 846 peers · U 1.496 / 38.534 · B 1.070 / 45.863 · T -2.536 / 14.421 | 0.000 |
| 2089697863/3 | `perboser` /ˈpʰɚ.bəʊz.ɚ/ · root 2 · `P ER B OW Z ER` · fold 2 / 1504 peers · U 1.225 / 9.109 · B 1.011 / 7.912 · T -2.833 / 11.170 | `perboser` /ˈpʰɚ.bəʊz.ɚ/ · root 2 · `P ER B OW Z ER` · fold 2 / 1504 peers · U 1.225 / 9.109 · B 1.011 / 7.912 · T -2.833 / 11.170 | 0.000 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/1875 | `ife` /aɪf/ · root 1 · `AY F` · fold 0 / 54 peers · U 1.008 / 1.852 · B 1.000 / 0.000 · T -4.903 / 1.852 | `imb` /ɪm/ · root 1 · `IH M` · fold 3 / 65 peers · U 1.075 / 66.154 · B 1.009 / 100.000 · T -2.782 / 80.000 | 100.000 | 0.008504 (different held-out models, folds 0 → 3) | Position 1 · `AY F` 0/45888 → `IH M` 398/45888 | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `aɪ`, after `ɪ` · retry count changed |
| 69212153/7337 | `ouch` /aʊtʃ/ · root 1 · `AW CH` · fold 3 / 65 peers · U 1.005 / 3.846 · B 1.000 / 3.077 · T -3.733 / 23.846 · dictionary pronunciation · dictionary spelling | `out` /aʊt/ · root 1 · `AW T` · fold 0 / 54 peers · U 1.032 / 17.593 · B 1.004 / 95.370 · T -2.350 / 95.370 · dictionary pronunciation · dictionary spelling | 92.293 | 0.004307 (different held-out models, folds 3 → 0) | Position 1 · `AW CH` 4/45888 → `AW T` 204/45888 | Different winning attempts (before 5, after 2) · `engineDraws` (after), syllable 1, coda 1 before `tʃ`, after `t` · retry count changed |
| 2089697863/9554 | `eap` /i:p/ · root 1 · `IY P` · fold 0 / 54 peers · U 1.023 / 7.407 · B 1.000 / 0.000 · T -5.115 / 1.852 | `ack` /æk/ · root 1 · `AE K` · fold 2 / 55 peers · U 1.055 / 47.273 · B 1.003 / 90.000 · T -2.687 / 87.273 | 90.000 | 0.003100 (different held-out models, folds 0 → 2) | Position 1 · `IY P` 0/45888 → `AE K` 139/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `i:`, after `æ` · retry count changed |
| 69212153/4768 | `voose` /vus/ · root 1 · `V UW S` · fold 2 / 414 peers · U 1.120 / 35.749 · B 1.001 / 8.696 · T -4.035 / 2.657 · rare `V UW` | `cub` /kʰʌb/ · root 1 · `K AH B` · fold 1 / 401 peers · U 1.195 / 89.152 · B 1.029 / 98.379 · T -3.029 / 30.798 · dictionary pronunciation · dictionary spelling | 89.683 | 0.027327 (different held-out models, folds 2 → 1) | Position 1 · `V UW` 1/45888 → `K AH` 1021/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `k` · retry count changed · aspiration events differ |
| 101601885/5248 | `loin` /lɔɪn/ · root 1 · `L OY N` · fold 3 / 431 peers · U 1.124 / 36.079 · B 1.001 / 4.060 · T -3.433 / 10.093 · dictionary pronunciation · dictionary spelling | `cob` /kʰɑb/ · root 1 · `K AA B` · fold 2 / 414 peers · U 1.175 / 75.242 · B 1.017 / 91.667 · T -2.716 / 57.367 · dictionary pronunciation · dictionary spelling | 87.606 | 0.015856 (different held-out models, folds 3 → 2) | Position 1 · `L OY` 10/45888 → `K AA` 681/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/5489 | `arre` /ɑr/ · root 1 · `AA R` · fold 0 / 54 peers · U 1.097 / 77.778 · B 1.004 / 92.593 · T -2.990 / 77.778 · dictionary pronunciation | `oat` /əʊt/ · root 1 · `OW T` · fold 0 / 54 peers · U 1.037 / 19.444 · B 1.000 / 4.630 · T -4.047 / 17.593 · dictionary pronunciation · dictionary spelling | -87.963 | -0.003626 | Position 1 · `AA R` 164/45888 → `OW T` 4/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `əʊ` · retry count changed |
| 3921817393/6148 | `heikh` /ɛk/ · root 1 · `EH K` · fold 0 / 54 peers · U 1.054 / 37.037 · B 1.005 / 96.296 · T -3.040 / 70.370 | `aut` /ɑt/ · root 1 · `AA T` · fold 1 / 73 peers · U 1.039 / 26.027 · B 1.000 / 10.959 · T -3.780 / 24.658 | -85.337 | -0.005071 (different held-out models, folds 0 → 1) | Position 1 · `EH K` 234/45888 → `AA T` 3/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɑ` · retry count changed |
| 2089697863/2976 | `sea` /si:/ · root 1 · `S IY` · fold 4 / 68 peers · U 1.158 / 97.794 · B 1.003 / 88.971 · T -2.303 / 97.794 · dictionary pronunciation · dictionary spelling | `xao` /zaʊ/ · root 1 · `Z AW` · fold 4 / 68 peers · U 1.013 / 5.882 · B 1.000 / 4.412 · T -4.854 / 4.412 · rare `Z AW` | -84.559 | -0.003185 | Position 1 · `S IY` 148/45888 → `Z AW` 1/45888 | Different winning attempts (before 5, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `z` · retry count changed |
| 3948943232/1668 | `aar` /ɑr/ · root 1 · `AA R` · fold 0 / 54 peers · U 1.097 / 77.778 · B 1.004 / 92.593 · T -2.990 / 77.778 · dictionary pronunciation | `eel` /i:l/ · root 1 · `IY L` · fold 2 / 55 peers · U 1.050 / 37.273 · B 1.000 / 15.455 · T -3.639 / 30.000 · dictionary pronunciation · dictionary spelling | -77.138 | -0.003544 (different held-out models, folds 0 → 2) | Position 1 · `AA R` 164/45888 → `IY L` 5/45888 | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `i:` · retry count changed |
| 3948943232/7895 | `bick` /bɪk/ · root 1 · `B IH K` · fold 4 / 394 peers · U 1.223 / 95.939 · B 1.014 / 88.325 · T -2.263 / 91.624 | `keb` /kʰɛb/ · root 1 · `K EH B` · fold 0 / 447 peers · U 1.185 / 83.893 · B 1.002 / 13.870 · T -3.906 / 4.474 | -74.455 | -0.012378 (different held-out models, folds 4 → 0) | Position 1 · `B IH` 286/45888 → `K EH` 70/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `k` · retry count changed · aspiration events differ |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/9371 | `ershy` /ˈɚˌʃaɪ/ · root 2 · `ER SH AY` · fold 1 / 401 peers · U 1.013 / 0.000 · B 1.000 / 0.125 · T -5.610 / 0.000 | `inay` /ˌɪˈneɪ/ · root 2 · `IH N EY` · fold 0 / 447 peers · U 1.142 / 50.112 · B 1.032 / 99.105 · T -3.117 / 21.924 | 98.980 | 0.031600 (different held-out models, folds 1 → 0) | Position 1 · `ER SH` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɚ`, after `ɪ` · retry count changed |
| 3921817393/7143 | `ordor` /ˈɚ.dɚ/ · root 2 · `ER D ER` · fold 3 / 431 peers · U 1.029 / 0.696 · B 1.000 / 0.232 · T -4.509 / 0.464 | `inny` /ˈɪ.ni:/ · root 2 · `IH N IY` · fold 0 / 447 peers · U 1.146 / 54.139 · B 1.032 / 99.105 · T -2.205 / 93.065 | 98.873 | 0.031956 (different held-out models, folds 3 → 0) | Position 1 · `ER D` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 10, after 4) · `engineDraws` (after), syllable 1, nucleus 1 before `ɚ`, after `ɪ` · retry count changed |
| 69212153/744 | `athwell` /ˈeɪθˌwɛl/ · root 2 · `EY TH W EH L` · fold 3 / 1392 peers · U 1.102 / 0.359 · B 1.004 / 1.365 · T -3.320 / 4.526 | `untis` /ˈʌn.tʰəs/ · root 2 · `AH N T AH S` · fold 3 / 1392 peers · U 1.360 / 93.678 · B 1.054 / 98.635 · T -1.920 / 93.103 | 97.270 | 0.050620 | Position 1 · `EY TH` 3/45888 → `AH N` 885/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 3948943232/9682 | `effraid` /ˌɛˈfreɪd/ · root 2 · `EH F R EY D` · fold 4 / 1376 peers · U 1.154 / 4.724 · B 1.004 / 2.762 · T -2.857 / 14.971 | `ectle` /ˈɛk.tʰəl/ · root 2 · `EH K T AH L` · fold 0 / 1430 peers · U 1.306 / 83.427 · B 1.049 / 96.713 · T -1.840 / 96.364 | 93.952 | 0.044521 (different held-out models, folds 4 → 0) | Position 1 · `EH F` 15/45888 → `EH K` 234/45888 | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, coda 1 before absent, after `k` · retry count changed · aspiration events differ |
| 2089697863/5188 | `heizmodd` /ˈɛʒˌmɑd/ · root 2 · `EH ZH M AA D` · fold 2 / 1396 peers · U 1.124 / 1.361 · B 1.002 / 0.215 · T -4.410 / 0.287 · rare `ZH M` | `ortle` /ˈɔr.tʰəl/ · root 2 · `AO R T AH L` · fold 2 / 1396 peers · U 1.345 / 91.834 · B 1.046 / 93.911 · T -2.012 / 85.745 | 93.696 | 0.043708 | Position 1 · `EH ZH` 0/45888 → `AO R` 132/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɔ` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/456 | `inney` /ˈɪ.ni:/ · root 2 · `IH N IY` · fold 0 / 447 peers · U 1.146 / 54.139 · B 1.032 / 99.105 · T -2.205 / 93.065 | `easee` /ɪˈzi:/ · root 2 · `IH Z IY` · fold 0 / 447 peers · U 1.078 / 10.738 · B 1.000 / 0.671 · T -3.948 / 3.579 | -98.434 | -0.031984 | Position 1 · `IH N` 1425/45888 → `IH Z` 3/45888 | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 2, onset 1 before `n`, after `z` · retry count changed |
| 3921817393/7599 | `litor` /ˈlɪ.tɚ/ · root 2 · `L IH T ER` · fold 4 / 920 peers · U 1.265 / 91.902 · B 1.026 / 92.337 · T -2.168 / 82.120 · dictionary pronunciation | `kyway` /ˈkʰaɪˌweɪ/ · root 2 · `K AY W EY` · fold 2 / 976 peers · U 1.146 / 17.725 · B 1.001 / 0.512 · T -2.845 / 21.209 | -91.825 | -0.024218 (different held-out models, folds 4 → 2) | Position 1 · `L IH` 221/45888 → `K AY` 24/45888 | Different winning attempts (before 6, after 1) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · retry count changed · aspiration events differ |
| 69212153/9665 | `inious` /ˈɪn.jəs/ · root 2 · `IH N Y AH S` · fold 4 / 1376 peers · U 1.307 / 81.105 · B 1.044 / 92.805 · T -2.208 / 66.061 | `ormot` /ˈɔrˌmɔt/ · root 2 · `AO R M AO T` · fold 1 / 1389 peers · U 1.224 / 31.677 · B 1.004 / 1.872 · T -4.180 / 0.360 | -90.933 | -0.040091 (different held-out models, folds 4 → 1) | Position 1 · `IH N` 1425/45888 → `AO R` 132/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɔ` · retry count changed · boundary events differ |
| 2089697863/1208 | `caudence` /ˈkʰɑ.dəns/ · root 2 · `K AA D AH N S` · fold 1 / 1541 peers · U 1.446 / 96.561 · B 1.063 / 95.198 · T -2.216 / 60.675 | `sagax` /ˈsɑˌgeɪks/ · root 2 · `S AA G EY K S` · fold 2 / 1504 peers · U 1.299 / 38.098 · B 1.009 / 4.920 · T -3.981 / 0.133 | -90.278 | -0.053462 (different held-out models, folds 1 → 2) | Position 1 · `K AA` 681/45888 → `S AA` 95/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `s` · retry count changed · aspiration events differ |
| 2089697863/4318 | `inver` /ˌɪnˈvɚ/ · root 2 · `IH N V ER` · fold 0 / 930 peers · U 1.215 / 66.452 · B 1.039 / 98.925 · T -2.121 / 85.914 | `emway` /ɛmˈweɪ/ · root 2 · `EH M W EY` · fold 2 / 976 peers · U 1.063 / 0.410 · B 1.003 / 8.709 · T -3.737 / 2.459 | -90.216 | -0.035401 (different held-out models, folds 0 → 2) | Position 1 · `IH N` 1425/45888 → `EH M` 123/45888 | Different winning attempts (before 5, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɛ` · retry count changed |

### Before root 3

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.

### Before root 4

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.

### Before root 5+

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.
