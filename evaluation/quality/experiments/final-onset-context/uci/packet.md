# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `merge-base-f330ddb9ab7f` | `f330ddb9ab7fda62e9ccf51ad71f1defe097a998` (clean) · source `39de106a7d3fd929d98d2f70d6132ded0127719ff88dc4974c9b6c2cbca3061a` | `2b236f361a98ad44159b13dd6fec90edeeb7a03ccfd32215ac28cfec1f8c78e1` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `candidate-f330ddb9ab7f` | `f330ddb9ab7fda62e9ccf51ad71f1defe097a998` (dirty) · source `0618ec6221cc57d166d2db6c714d5719bdfdf7d7cf29be5d4f49cd2292eb93ad` | `1132000e33d41b8d58730aa79655d117fcc0b2f4dee68ca2bf60c4eac1cfdf3f` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `3f8db814dbb94350e2dd189dca2be5f54b8849ac609e2d0f58d21a3198ead464`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `da687b83ba8ee44e17a50ad79f8783e02ac1c8388bc458884b99b1e46ac1a06d`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 4599 | 4590 | 4597 | 4597/50000 | 0 | 0 | 1621 |
| Before root 1 | 10710 | 0 | 0 | 0 | 0/10710 | 0 | 0 | 0 |
| Before root 2 | 26554 | 2566 | 2559 | 2564 | 2564/26554 | 0 | 0 | 1183 |
| Before root 3 | 8769 | 1240 | 1240 | 1240 | 1240/8769 | 0 | 0 | 300 |
| Before root 4 | 2969 | 552 | 550 | 552 | 552/2969 | 0 | 0 | 77 |
| Before root 5+ | 998 | 241 | 241 | 241 | 241/998 | 0 | 0 | 61 |
| Seed 69212153 | 10000 | 937 | 935 | 937 | 937/10000 | 0 | 0 | 334 |
| Seed 101601885 | 10000 | 888 | 886 | 888 | 888/10000 | 0 | 0 | 317 |
| Seed 3921817393 | 10000 | 942 | 940 | 941 | 941/10000 | 0 | 0 | 330 |
| Seed 3948943232 | 10000 | 883 | 882 | 883 | 883/10000 | 0 | 0 | 338 |
| Seed 2089697863 | 10000 | 949 | 947 | 948 | 948/10000 | 0 | 0 | 302 |

Showing 20 of 4599 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/12 | `tracias` /ˈtʰreɪ.ʃəz/ | `traighties` /ˈtʰreɪ.tʰi:z/ | spelling, IPA, projected phones | Same winning attempt 1 · `engineDraws` (after), syllable 2, onset 1 before `ʃ`, after `t` · aspiration events differ |
| 69212153/22 | `secphying` /ˈsɛk.fi:.ɪŋ/ | `saborying` /ˈseɪ.bri:.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `eɪ` · retry count changed |
| 69212153/25 | `dhowlibe` /ˈdaʊˌlaɪb/ | `cession` /ˈsɛ.ʃən/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `s` · retry count changed |
| 69212153/31 | `seishas` /ˈseɪ.ʃəz/ | `romeys` /ˈrəʊ.mi:z/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `r` · retry count changed |
| 69212153/35 | `prutiling` /ˈpʰru.tʰɪl.ɪŋ/ | `prushoping` /ˈpʰru.ʃəp.ɪŋ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `t`, after `ʃ` · aspiration events differ |
| 69212153/74 | `kinilivier` /kʰəˈnɪ.lə.vi:.ɚ/ | `kinilogier` /kʰəˈnɪ.lə.dʒi:.ɚ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `v`, after `dʒ` |
| 69212153/83 | `dequedetess` /dɪ.kʰwi:ˈdɪ.tɪs/ | `dequeadizzag` /dɪ.kʰwi:ˈdɪ.zæg/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `t`, after `z` · aspiration events differ |
| 69212153/115 | `stacksha` /ˈstæk.ʃə/ | `stackty` /ˈstæk.ti:/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `ʃ`, after `t` · aspiration events differ |
| 69212153/129 | `sustitan` /ˈsʌ.stə.tən/ | `sustibic` /ˈsʌ.stə.bɪk/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, onset 1 before `t`, after `b` · aspiration events differ |
| 69212153/139 | `atockling` /əˈtʰɑ.kʰəl.ɪŋ/ | `amationing` /əˈmeɪ.ʃən.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 2, onset 1 before `t`, after `m` · retry count changed · aspiration events differ |
| 69212153/150 | `darant` /ˈdɛ.rənt/ | `descent` /ˈdɛ.sənt/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `r`, after `s` |
| 69212153/167 | `ladiment` /ˈleɪ.di:.mənt/ | `ladylent` /ˈleɪ.di:.lənt/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, onset 1 before `m`, after `l` |
| 69212153/181 | `eclasses` /ˌɛˈkʰlæ.sɪs/ | `airection` /ɪˈrɛk.ʃən/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 2, onset 1 before `k`, after `r` · retry count changed · aspiration events differ |
| 69212153/195 | `pishy` /ˈpʰɪ.ʃi:/ | `chargy` /ˈkʰɚ.dʒi:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 0) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `k` · retry count changed · aspiration events differ |
| 69212153/212 | `sounpented` /ˈsaʊn.pənt.ɪd/ | `sounmented` /ˈsaʊn.mənt.ɪd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `p`, after `m` · aspiration events differ |
| 69212153/230 | `caishy` /ˈkʰeɪ.ʃi:/ | `cather` /ˈkʰæ.ðɚ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `æ` · retry count changed · aspiration events differ |
| 69212153/239 | `henfoe` /ˈhɛnˌfəʊ/ | `nidney` /ˈnɪd.ni:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `n` · retry count changed |
| 69212153/251 | `monfizzy` /mɑnˈfɪ.zi:/ | `monfity` /mɑnˈfɪ.ti:/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, onset 1 before `z`, after `t` · aspiration events differ |
| 69212153/259 | `intitia` /ɪnˈtʰɪ.ʃə/ | `ecalder` /ɪˈkʰeɪl.dɚ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, coda 1 before `n`, after absent · retry count changed · aspiration events differ |
| 69212153/264 | `chandamn` /ˈtʃænˌdæm/ | `cyction` /ˈsɪk.ʃən/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `tʃ`, after `s` · retry count changed |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 281026 adjacent tokens and after had 280994. Repeats count at every position within a word.

760 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 7871 | 8169 | +298 | 280.081 | 290.718 |
| `SH AH` | 1827 | 2007 | +180 | 65.012 | 71.425 |
| `AH B` | 1282 | 1447 | +165 | 45.619 | 51.496 |
| `B AH` | 1380 | 1516 | +136 | 49.106 | 53.951 |
| `T ER` | 1760 | 1871 | +111 | 62.628 | 66.585 |
| `SH IY` | 525 | 271 | -254 | 18.682 | 9.644 |
| `EY SH` | 1102 | 920 | -182 | 39.213 | 32.741 |
| `R AH` | 2828 | 2695 | -133 | 100.631 | 95.910 |
| `SH ER` | 266 | 133 | -133 | 9.465 | 4.733 |
| `AH Z` | 1099 | 986 | -113 | 39.107 | 35.090 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 2 | 47.662 | 43.033 | 7015/49998 | 50000 | 0 | 2 | 47.727 | 43.599 | 6901/49998 | 0.065 | 0.566 | -0.228 |
| 1 | 10710 | 0 | 0 | 50.746 | 54.030 | 697/10710 | 10710 | 0 | 0 | 50.746 | 54.030 | 697/10710 | 0.000 | 0.000 | 0.000 |
| 2 | 26554 | 0 | 0 | 49.657 | 43.662 | 3512/26554 | 26554 | 0 | 0 | 49.694 | 44.181 | 3443/26554 | 0.037 | 0.519 | -0.260 |
| 3 | 8769 | 0 | 0 | 44.057 | 35.993 | 1641/8769 | 8769 | 0 | 0 | 44.367 | 36.710 | 1620/8769 | 0.310 | 0.716 | -0.239 |
| 4 | 2969 | 0 | 0 | 33.100 | 26.884 | 800/2969 | 2969 | 0 | 0 | 33.273 | 27.698 | 780/2969 | 0.174 | 0.814 | -0.674 |
| 5+ | 998 | 0 | 2 | 29.680 | 20.130 | 365/996 | 998 | 0 | 2 | 29.426 | 21.000 | 361/996 | -0.254 | 0.870 | -0.402 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 20.264 | 17789/49998 (35.58%) | 1074/50000 (2.15%) | 3474/50000 (6.95%) | 3088/50000 (6.18%) | 0.75% to 1.17% (mean 1.02%) per seed | 0.92% to 1.31% (mean 1.14%) per seed |
| Pooled | after | 21.364 | 17346/49998 (34.69%) | 1064/50000 (2.13%) | 3552/50000 (7.10%) | 3141/50000 (6.28%) | 0.86% to 1.19% (mean 1.07%) per seed | 1.03% to 1.31% (mean 1.21%) per seed |
| Seed 69212153 | before | 20.691 | 3490/10000 (34.90%) | 203/10000 (2.03%) | 695/10000 (6.95%) | 620/10000 (6.20%) | 110/10000 (1.10%) | 116/10000 (1.16%) |
| Seed 69212153 | after | 21.748 | 3415/10000 (34.15%) | 204/10000 (2.04%) | 709/10000 (7.09%) | 635/10000 (6.35%) | 118/10000 (1.18%) | 129/10000 (1.29%) |
| Seed 101601885 | before | 21.280 | 3475/10000 (34.75%) | 236/10000 (2.36%) | 705/10000 (7.05%) | 600/10000 (6.00%) | 95/10000 (0.95%) | 108/10000 (1.08%) |
| Seed 101601885 | after | 22.165 | 3395/10000 (33.95%) | 231/10000 (2.31%) | 720/10000 (7.20%) | 615/10000 (6.15%) | 101/10000 (1.01%) | 119/10000 (1.19%) |
| Seed 3921817393 | before | 20.117 | 3624/10000 (36.24%) | 228/10000 (2.28%) | 694/10000 (6.94%) | 622/10000 (6.22%) | 117/10000 (1.17%) | 124/10000 (1.24%) |
| Seed 3921817393 | after | 21.181 | 3523/10000 (35.23%) | 229/10000 (2.29%) | 696/10000 (6.96%) | 629/10000 (6.29%) | 119/10000 (1.19%) | 122/10000 (1.22%) |
| Seed 3948943232 | before | 19.376 | 3651/10000 (36.51%) | 204/10000 (2.04%) | 700/10000 (7.00%) | 639/10000 (6.39%) | 113/10000 (1.13%) | 131/10000 (1.31%) |
| Seed 3948943232 | after | 20.341 | 3565/10000 (35.65%) | 204/10000 (2.04%) | 718/10000 (7.18%) | 645/10000 (6.45%) | 113/10000 (1.13%) | 131/10000 (1.31%) |
| Seed 2089697863 | before | 20.034 | 3549/9998 (35.50%) | 203/10000 (2.03%) | 680/10000 (6.80%) | 607/10000 (6.07%) | 75/10000 (0.75%) | 92/10000 (0.92%) |
| Seed 2089697863 | after | 21.242 | 3448/9998 (34.49%) | 196/10000 (1.96%) | 709/10000 (7.09%) | 617/10000 (6.17%) | 86/10000 (0.86%) | 103/10000 (1.03%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 19.376 to 21.280 (mean 20.300) | 20.341 to 22.165 (mean 21.335) | 0.884 to 1.209 (mean 1.036) | 1.100 |
| T < 10 | 34.75% to 36.51% (mean 35.58%) | 33.95% to 35.65% (mean 34.69%) | -1.01 to -0.75 (mean -0.89) | -0.89 |
| Rare pair | 2.03% to 2.36% (mean 2.15%) | 1.96% to 2.31% (mean 2.13%) | -0.07 to +0.01 (mean -0.02) | -0.02 |
| Dictionary pronunciation | 6.80% to 7.05% (mean 6.95%) | 6.96% to 7.20% (mean 7.10%) | +0.02 to +0.29 (mean +0.16) | +0.16 |
| Dictionary spelling | 6.00% to 6.39% (mean 6.18%) | 6.15% to 6.45% (mean 6.28%) | +0.06 to +0.15 (mean +0.11) | +0.11 |
| Duplicate spelling | 0.75% to 1.17% (mean 1.02%) | 0.86% to 1.19% (mean 1.07%) | 0.00 to +0.11 (mean +0.05) | — |
| Duplicate IPA | 0.92% to 1.31% (mean 1.14%) | 1.03% to 1.31% (mean 1.21%) | -0.02 to +0.13 (mean +0.07) | — |

130 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `NG AH` | 4 | 113 | 113 |
| before | `L L` | 3 | 87 | 88 |
| before | `ZH M` | 1 | 70 | 69 |
| before | `EH HH` | 0 | 52 | 52 |
| before | `NG EY` | 1 | 35 | 35 |
| before | `NG IY` | 3 | 26 | 30 |
| before | `V UW` | 2 | 25 | 24 |
| before | `NG OW` | 2 | 24 | 25 |
| before | `Y EY` | 4 | 24 | 26 |
| before | `Y AY` | 1 | 20 | 20 |
| after | `NG AH` | 4 | 113 | 113 |
| after | `L L` | 3 | 87 | 88 |
| after | `ZH M` | 1 | 70 | 69 |
| after | `EH HH` | 0 | 52 | 52 |
| after | `NG EY` | 1 | 35 | 35 |
| after | `NG IY` | 3 | 26 | 30 |
| after | `Y EY` | 4 | 24 | 26 |
| after | `NG OW` | 2 | 24 | 25 |
| after | `V UW` | 2 | 25 | 24 |
| after | `Y AY` | 1 | 20 | 20 |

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
| All | -0.139 to 0.238 (5 seeds) | 0.470 to 0.708 (5 seeds) | -0.340 to -0.010 (5 seeds) |
| 1 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 2 | -0.510 to 0.317 (5 seeds) | 0.490 to 0.741 (5 seeds) | -0.412 to -0.076 (5 seeds) |
| 3 | -0.401 to 0.629 (5 seeds) | 0.169 to 1.411 (5 seeds) | -0.558 to 0.231 (5 seeds) |
| 4 | -0.960 to 1.279 (5 seeds) | 0.097 to 1.882 (5 seeds) | -1.730 to 1.515 (5 seeds) |
| 5+ | -3.206 to 0.050 (5 seeds) | 0.000 to 2.331 (5 seeds) | -2.752 to 2.410 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.662 | 43.042 | 1431/10000 | 10000 | 0 | 0 | 47.901 | 43.750 | 1405/10000 | 0.238 | 0.708 | -0.260 |
| 1 | 2120 | 0 | 0 | 51.296 | 54.826 | 137/2120 | 2120 | 0 | 0 | 51.296 | 54.826 | 137/2120 | 0.000 | 0.000 | 0.000 |
| 2 | 5337 | 0 | 0 | 50.032 | 44.092 | 728/5337 | 5337 | 0 | 0 | 50.350 | 44.834 | 706/5337 | 0.317 | 0.741 | -0.412 |
| 3 | 1729 | 0 | 0 | 42.556 | 33.746 | 325/1729 | 1729 | 0 | 0 | 42.760 | 34.175 | 329/1729 | 0.204 | 0.429 | 0.231 |
| 4 | 616 | 0 | 0 | 34.389 | 24.572 | 167/616 | 616 | 0 | 0 | 33.429 | 24.669 | 159/616 | -0.960 | 0.097 | -1.299 |
| 5+ | 198 | 0 | 0 | 28.754 | 19.124 | 74/198 | 198 | 0 | 0 | 28.804 | 19.734 | 74/198 | 0.050 | 0.610 | 0.000 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.959 | 42.926 | 1403/10000 | 10000 | 0 | 0 | 47.820 | 43.517 | 1369/10000 | -0.139 | 0.591 | -0.340 |
| 1 | 2195 | 0 | 0 | 49.937 | 54.030 | 151/2195 | 2195 | 0 | 0 | 49.937 | 54.030 | 151/2195 | 0.000 | 0.000 | 0.000 |
| 2 | 5298 | 0 | 0 | 50.162 | 43.464 | 692/5298 | 5298 | 0 | 0 | 49.652 | 44.048 | 677/5298 | -0.510 | 0.584 | -0.283 |
| 3 | 1724 | 0 | 0 | 44.701 | 35.649 | 333/1724 | 1724 | 0 | 0 | 45.043 | 36.515 | 326/1724 | 0.342 | 0.866 | -0.406 |
| 4 | 578 | 0 | 0 | 33.629 | 27.151 | 156/578 | 578 | 0 | 0 | 34.129 | 29.033 | 146/578 | 0.501 | 1.882 | -1.730 |
| 5+ | 205 | 0 | 0 | 28.571 | 20.430 | 71/205 | 205 | 0 | 0 | 28.095 | 21.277 | 69/205 | -0.476 | 0.846 | -0.976 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.724 | 42.877 | 1403/10000 | 10000 | 0 | 0 | 47.629 | 43.358 | 1384/10000 | -0.095 | 0.481 | -0.190 |
| 1 | 2145 | 0 | 0 | 52.398 | 53.881 | 141/2145 | 2145 | 0 | 0 | 52.398 | 53.881 | 141/2145 | 0.000 | 0.000 | 0.000 |
| 2 | 5241 | 0 | 0 | 49.080 | 43.427 | 684/5241 | 5241 | 0 | 0 | 49.080 | 43.916 | 680/5241 | 0.000 | 0.490 | -0.076 |
| 3 | 1792 | 0 | 0 | 44.626 | 38.187 | 326/1792 | 1792 | 0 | 0 | 44.889 | 38.356 | 316/1792 | 0.263 | 0.169 | -0.558 |
| 4 | 613 | 0 | 0 | 31.818 | 26.241 | 169/613 | 613 | 0 | 0 | 31.728 | 27.338 | 164/613 | -0.090 | 1.097 | -0.816 |
| 5+ | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 0.000 | 0.000 | 0.000 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.377 | 42.849 | 1401/10000 | 10000 | 0 | 0 | 47.601 | 43.397 | 1367/10000 | 0.224 | 0.548 | -0.340 |
| 1 | 2096 | 0 | 0 | 50.093 | 53.635 | 126/2096 | 2096 | 0 | 0 | 50.093 | 53.635 | 126/2096 | 0.000 | 0.000 | 0.000 |
| 2 | 5359 | 0 | 0 | 49.305 | 43.381 | 700/5359 | 5359 | 0 | 0 | 49.556 | 44.042 | 686/5359 | 0.251 | 0.661 | -0.261 |
| 3 | 1759 | 0 | 0 | 43.308 | 35.172 | 337/1759 | 1759 | 0 | 0 | 42.908 | 35.744 | 329/1759 | -0.401 | 0.572 | -0.455 |
| 4 | 568 | 0 | 0 | 33.077 | 26.884 | 155/568 | 568 | 0 | 0 | 33.266 | 27.716 | 149/568 | 0.189 | 0.832 | -1.056 |
| 5+ | 218 | 0 | 0 | 31.216 | 22.926 | 83/218 | 218 | 0 | 0 | 30.918 | 25.257 | 77/218 | -0.299 | 2.331 | -2.752 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 47.550 | 43.616 | 1377/9998 | 10000 | 0 | 2 | 47.726 | 44.086 | 1376/9998 | 0.176 | 0.470 | -0.010 |
| 1 | 2154 | 0 | 0 | 49.488 | 53.930 | 142/2154 | 2154 | 0 | 0 | 49.488 | 53.930 | 142/2154 | 0.000 | 0.000 | 0.000 |
| 2 | 5319 | 0 | 0 | 49.335 | 43.807 | 708/5319 | 5319 | 0 | 0 | 49.545 | 44.336 | 694/5319 | 0.210 | 0.529 | -0.263 |
| 3 | 1765 | 0 | 0 | 45.105 | 36.160 | 320/1765 | 1765 | 0 | 0 | 45.734 | 37.570 | 320/1765 | 0.629 | 1.411 | 0.000 |
| 4 | 594 | 0 | 0 | 33.087 | 28.571 | 153/594 | 594 | 0 | 0 | 34.367 | 29.495 | 162/594 | 1.279 | 0.923 | 1.515 |
| 5+ | 168 | 0 | 2 | 40.765 | 19.397 | 54/166 | 168 | 0 | 2 | 37.560 | 19.397 | 58/166 | -3.206 | 0.000 | 2.410 |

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
| 101601885/2 | `oneraticus` /ˌɑ.nə.rəˈti:.kʰəs/ · root 5 · `AA N AH R AH T IY K AH S` · fold 0 / 546 peers · U 1.638 / 61.905 · B 1.060 / 14.286 · T -3.050 / 1.282 | `oneratimid` /ˌɑ.nɪ.rəˈti:.məd/ · root 5 · `AA N IH R AH T IY M AH D` · fold 4 / 556 peers · U 1.597 / 48.022 · B 1.052 / 13.849 · T -2.683 / 4.317 | -0.437 |
| 101601885/3 | `miscranded` /ˈmɪˌskrænd.əd/ · root 2 · `M IH S K R AE N D AH D` · fold 3 / 607 peers · U 1.640 / 65.898 · B 1.070 / 25.371 · T -1.867 / 81.713 | `miscranded` /ˈmɪˌskrænd.əd/ · root 2 · `M IH S K R AE N D AH D` · fold 3 / 607 peers · U 1.640 / 65.898 · B 1.070 / 25.371 · T -1.867 / 81.713 | 0.000 |
| 3921817393/0 | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/1 | `preburgelest` /ˌpʰri:ˈbɚ.dʒəl.ɪst/ · root 2 · `P R IY B ER JH AH L IH S T` · fold 1 / 376 peers · U 1.698 / 56.383 · B 1.095 / 29.521 · T -2.653 / 2.926 | `preburgelest` /ˌpʰri:ˈbɚ.dʒəl.ɪst/ · root 2 · `P R IY B ER JH AH L IH S T` · fold 1 / 376 peers · U 1.698 / 56.383 · B 1.095 / 29.521 · T -2.653 / 2.926 | 0.000 |
| 3921817393/2 | `smash` /smæʃ/ · root 1 · `S M AE SH` · fold 3 / 1005 peers · U 1.167 / 27.711 · B 1.005 / 15.075 · T -2.862 / 21.144 · dictionary pronunciation · dictionary spelling | `smash` /smæʃ/ · root 1 · `S M AE SH` · fold 3 / 1005 peers · U 1.167 / 27.711 · B 1.005 / 15.075 · T -2.862 / 21.144 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/3 | `xorment` /ˈzɔrˌmɛnt/ · root 2 · `Z AO R M EH N T` · fold 0 / 1435 peers · U 1.333 / 29.199 · B 1.044 / 53.101 · T -2.914 / 7.317 | `xorment` /ˈzɔrˌmɛnt/ · root 2 · `Z AO R M EH N T` · fold 0 / 1435 peers · U 1.333 / 29.199 · B 1.044 / 53.101 · T -2.914 / 7.317 | 0.000 |
| 3948943232/0 | `bashogive` /ˌbæˈʃɔg.ɪv/ · root 2 · `B AE SH AO G IH V` · fold 4 / 1471 peers · U 1.234 / 3.127 · B 1.013 / 5.099 · T -3.538 / 0.680 | `bashogive` /ˌbæˈʃɔg.ɪv/ · root 2 · `B AE SH AO G IH V` · fold 4 / 1471 peers · U 1.234 / 3.127 · B 1.013 / 5.099 · T -3.538 / 0.680 | 0.000 |
| 3948943232/1 | `skass` /skæs/ · root 1 · `S K AE S` · fold 3 / 1005 peers · U 1.224 / 71.244 · B 1.015 / 67.562 · T -2.476 / 54.925 | `skass` /skæs/ · root 1 · `S K AE S` · fold 3 / 1005 peers · U 1.224 / 71.244 · B 1.015 / 67.562 · T -2.476 / 54.925 | 0.000 |
| 3948943232/2 | `glirculin` /ˈglɚ.kʰə.lən/ · root 3 · `G L ER K AH L AH N` · fold 3 / 1203 peers · U 1.511 / 78.387 · B 1.108 / 96.924 · T -2.475 / 22.278 | `glirculin` /ˈglɚ.kʰə.lən/ · root 3 · `G L ER K AH L AH N` · fold 3 / 1203 peers · U 1.511 / 78.387 · B 1.108 / 96.924 · T -2.475 / 22.278 | 0.000 |
| 3948943232/3 | `signinameises` /ˌsaɪˌni:ˈneɪ.mə.səz/ · root 5 · `S AY N IY N EY M AH S AH Z` · fold 3 / 329 peers · U 1.788 / 83.891 · B 1.046 / 2.736 · T -2.938 / 1.216 | `signinameisis` /ˌsaɪˌni:ˈneɪ.mə.zəs/ · root 5 · `S AY N IY N EY M AH Z AH S` · fold 2 / 347 peers · U 1.806 / 91.643 · B 1.054 / 4.611 · T -3.560 / 0.000 | 1.875 |
| 2089697863/0 | `whogged` /wɔgd/ · root 1 · `W AO G D` · fold 4 / 920 peers · U 1.119 / 9.674 · B 1.004 / 10.109 · T -3.272 / 7.283 | `whogged` /wɔgd/ · root 1 · `W AO G D` · fold 4 / 920 peers · U 1.119 / 9.674 · B 1.004 / 10.109 · T -3.272 / 7.283 | 0.000 |
| 2089697863/1 | `renpegranding` /ˈrɪn.pʰi:ˌgrænd.ɪŋ/ · root 3 · `R IH N P IY G R AE N D IH NG` · fold 3 / 200 peers · U 1.646 / 15.500 · B 1.083 / 14.500 · T -2.905 / 0.500 | `renpegranding` /ˈrɪn.pʰi:ˌgrænd.ɪŋ/ · root 3 · `R IH N P IY G R AE N D IH NG` · fold 3 / 200 peers · U 1.646 / 15.500 · B 1.083 / 14.500 · T -2.905 / 0.500 | 0.000 |
| 2089697863/2 | `metsmining` /ˈmɛtˌsmi:n.ɪŋ/ · root 2 · `M EH T S M IY N IH NG` · fold 1 / 846 peers · U 1.496 / 38.534 · B 1.070 / 45.863 · T -2.536 / 14.421 | `metsmining` /ˈmɛtˌsmi:n.ɪŋ/ · root 2 · `M EH T S M IY N IH NG` · fold 1 / 846 peers · U 1.496 / 38.534 · B 1.070 / 45.863 · T -2.536 / 14.421 | 0.000 |
| 2089697863/3 | `perboser` /ˈpʰɚ.bəʊz.ɚ/ · root 2 · `P ER B OW Z ER` · fold 2 / 1504 peers · U 1.225 / 9.109 · B 1.011 / 7.912 · T -2.833 / 11.170 | `perboser` /ˈpʰɚ.bəʊz.ɚ/ · root 2 · `P ER B OW Z ER` · fold 2 / 1504 peers · U 1.225 / 9.109 · B 1.011 / 7.912 · T -2.833 / 11.170 | 0.000 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/456 | `augar` /ˈɑ.gɚ/ · root 2 · `AA G ER` · fold 1 / 401 peers · U 1.035 / 1.247 · B 1.000 / 1.247 · T -3.216 / 19.202 | `inney` /ˈɪ.ni:/ · root 2 · `IH N IY` · fold 0 / 447 peers · U 1.146 / 54.139 · B 1.032 / 99.105 · T -2.205 / 93.065 | 97.858 | 0.031794 (different held-out models, folds 1 → 0) | Position 1 · `AA G` 4/45888 → `IH N` 1425/45888 | Different winning attempts (before 12, after 4) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ɪ` · retry count changed |
| 69212153/6319 | `keshy` /ˈkʰeɪ.ʃi:/ · root 2 · `K EY SH IY` · fold 0 / 930 peers · U 1.166 / 29.140 · B 1.002 / 3.226 · T -2.916 / 19.462 | `subtor` /ˈsʌ.tʰɚ/ · root 2 · `S AH T ER` · fold 3 / 1005 peers · U 1.318 / 98.905 · B 1.030 / 95.124 · T -2.217 / 80.000 | 91.899 | 0.027922 (different held-out models, folds 0 → 3) | Position 1 · `K EY` 64/45888 → `S AH` 528/45888 | Different winning attempts (before 5, after 6) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `s` · retry count changed · aspiration events differ |
| 69212153/25 | `dhowlibe` /ˈdaʊˌlaɪb/ · root 2 · `D AW L AY B` · fold 2 / 1396 peers · U 1.172 / 8.095 · B 1.004 / 1.862 · T -4.274 / 0.430 | `cession` /ˈsɛ.ʃən/ · root 2 · `S EH SH AH N` · fold 3 / 1392 peers · U 1.374 / 95.654 · B 1.042 / 91.487 · T -1.786 / 97.953 · dictionary pronunciation | 89.625 | 0.037575 (different held-out models, folds 2 → 3) | Position 1 · `D AW` 74/45888 → `S EH` 317/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `s` · retry count changed |
| 3948943232/249 | `geisheen` /ˌgeɪˈʃi:n/ · root 2 · `G EY SH IY N` · fold 4 / 1376 peers · U 1.173 / 7.994 · B 1.005 / 3.125 · T -2.889 / 13.299 | `nadden` /ˈnæ.dən/ · root 2 · `N AE D AH N` · fold 1 / 1389 peers · U 1.318 / 84.809 · B 1.044 / 92.297 · T -2.404 / 44.996 | 89.172 | 0.039143 (different held-out models, folds 4 → 1) | Position 1 · `G EY` 55/45888 → `N AE` 81/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `g`, after `n` · retry count changed |
| 3948943232/894 | `beishy` /ˈbeɪ.ʃi:/ · root 2 · `B EY SH IY` · fold 2 / 976 peers · U 1.136 / 13.832 · B 1.003 / 6.557 · T -3.079 / 11.373 | `chory` /ˈkʰɔ.ri:/ · root 2 · `K AO R IY` · fold 3 / 1005 peers · U 1.234 / 76.269 · B 1.028 / 93.881 · T -2.031 / 90.796 · dictionary pronunciation | 87.323 | 0.025265 (different held-out models, folds 2 → 3) | Position 1 · `B EY` 93/45888 → `K AO` 191/45888 | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `k` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/2619 | `inney` /ˈɪ.ni:/ · root 2 · `IH N IY` · fold 0 / 447 peers · U 1.146 / 54.139 · B 1.032 / 99.105 · T -2.205 / 93.065 | `atcher` /ˈæ.tʃɚ/ · root 2 · `AE CH ER` · fold 3 / 431 peers · U 1.043 / 1.856 · B 1.000 / 0.116 · T -3.884 / 4.408 | -98.989 | -0.032094 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `AE CH` 0/45888 | Different winning attempts (before 14, after 7) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed |
| 2089697863/5672 | `gnarting` /ˈnɑr.tʰɪŋ/ · root 2 · `N AA R T IH NG` · fold 1 / 1541 peers · U 1.345 / 66.450 · B 1.073 / 97.988 · T -1.818 / 94.873 | `feasmert` /ˈfi:z.mɚt/ · root 2 · `F IY Z M ER T` · fold 3 / 1578 peers · U 1.286 / 34.094 · B 1.008 / 3.422 · T -3.570 / 1.141 | -94.566 | -0.065415 (different held-out models, folds 1 → 3) | Position 1 · `N AA` 179/45888 → `F IY` 72/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `f` · retry count changed · aspiration events differ |
| 3921817393/405 | `horrel` /ˈhɔ.rəl/ · root 2 · `HH AO R AH L` · fold 4 / 1376 peers · U 1.327 / 87.718 · B 1.062 / 99.491 · T -2.085 / 80.378 | `whoffive` /ˈhɔ.fɪv/ · root 2 · `HH AO F IH V` · fold 3 / 1392 peers · U 1.168 / 7.830 · B 1.007 / 7.687 · T -4.223 / 0.359 | -91.804 | -0.054936 (different held-out models, folds 4 → 3) | Position 2 · `AO R` 849/45573 → `AO F` 31/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `r`, after `f` |
| 101601885/9176 | `caution` /ˈkʰɑ.ʃən/ · root 2 · `K AA SH AH N` · fold 4 / 1376 peers · U 1.346 / 92.624 · B 1.050 / 97.275 · T -2.509 / 36.519 · dictionary pronunciation · dictionary spelling | `cowchate` /ˈkʰaʊˌtʃeɪt/ · root 2 · `K AW CH EY T` · fold 1 / 1389 peers · U 1.197 / 15.983 · B 1.006 / 5.976 · T -3.841 / 0.864 | -91.299 | -0.043812 (different held-out models, folds 4 → 1) | Position 1 · `K AA` 681/45888 → `K AW` 110/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `aʊ` · retry count changed · aspiration events differ |
| 3921817393/2327 | `stunlin` /ˈstʌn.lən/ · root 2 · `S T AH N L AH N` · fold 3 / 1430 peers · U 1.472 / 86.783 · B 1.079 / 93.077 · T -2.375 / 37.343 | `flaunus` /ˈflɔn.juz/ · root 2 · `F L AO N Y UW Z` · fold 1 / 1429 peers · U 1.234 / 3.919 · B 1.014 / 5.388 · T -2.725 / 13.366 | -87.689 | -0.065325 (different held-out models, folds 3 → 1) | Position 1 · `S T` 879/45888 → `F L` 354/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/4100 | `droopralus` /ˈdruˌpʰræ.ləs/ · root 3 · `D R UW P R AE L AH S` · fold 3 / 889 peers · U 1.509 / 41.395 · B 1.041 / 12.486 · T -2.697 / 5.624 | `preciction` /pʰri:ˈsɪk.ʃən/ · root 3 · `P R IY S IH K SH AH N` · fold 1 / 846 peers · U 1.573 / 72.459 · B 1.146 / 97.045 · T -1.935 / 79.787 | 84.559 | 0.105018 (different held-out models, folds 3 → 1) | Position 1 · `D R` 239/45888 → `P R` 1002/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `p` · retry count changed · aspiration events differ |
| 3948943232/1015 | `vervembus` /vɚˈvɛm.bəs/ · root 3 · `V ER V EH M B AH S` · fold 3 / 1203 peers · U 1.309 / 4.572 · B 1.030 / 13.965 · T -3.266 / 1.164 | `seluction` /səˈlʌk.ʃən/ · root 3 · `S AH L AH K SH AH N` · fold 3 / 1203 peers · U 1.622 / 98.088 · B 1.109 / 97.340 · T -1.954 / 81.297 | 83.375 | 0.079165 | Position 1 · `V ER` 63/45888 → `S AH` 528/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `s` · retry count changed · boundary events differ |
| 3921817393/2732 | `sperbugies` /spɚˈbu.dʒi:z/ · root 3 · `S P ER B UW JH IY Z` · fold 1 / 1121 peers · U 1.309 / 5.085 · B 1.019 / 4.103 · T -3.348 / 0.624 | `quarration` /kʰwɪˈreɪ.ʃən/ · root 3 · `K W IH R EY SH AH N` · fold 4 / 1188 peers · U 1.411 / 33.923 · B 1.087 / 86.111 · T -1.992 / 76.347 | 82.008 | 0.067605 (different held-out models, folds 1 → 4) | Position 1 · `S P` 458/45888 → `K W` 209/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/5749 | `spismolot` /spɪˈsmɑ.lət/ · root 3 · `S P IH S M AA L AH T` · fold 1 / 846 peers · U 1.530 / 54.846 · B 1.039 / 13.121 · T -2.428 / 21.040 | `trenuction` /tʰrɪˈnʌk.ʃən/ · root 3 · `T R IH N AH K SH AH N` · fold 3 / 889 peers · U 1.589 / 72.778 · B 1.136 / 93.588 · T -2.078 / 57.818 | 80.468 | 0.096483 (different held-out models, folds 1 → 3) | Position 1 · `S P` 458/45888 → `T R` 562/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `t` · retry count changed · aspiration events differ |
| 3948943232/8068 | `clierager` /kʰlaɪˈrɑ.gɚ/ · root 3 · `K L AY R AA G ER` · fold 3 / 1430 peers · U 1.251 / 6.294 · B 1.013 / 4.266 · T -3.304 / 2.308 | `trereneur` /ˌtʰri:.rəˈnɚ/ · root 3 · `T R IY R AH N ER` · fold 2 / 1367 peers · U 1.419 / 69.349 · B 1.066 / 84.418 · T -2.697 / 14.923 | 80.153 | 0.053789 (different held-out models, folds 3 → 2) | Position 1 · `K L` 333/45888 → `T R` 562/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `t` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/8462 | `killontic` /ˈkʰɪ.lən.tɪk/ · root 3 · `K IH L AH N T IH K` · fold 3 / 1203 peers · U 1.651 / 98.919 · B 1.103 / 95.262 · T -2.228 / 45.802 | `giffeluute` /ˈgɪ.flə.wut/ · root 3 · `G IH F L AH W UW T` · fold 1 / 1121 peers · U 1.433 / 43.443 · B 1.019 / 3.657 · T -3.864 / 0.000 | -91.604 | -0.084338 (different held-out models, folds 3 → 1) | Position 1 · `K IH` 92/45888 → `G IH` 71/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `g` · retry count changed · aspiration events differ |
| 3921817393/1986 | `buineny` /ˈbɪ.nə.ni:/ · root 3 · `B IH N AH N IY` · fold 4 / 1540 peers · U 1.475 / 98.571 · B 1.058 / 91.169 · T -2.819 / 13.247 | `toughafer` /ˈtʰuˌgæ.fɚ/ · root 3 · `T UW G AE F ER` · fold 1 / 1541 peers · U 1.145 / 0.584 · B 1.003 / 0.260 · T -3.804 / 0.389 | -90.909 | -0.055037 (different held-out models, folds 4 → 1) | Position 1 · `B IH` 286/45888 → `T UW` 68/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `t` · retry count changed · aspiration events differ |
| 69212153/259 | `intitia` /ɪnˈtʰɪ.ʃə/ · root 3 · `IH N T IH SH AH` · fold 3 / 1578 peers · U 1.380 / 81.622 · B 1.063 / 94.487 · T -2.602 / 22.433 | `ecalder` /ɪˈkʰeɪl.dɚ/ · root 3 · `IH K EY L D ER` · fold 0 / 1543 peers · U 1.218 / 8.360 · B 1.011 / 9.332 · T -2.685 / 19.507 | -85.154 | -0.051491 (different held-out models, folds 3 → 0) | Position 1 · `IH N` 1425/45888 → `IH K` 244/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, coda 1 before `n`, after absent · retry count changed · aspiration events differ |
| 3921817393/1261 | `anotchen` /əˈnɑ.tʃən/ · root 3 · `AH N AA CH AH N` · fold 4 / 1540 peers · U 1.330 / 58.442 · B 1.052 / 83.312 · T -2.529 / 29.286 | `abervush` /ˈæ.bɚˌvʊʃ/ · root 3 · `AE B ER V UH SH` · fold 3 / 1578 peers · U 1.081 / 0.000 · B 1.002 / 0.063 · T -4.312 / 0.127 · rare `V UH` | -83.248 | -0.050090 (different held-out models, folds 4 → 3) | Position 1 · `AH N` 885/45888 → `AE B` 76/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `æ` · retry count changed |
| 2089697863/6197 | `cheedunlons` /tʃi:ˈdʌn.lənz/ · root 3 · `CH IY D AH N L AH N Z` · fold 0 / 880 peers · U 1.638 / 90.227 · B 1.121 / 87.841 · T -2.969 / 2.386 | `sarthoprins` /ˈsɚ.θə.prɪnz/ · root 3 · `S ER TH AH P R IH N Z` · fold 3 / 889 peers · U 1.585 / 71.429 · B 1.034 / 5.512 · T -3.107 / 1.125 | -82.329 | -0.087079 (different held-out models, folds 0 → 3) | Position 1 · `CH IY` 41/45888 → `S ER` 197/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `tʃ`, after `s` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/2972 | `ebemouford` /əˈbɪ.mə.fɚd/ · root 4 · `AH B IH M AH F ER D` · fold 0 / 1228 peers · U 1.338 / 11.726 · B 1.024 / 8.469 · T -2.780 / 7.410 | `inegation` /ˌɪ.nəˈgeɪ.ʃən/ · root 4 · `IH N AH G EY SH AH N` · fold 0 / 1228 peers · U 1.420 / 37.378 · B 1.114 / 98.046 · T -1.712 / 97.068 | 89.577 | 0.089765 | Position 1 · `AH B` 191/45888 → `IH N` 1425/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 2, onset 1 before `b`, after `n` · retry count changed |
| 3921817393/4471 | `monceboviz` /mənˈtʃɛ.bəʊ.vɪz/ · root 4 · `M AH N CH EH B OW V IH Z` · fold 0 / 546 peers · U 1.459 / 6.593 · B 1.046 / 6.960 · T -3.592 / 0.549 | `mammonyption` /ˌmæ.məˈnɪp.ʃən/ · root 4 · `M AE M AH N IH P SH AH N` · fold 0 / 546 peers · U 1.697 / 82.418 · B 1.184 / 95.421 · T -2.192 / 37.729 | 88.462 | 0.138800 | Position 1 · `M AH` 355/45888 → `M AE` 325/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `æ` · retry count changed |
| 69212153/3967 | `sabisaket` /ˌsæ.bɪˈseɪ.kət/ · root 4 · `S AE B IH S EY K AH T` · fold 0 / 880 peers · U 1.604 / 81.591 · B 1.033 / 6.705 · T -3.033 / 1.932 | `sabisation` /ˌsæ.bɪˈseɪ.ʃən/ · root 4 · `S AE B IH S EY SH AH N` · fold 4 / 906 peers · U 1.588 / 75.828 · B 1.124 / 89.514 · T -2.482 / 16.446 | 82.810 | 0.090803 (different held-out models, folds 0 → 4) | Position 6 · `EY K` 32/23968 → `EY SH` 196/23968 | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `k`, after `ʃ` · aspiration events differ |
| 3948943232/8564 | `tenermayhit` /ˌtʰɛ.nɚˈmeɪ.hət/ · root 4 · `T EH N ER M EY HH AH T` · fold 2 / 870 peers · U 1.537 / 56.552 · B 1.035 / 10.115 · T -3.447 / 0.575 · rare `EY HH` | `tenermation` /ˌtʰɛ.nɚˈmeɪ.ʃən/ · root 4 · `T EH N ER M EY SH AH N` · fold 4 / 906 peers · U 1.551 / 60.486 · B 1.131 / 92.274 · T -2.232 / 38.742 | 82.159 | 0.095884 (different held-out models, folds 2 → 4) | Position 6 · `EY HH` 0/23968 → `EY SH` 196/23968 | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `h`, after `ʃ` |
| 3921817393/9310 | `yincesigzere` /ˌjɪnˈsɛˌzaɪˌzɛr/ · root 4 · `Y IH N S EH Z AY Z EH R` · fold 0 / 546 peers · U 1.465 / 7.692 · B 1.042 / 5.678 · T -5.076 / 0.000 | `domemection` /ˌdɑ.məˈmɛk.ʃən/ · root 4 · `D AA M AH M EH K SH AH N` · fold 2 / 578 peers · U 1.624 / 56.401 · B 1.155 / 85.467 · T -2.206 / 33.910 | 79.789 | 0.112793 (different held-out models, folds 0 → 2) | Position 1 · `Y IH` 10/45888 → `D AA` 120/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `j`, after `d` · retry count changed · boundary events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/1779 | `dederfician` /ˌdɛ.dɚˈfɪ.ʃən/ · root 4 · `D EH D ER F IH SH AH N` · fold 4 / 906 peers · U 1.560 / 63.687 · B 1.125 / 89.956 · T -2.216 / 41.060 | `dederfejured` /ˌdɛ.dɚˈfɪ.dʒɚd/ · root 4 · `D EH D ER F IH JH ER D` · fold 3 / 889 peers · U 1.415 / 11.699 · B 1.023 / 2.475 · T -2.932 / 2.587 | -87.481 | -0.101686 (different held-out models, folds 4 → 3) | Position 6 · `IH SH` 116/23968 → `IH JH` 43/23968 | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `ʃ`, after `dʒ` |
| 2089697863/5549 | `dupregation` /ˌdu.pʰrəˈgæ.ʃən/ · root 4 · `D UW P R AH G AE SH AH N` · fold 4 / 556 peers · U 1.557 / 31.835 · B 1.145 / 80.396 · T -2.580 / 6.295 | `dupregasm` /ˌdu.pʰrəˈgæ.zəm/ · root 4 · `D UW P R AH G AE Z AH M` · fold 4 / 556 peers · U 1.532 / 24.101 · B 1.035 / 2.518 · T -2.639 / 5.396 | -77.878 | -0.109252 | Position 7 · `AE SH` 5/16836 → `AE Z` 5/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `ʃ`, after `z` |
| 3948943232/7111 | `epodundant` /ˈɛ.pəˌdʌn.dənt/ · root 4 · `EH P AH D AH N D AH N T` · fold 0 / 546 peers · U 1.695 / 81.685 · B 1.162 / 88.278 · T -2.290 / 26.557 | `illontasix` /əˌləʊnˈtʰeɪ.sɪks/ · root 4 · `AH L OW N T EY S IH K S` · fold 2 / 578 peers · U 1.513 / 19.031 · B 1.049 / 10.900 · T -3.229 / 0.692 | -77.379 | -0.112661 (different held-out models, folds 0 → 2) | Position 1 · `EH P` 39/45888 → `AH L` 103/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɪ` · retry count changed · aspiration events differ |
| 69212153/6485 | `unthramation` /ənˈθræ.mə.ʃən/ · root 4 · `AH N TH R AE M AH SH AH N` · fold 0 / 546 peers · U 1.577 / 35.348 · B 1.157 / 86.264 · T -2.545 / 6.044 | `unthramousam` /ənˈθræ.mə.zəm/ · root 4 · `AH N TH R AE M AH Z AH M` · fold 4 / 556 peers · U 1.547 / 28.597 · B 1.051 / 12.410 · T -2.593 / 6.115 | -73.854 | -0.105494 (different held-out models, folds 0 → 4) | Position 7 · `AH SH` 3/16836 → `AH Z` 83/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 4, onset 1 before `ʃ`, after `z` |
| 3921817393/939 | `dizillelin` /daɪˈzɪ.lə.lən/ · root 4 · `D AY Z IH L AH L AH N` · fold 2 / 870 peers · U 1.630 / 89.540 · B 1.131 / 91.954 · T -2.706 / 5.977 | `dizillibut` /daɪˈzɪ.lə.bət/ · root 4 · `D AY Z IH L AH B AH T` · fold 1 / 846 peers · U 1.595 / 79.078 · B 1.047 / 21.395 · T -2.314 / 31.442 | -70.559 | -0.084197 (different held-out models, folds 2 → 1) | Position 6 · `AH L` 783/23968 → `AH B` 152/23968 | Same winning attempt 1 · `engineDraws` (after), syllable 4, onset 1 before `l`, after `b` |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/9048 | `enedicoarum` /ˌɛ.nəˈdɪ.kʰəʊ.rəm/ · root 5 · `EH N AH D IH K OW R AH M` · fold 2 / 578 peers · U 1.463 / 10.381 · B 1.043 / 7.093 · T -3.593 / 0.000 | `enedecocian` /ˌɛ.nəˈdɪ.kʰəʊ.ʃən/ · root 5 · `EH N AH D IH K OW SH AH N` · fold 1 / 571 peers · U 1.552 / 28.196 · B 1.155 / 85.464 · T -2.659 / 6.305 | 78.371 | 0.111905 (different held-out models, folds 2 → 1) | Position 7 · `OW R` 0/16836 → `OW SH` 2/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 5, onset 1 before `r`, after `ʃ` |
| 2089697863/8565 | `illulegisms` /ˌɪ.lə.ləˈdʒɪ.zəmz/ · root 5 · `IH L AH L AH JH IH Z AH M Z` · fold 2 / 347 peers · U 1.708 / 58.213 · B 1.056 / 5.187 · T -2.233 / 22.767 | `illulegicians` /ˌɪ.lə.ləˈdʒɪ.ʃənz/ · root 5 · `IH L AH L AH JH IH SH AH N Z` · fold 2 / 347 peers · U 1.733 / 68.300 · B 1.185 / 81.556 · T -2.310 / 16.715 | 76.369 | 0.128886 | Position 7 · `IH Z` 180/16836 → `IH SH` 70/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 5, onset 1 before `z`, after `ʃ` |
| 3921817393/5718 | `gehencipainic` /dʒəˈhɛn.səˌpʰeɪ.nɪk/ · root 5 · `JH AH HH EH N S AH P EY N IH K` · fold 3 / 200 peers · U 1.614 / 13.000 · B 1.054 / 4.000 · T -2.865 / 0.500 | `gehencipation` /dʒəˈhɛn.səˌpʰeɪ.ʃən/ · root 5 · `JH AH HH EH N S AH P EY SH AH N` · fold 0 / 210 peers · U 1.654 / 17.619 · B 1.189 / 68.571 · T -2.568 / 5.238 | 64.571 | 0.135242 (different held-out models, folds 3 → 0) | Position 9 · `EY N` 4/6469 → `EY SH` 133/6469 | Same winning attempt 2 · `engineDraws` (after), syllable 5, onset 1 before `n`, after `ʃ` |
| 3921817393/8696 | `mokitterootic` /ˌməʊ.kɪˈtʰɪ.ru.tɪk/ · root 5 · `M OW K IH T IH R UW T IH K` · fold 1 / 376 peers · U 1.589 / 20.745 · B 1.086 / 22.340 · T -2.706 / 2.394 | `mokitterucian` /ˌməʊ.kəˈtʰɪ.ru.ʃən/ · root 5 · `M OW K AH T IH R UW SH AH N` · fold 0 / 353 peers · U 1.713 / 61.756 · B 1.187 / 84.136 · T -2.934 / 0.850 | 61.796 | 0.100991 (different held-out models, folds 1 → 0) | Position 3 · `K IH` 121/43486 → `K AH` 515/43486 | Same winning attempt 4 · `engineDraws` (after), syllable 5, onset 1 before `t`, after `ʃ` · aspiration events differ |
| 2089697863/7849 | `rereversoused` /rɪˈrɪ.vɚˌsaʊ.zəd/ · root 5 · `R IH R IH V ER S AW Z AH D` · fold 4 / 374 peers · U 1.694 / 53.476 · B 1.040 / 2.674 · T -3.357 / 0.000 | `sollotimating` /ˌsɑ.lə.tʰɪˈmeɪ.tɪŋ/ · root 5 · `S AA L AH T IH M EY T IH NG` · fold 2 / 347 peers · U 1.780 / 86.167 · B 1.155 / 63.401 · T -2.076 / 42.075 | 60.727 | 0.114257 (different held-out models, folds 4 → 2) | Position 1 · `R IH` 635/45888 → `S AA` 95/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · retry count changed · boundary events differ · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/1214 | `collelessimans` /kʰəˈlɛ.ləˌsaɪ.mənz/ · root 5 · `K AH L EH L AH S AY M AH N Z` · fold 1 / 200 peers · U 1.899 / 90.500 · B 1.219 / 79.000 · T -2.306 / 17.000 | `collelessirobs` /kʰəˈlɛ.ləˌsaɪ.rəbz/ · root 5 · `K AH L EH L AH S AY R AH B Z` · fold 0 / 210 peers · U 1.787 / 54.762 · B 1.081 / 15.714 · T -2.501 / 7.619 | -63.286 | -0.138024 (different held-out models, folds 1 → 0) | Position 8 · `AY M` 0/10860 → `AY R` 0/10860 | Same winning attempt 0 · `engineDraws` (after), syllable 5, onset 1 before `m`, after `r` |
| 101601885/2016 | `begemeritan` /ˌbɪ.gəˈmɛ.rə.tən/ · root 5 · `B IH G AH M EH R AH T AH N` · fold 4 / 374 peers · U 1.836 / 94.118 · B 1.150 / 63.102 · T -2.316 / 15.241 | `begemeribic` /ˌbɪ.gəˈmɛ.rə.bɪk/ · root 5 · `B IH G AH M EH R AH B IH K` · fold 2 / 347 peers · U 1.607 / 21.037 · B 1.064 / 8.357 · T -2.401 / 10.951 | -54.744 | -0.085871 (different held-out models, folds 4 → 2) | Position 8 · `AH T` 131/10860 → `AH B` 98/10860 | Same winning attempt 1 · `engineDraws` (after), syllable 5, onset 1 before `t`, after `b` · aspiration events differ |
| 2089697863/1139 | `vitatescationing` /vɪˈtʰeɪ.tʰəˌskeɪ.ʃən.ɪŋ/ · root 5 · `V IH T EY T AH S K EY SH AH N IH NG` · fold 0 / 32 peers · U 1.869 / 46.875 · B 1.259 / 68.750 · T -2.039 / 50.000 | `curvertarmualing` /kʰɚ.vɚˈtʰɑr.mə.wəl.ɪŋ/ · root 5 · `K ER V ER T AA R M AH W AH L IH NG` · fold 3 / 46 peers · U 1.759 / 10.870 · B 1.120 / 15.217 · T -2.924 / 0.000 | -53.533 | -0.138700 (different held-out models, folds 0 → 3) | Position 1 · `V IH` 122/45888 → `K ER` 129/45888 | Different winning attempts (before 4, after 0) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `k` · retry count changed · aspiration events differ |
| 69212153/2784 | `shinocarcalanomy` /ˌʃaɪ.nə.kʰɑrˈkʰeɪ.lə.nə.mi:/ · root 7 · `SH AY N AH K AA R K EY L AH N AH M IY` · fold 3 / 25 peers · U 1.939 / 52.000 · B 1.197 / 56.000 · T -2.714 / 4.000 | `malevotetnocisy` /ˌmæ.ləˌvəʊ.tʰətˈnɑ.sə.si:/ · root 7 · `M AE L AH V OW T AH T N AA S AH S IY` · fold 3 / 25 peers · U 2.142 / 100.000 · B 1.072 / 4.000 · T -2.802 / 4.000 | -52.000 | -0.125292 | Position 1 · `SH AY` 17/45888 → `M AE` 325/45888 | Different winning attempts (before 0, after 14) · `engineDraws` (after), syllable 1, onset 1 before `ʃ`, after `m` · aspiration events differ |
| 101601885/2113 | `metanyhotons` /məˌtʰɛ.ni:ˈhɑ.tənz/ · root 5 · `M AH T EH N IY HH AA T AH N Z` · fold 2 / 214 peers · U 1.772 / 48.598 · B 1.165 / 57.009 · T -2.715 / 1.869 | `murmonaticasses` /mɚˈmɑ.nəˌtʃɪ.kʰəs.ɪz/ · root 5 · `M ER M AA N AH CH IH K AH S IH Z` · fold 1 / 100 peers · U 1.829 / 46.000 · B 1.078 / 6.000 · T -2.920 / 0.000 | -51.009 | -0.086959 (different held-out models, folds 2 → 1) | Position 1 · `M AH` 355/45888 → `M ER` 78/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɚ` · retry count changed · boundary events differ · aspiration events differ |
