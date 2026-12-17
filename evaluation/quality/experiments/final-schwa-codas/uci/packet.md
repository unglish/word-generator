# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `merge-base-800f5a9a46ff` | `800f5a9a46ff15ef2ded872f8cc8928e3168beb1` (clean) · source `e3ae78a8f706b66a89effd62204ee7c5861c88ce1f62441e1c1043dea2131f2c` | `0d25b5dfc4cc011a0684378ae577f0114d07688a6bbe003ef62f5ba5a936e4bb` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `candidate-800f5a9a46ff` | `800f5a9a46ff15ef2ded872f8cc8928e3168beb1` (dirty) · source `39de106a7d3fd929d98d2f70d6132ded0127719ff88dc4974c9b6c2cbca3061a` | `2b236f361a98ad44159b13dd6fec90edeeb7a03ccfd32215ac28cfec1f8c78e1` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `3f8db814dbb94350e2dd189dca2be5f54b8849ac609e2d0f58d21a3198ead464`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `da687b83ba8ee44e17a50ad79f8783e02ac1c8388bc458884b99b1e46ac1a06d`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 2437 | 2437 | 2437 | 2437/50000 | 0 | 0 | 341 |
| Before root 1 | 10710 | 0 | 0 | 0 | 0/10710 | 0 | 0 | 0 |
| Before root 2 | 26554 | 1305 | 1305 | 1305 | 1305/26554 | 0 | 0 | 250 |
| Before root 3 | 8769 | 695 | 695 | 695 | 695/8769 | 0 | 0 | 48 |
| Before root 4 | 2969 | 303 | 303 | 303 | 303/2969 | 0 | 0 | 23 |
| Before root 5+ | 998 | 134 | 134 | 134 | 134/998 | 0 | 0 | 20 |
| Seed 69212153 | 10000 | 499 | 499 | 499 | 499/10000 | 0 | 0 | 73 |
| Seed 101601885 | 10000 | 480 | 480 | 480 | 480/10000 | 0 | 0 | 61 |
| Seed 3921817393 | 10000 | 449 | 449 | 449 | 449/10000 | 0 | 0 | 54 |
| Seed 3948943232 | 10000 | 502 | 502 | 502 | 502/10000 | 0 | 0 | 72 |
| Seed 2089697863 | 10000 | 507 | 507 | 507 | 507/10000 | 0 | 0 | 81 |

Showing 20 of 2437 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/17 | `strobsens` /ˈstrɑb.sənz/ | `strobsuses` /ˈstrɑb.səs.ɪz/ | spelling, IPA, projected phones | Same winning attempt 3 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `s` · aspiration events differ |
| 69212153/39 | `ausinen` /ˈɑz.nən/ | `ausinet` /ˈɑz.nət/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `t` |
| 69212153/72 | `muncocious` /ˈmʌŋ.əʊ.ʃəs/ | `mungotion` /ˈmʌŋ.əʊ.ʃən/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `s`, after `n` |
| 69212153/75 | `sulpsoning` /ˈsʌlp.sən.ɪŋ/ | `sulpsoming` /ˈsʌlp.səm.ɪŋ/ | spelling, IPA, projected phones | Same winning attempt 2 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `m` |
| 69212153/95 | `pimpened` /ˈpʰɪm.pənd/ | `pimpled` /ˈpʰɪm.pəld/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `l` |
| 69212153/165 | `enained` /ˈɛ.nənd/ | `enoused` /ˈɛ.nəst/ | spelling, IPA, projected phones | Same winning attempt 3 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `s` |
| 69212153/166 | `hadhousan` /ˈhɑdˌhaʊ.zən/ | `hadhousam` /ˈhɑdˌhaʊ.zəm/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `m` |
| 69212153/183 | `faschal` /ˈfæ.ʃəl/ | `fashion` /ˈfæ.ʃən/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `l`, after `n` |
| 69212153/219 | `foratied` /fɔˈreɪ.ʃəd/ | `foration` /fɔˈreɪ.ʃən/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `d`, after `n` |
| 69212153/250 | `tirbin` /ˈtʰaɪr.bən/ | `tirble` /ˈtʰaɪr.bəl/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `l` |
| 69212153/271 | `sightlan` /ˈsaɪt.lən/ | `sightlas` /ˈsaɪt.ləs/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `s` |
| 69212153/283 | `whirlains` /ˈwɚ.lənz/ | `whirleps` /ˈwɚ.ləps/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `p` |
| 69212153/344 | `unhomelemned` /ˌʌnˈhʌm.ləmd/ | `unhomelened` /ˌʌnˈhʌm.lənd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `m`, after `n` |
| 69212153/346 | `doughes` /ˈdʌ.fəz/ | `duffed` /ˈdʌ.fəd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `z`, after `d` |
| 69212153/360 | `tactiocks` /ˈtʰæk.ʃəks/ | `tactions` /ˈtʰæk.ʃənz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `k`, after `n` |
| 69212153/400 | `dullan` /ˈdʊ.lən/ | `dullate` /ˈdʊ.lət/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `t` |
| 69212153/410 | `pacious` /ˈpʰeɪ.ʃəs/ | `pation` /ˈpʰeɪ.ʃən/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `s`, after `n` |
| 69212153/420 | `hassel` /ˈhæ.səl/ | `hassage` /ˈhæ.sədʒ/ | spelling, IPA, projected phones | Same winning attempt 2 · `engineDraws` (after), syllable 2, coda 1 before `l`, after `dʒ` |
| 69212153/421 | `crotarkened` /ˈkʰrʌˌtʰɑr.kənd/ | `crotarcled` /ˈkʰrʌˌtʰɑr.kəld/ | spelling, IPA, projected phones | Same winning attempt 2 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `l` |
| 69212153/429 | `sonnaned` /ˈsʌ.nənd/ | `sunaced` /ˈsʌ.nəst/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `n`, after `s` |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280989 adjacent tokens and after had 281026. Repeats count at every position within a word.

510 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH L` | 4757 | 4962 | +205 | 169.295 | 176.567 |
| `AH T` | 2061 | 2126 | +65 | 73.348 | 75.651 |
| `AH JH` | 599 | 641 | +42 | 21.318 | 22.809 |
| `L Z` | 852 | 879 | +27 | 30.321 | 31.278 |
| `S IH` | 1972 | 1997 | +25 | 70.181 | 71.061 |
| `AH N` | 8199 | 7871 | -328 | 291.791 | 280.081 |
| `N Z` | 1396 | 1304 | -92 | 49.682 | 46.401 |
| `AH M` | 2077 | 1993 | -84 | 73.917 | 70.919 |
| `N IH` | 1272 | 1228 | -44 | 45.269 | 43.697 |
| `Z AH` | 730 | 701 | -29 | 25.980 | 24.944 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 2 | 47.661 | 43.305 | 6974/49998 | 50000 | 0 | 2 | 47.662 | 43.033 | 7015/49998 | 0.001 | -0.272 | 0.082 |
| 1 | 10710 | 0 | 0 | 50.746 | 54.030 | 697/10710 | 10710 | 0 | 0 | 50.746 | 54.030 | 697/10710 | 0.000 | 0.000 | 0.000 |
| 2 | 26554 | 0 | 0 | 49.542 | 43.624 | 3508/26554 | 26554 | 0 | 0 | 49.657 | 43.662 | 3512/26554 | 0.115 | 0.038 | 0.015 |
| 3 | 8769 | 0 | 0 | 44.013 | 36.111 | 1633/8769 | 8769 | 0 | 0 | 44.057 | 35.993 | 1641/8769 | 0.044 | -0.118 | 0.091 |
| 4 | 2969 | 0 | 0 | 33.563 | 27.461 | 785/2969 | 2969 | 0 | 0 | 33.100 | 26.884 | 800/2969 | -0.463 | -0.577 | 0.505 |
| 5+ | 998 | 0 | 2 | 29.735 | 21.462 | 351/996 | 998 | 0 | 2 | 29.680 | 20.130 | 365/996 | -0.055 | -1.332 | 1.406 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 19.789 | 18039/49998 (36.08%) | 1077/50000 (2.15%) | 3448/50000 (6.90%) | 3046/50000 (6.09%) | 0.71% to 1.11% (mean 0.95%) per seed | 0.90% to 1.21% (mean 1.08%) per seed |
| Pooled | after | 20.264 | 17789/49998 (35.58%) | 1074/50000 (2.15%) | 3474/50000 (6.95%) | 3088/50000 (6.18%) | 0.75% to 1.17% (mean 1.02%) per seed | 0.92% to 1.31% (mean 1.14%) per seed |
| Seed 69212153 | before | 20.140 | 3536/10000 (35.36%) | 202/10000 (2.02%) | 692/10000 (6.92%) | 614/10000 (6.14%) | 100/10000 (1.00%) | 108/10000 (1.08%) |
| Seed 69212153 | after | 20.691 | 3490/10000 (34.90%) | 203/10000 (2.03%) | 695/10000 (6.95%) | 620/10000 (6.20%) | 110/10000 (1.10%) | 116/10000 (1.16%) |
| Seed 101601885 | before | 20.772 | 3515/10000 (35.15%) | 235/10000 (2.35%) | 693/10000 (6.93%) | 584/10000 (5.84%) | 86/10000 (0.86%) | 101/10000 (1.01%) |
| Seed 101601885 | after | 21.280 | 3475/10000 (34.75%) | 236/10000 (2.36%) | 705/10000 (7.05%) | 600/10000 (6.00%) | 95/10000 (0.95%) | 108/10000 (1.08%) |
| Seed 3921817393 | before | 19.577 | 3680/10000 (36.80%) | 226/10000 (2.26%) | 689/10000 (6.89%) | 613/10000 (6.13%) | 111/10000 (1.11%) | 118/10000 (1.18%) |
| Seed 3921817393 | after | 20.117 | 3624/10000 (36.24%) | 228/10000 (2.28%) | 694/10000 (6.94%) | 622/10000 (6.22%) | 117/10000 (1.17%) | 124/10000 (1.24%) |
| Seed 3948943232 | before | 19.069 | 3695/10000 (36.95%) | 206/10000 (2.06%) | 697/10000 (6.97%) | 633/10000 (6.33%) | 106/10000 (1.06%) | 121/10000 (1.21%) |
| Seed 3948943232 | after | 19.376 | 3651/10000 (36.51%) | 204/10000 (2.04%) | 700/10000 (7.00%) | 639/10000 (6.39%) | 113/10000 (1.13%) | 131/10000 (1.31%) |
| Seed 2089697863 | before | 19.482 | 3613/9998 (36.14%) | 208/10000 (2.08%) | 677/10000 (6.77%) | 602/10000 (6.02%) | 71/10000 (0.71%) | 90/10000 (0.90%) |
| Seed 2089697863 | after | 20.034 | 3549/9998 (35.50%) | 203/10000 (2.03%) | 680/10000 (6.80%) | 607/10000 (6.07%) | 75/10000 (0.75%) | 92/10000 (0.92%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 19.069 to 20.772 (mean 19.808) | 19.376 to 21.280 (mean 20.300) | 0.307 to 0.552 (mean 0.491) | 0.475 |
| T < 10 | 35.15% to 36.95% (mean 36.08%) | 34.75% to 36.51% (mean 35.58%) | -0.64 to -0.40 (mean -0.50) | -0.50 |
| Rare pair | 2.02% to 2.35% (mean 2.15%) | 2.03% to 2.36% (mean 2.15%) | -0.05 to +0.02 (mean -0.01) | -0.01 |
| Dictionary pronunciation | 6.77% to 6.97% (mean 6.90%) | 6.80% to 7.05% (mean 6.95%) | +0.03 to +0.12 (mean +0.05) | +0.05 |
| Dictionary spelling | 5.84% to 6.33% (mean 6.09%) | 6.00% to 6.39% (mean 6.18%) | +0.05 to +0.16 (mean +0.08) | +0.08 |
| Duplicate spelling | 0.71% to 1.11% (mean 0.95%) | 0.75% to 1.17% (mean 1.02%) | +0.04 to +0.10 (mean +0.07) | — |
| Duplicate IPA | 0.90% to 1.21% (mean 1.08%) | 0.92% to 1.31% (mean 1.14%) | +0.02 to +0.10 (mean +0.07) | — |

128 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `NG AH` | 4 | 113 | 113 |
| before | `L L` | 3 | 93 | 87 |
| before | `ZH M` | 1 | 73 | 70 |
| before | `EH HH` | 0 | 51 | 52 |
| before | `NG EY` | 1 | 33 | 35 |
| before | `NG IY` | 3 | 26 | 26 |
| before | `V UW` | 2 | 26 | 25 |
| before | `NG OW` | 2 | 24 | 24 |
| before | `Y EY` | 4 | 24 | 24 |
| before | `Y AY` | 1 | 20 | 20 |
| after | `NG AH` | 4 | 113 | 113 |
| after | `L L` | 3 | 93 | 87 |
| after | `ZH M` | 1 | 73 | 70 |
| after | `EH HH` | 0 | 51 | 52 |
| after | `NG EY` | 1 | 33 | 35 |
| after | `NG IY` | 3 | 26 | 26 |
| after | `V UW` | 2 | 26 | 25 |
| after | `NG OW` | 2 | 24 | 24 |
| after | `Y EY` | 4 | 24 | 24 |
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
| All | -0.053 to 0.056 (5 seeds) | -0.468 to -0.024 (5 seeds) | 0.060 to 0.100 (5 seeds) |
| 1 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 2 | -0.011 to 0.281 (5 seeds) | -0.147 to 0.176 (5 seeds) | -0.038 to 0.076 (5 seeds) |
| 3 | -0.218 to 0.388 (5 seeds) | -0.572 to 0.245 (5 seeds) | -0.058 to 0.174 (5 seeds) |
| 4 | -1.740 to 0.204 (5 seeds) | -0.977 to -0.292 (5 seeds) | 0.000 to 1.010 (5 seeds) |
| 5+ | -0.840 to 0.658 (5 seeds) | -2.587 to 0.144 (5 seeds) | 0.000 to 3.535 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.630 | 43.221 | 1421/10000 | 10000 | 0 | 0 | 47.662 | 43.042 | 1431/10000 | 0.032 | -0.179 | 0.100 |
| 1 | 2120 | 0 | 0 | 51.296 | 54.826 | 137/2120 | 2120 | 0 | 0 | 51.296 | 54.826 | 137/2120 | 0.000 | 0.000 | 0.000 |
| 2 | 5337 | 0 | 0 | 49.751 | 43.916 | 728/5337 | 5337 | 0 | 0 | 50.032 | 44.092 | 728/5337 | 0.281 | 0.176 | 0.000 |
| 3 | 1729 | 0 | 0 | 42.337 | 33.746 | 322/1729 | 1729 | 0 | 0 | 42.556 | 33.746 | 325/1729 | 0.219 | 0.000 | 0.174 |
| 4 | 616 | 0 | 0 | 34.435 | 24.864 | 167/616 | 616 | 0 | 0 | 34.389 | 24.572 | 167/616 | -0.045 | -0.292 | 0.000 |
| 5+ | 198 | 0 | 0 | 28.095 | 21.556 | 67/198 | 198 | 0 | 0 | 28.754 | 19.124 | 74/198 | 0.658 | -2.433 | 3.535 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.979 | 42.951 | 1395/10000 | 10000 | 0 | 0 | 47.959 | 42.926 | 1403/10000 | -0.020 | -0.024 | 0.080 |
| 1 | 2195 | 0 | 0 | 49.937 | 54.030 | 151/2195 | 2195 | 0 | 0 | 49.937 | 54.030 | 151/2195 | 0.000 | 0.000 | 0.000 |
| 2 | 5298 | 0 | 0 | 50.065 | 43.434 | 688/5298 | 5298 | 0 | 0 | 50.162 | 43.464 | 692/5298 | 0.097 | 0.030 | 0.076 |
| 3 | 1724 | 0 | 0 | 44.858 | 36.004 | 334/1724 | 1724 | 0 | 0 | 44.701 | 35.649 | 333/1724 | -0.157 | -0.355 | -0.058 |
| 4 | 578 | 0 | 0 | 33.425 | 28.128 | 154/578 | 578 | 0 | 0 | 33.629 | 27.151 | 156/578 | 0.204 | -0.977 | 0.346 |
| 5+ | 205 | 0 | 0 | 29.412 | 20.430 | 68/205 | 205 | 0 | 0 | 28.571 | 20.430 | 71/205 | -0.840 | 0.000 | 1.463 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.668 | 43.019 | 1394/10000 | 10000 | 0 | 0 | 47.724 | 42.877 | 1403/10000 | 0.056 | -0.142 | 0.090 |
| 1 | 2145 | 0 | 0 | 52.398 | 53.881 | 141/2145 | 2145 | 0 | 0 | 52.398 | 53.881 | 141/2145 | 0.000 | 0.000 | 0.000 |
| 2 | 5241 | 0 | 0 | 48.994 | 43.285 | 681/5241 | 5241 | 0 | 0 | 49.080 | 43.427 | 684/5241 | 0.086 | 0.142 | 0.057 |
| 3 | 1792 | 0 | 0 | 44.537 | 38.311 | 325/1792 | 1792 | 0 | 0 | 44.626 | 38.187 | 326/1792 | 0.089 | -0.124 | 0.056 |
| 4 | 613 | 0 | 0 | 32.336 | 26.629 | 167/613 | 613 | 0 | 0 | 31.818 | 26.241 | 169/613 | -0.518 | -0.388 | 0.326 |
| 5+ | 209 | 0 | 0 | 27.378 | 21.000 | 80/209 | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 0.000 | -1.374 | 1.435 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.391 | 43.317 | 1395/10000 | 10000 | 0 | 0 | 47.377 | 42.849 | 1401/10000 | -0.014 | -0.468 | 0.060 |
| 1 | 2096 | 0 | 0 | 50.093 | 53.635 | 126/2096 | 2096 | 0 | 0 | 50.093 | 53.635 | 126/2096 | 0.000 | 0.000 | 0.000 |
| 2 | 5359 | 0 | 0 | 49.316 | 43.528 | 701/5359 | 5359 | 0 | 0 | 49.305 | 43.381 | 700/5359 | -0.011 | -0.147 | -0.019 |
| 3 | 1759 | 0 | 0 | 43.526 | 35.744 | 335/1759 | 1759 | 0 | 0 | 43.308 | 35.172 | 337/1759 | -0.218 | -0.572 | 0.114 |
| 4 | 568 | 0 | 0 | 34.310 | 27.716 | 150/568 | 568 | 0 | 0 | 33.077 | 26.884 | 155/568 | -1.233 | -0.832 | 0.880 |
| 5+ | 218 | 0 | 0 | 31.298 | 22.782 | 83/218 | 218 | 0 | 0 | 31.216 | 22.926 | 83/218 | -0.082 | 0.144 | 0.000 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 47.604 | 43.776 | 1369/9998 | 10000 | 0 | 2 | 47.550 | 43.616 | 1377/9998 | -0.053 | -0.160 | 0.080 |
| 1 | 2154 | 0 | 0 | 49.488 | 53.930 | 142/2154 | 2154 | 0 | 0 | 49.488 | 53.930 | 142/2154 | 0.000 | 0.000 | 0.000 |
| 2 | 5319 | 0 | 0 | 49.268 | 43.947 | 710/5319 | 5319 | 0 | 0 | 49.335 | 43.807 | 708/5319 | 0.067 | -0.140 | -0.038 |
| 3 | 1765 | 0 | 0 | 44.717 | 35.914 | 317/1765 | 1765 | 0 | 0 | 45.105 | 36.160 | 320/1765 | 0.388 | 0.245 | 0.170 |
| 4 | 594 | 0 | 0 | 34.828 | 29.505 | 147/594 | 594 | 0 | 0 | 33.087 | 28.571 | 153/594 | -1.740 | -0.933 | 1.010 |
| 5+ | 168 | 0 | 2 | 40.619 | 21.984 | 53/166 | 168 | 0 | 2 | 40.765 | 19.397 | 54/166 | 0.147 | -2.587 | 0.602 |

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
| 101601885/2 | `oneraticus` /ˌɑ.nə.rəˈti:.kʰəs/ · root 5 · `AA N AH R AH T IY K AH S` · fold 0 / 546 peers · U 1.638 / 61.905 · B 1.060 / 14.286 · T -3.050 / 1.282 | `oneraticus` /ˌɑ.nə.rəˈti:.kʰəs/ · root 5 · `AA N AH R AH T IY K AH S` · fold 0 / 546 peers · U 1.638 / 61.905 · B 1.060 / 14.286 · T -3.050 / 1.282 | 0.000 |
| 101601885/3 | `miscranded` /ˈmɪˌskrænd.əd/ · root 2 · `M IH S K R AE N D AH D` · fold 3 / 607 peers · U 1.640 / 65.898 · B 1.070 / 25.371 · T -1.867 / 81.713 | `miscranded` /ˈmɪˌskrænd.əd/ · root 2 · `M IH S K R AE N D AH D` · fold 3 / 607 peers · U 1.640 / 65.898 · B 1.070 / 25.371 · T -1.867 / 81.713 | 0.000 |
| 3921817393/0 | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/1 | `preburgelest` /ˌpʰri:ˈbɚ.dʒəl.ɪst/ · root 2 · `P R IY B ER JH AH L IH S T` · fold 1 / 376 peers · U 1.698 / 56.383 · B 1.095 / 29.521 · T -2.653 / 2.926 | `preburgelest` /ˌpʰri:ˈbɚ.dʒəl.ɪst/ · root 2 · `P R IY B ER JH AH L IH S T` · fold 1 / 376 peers · U 1.698 / 56.383 · B 1.095 / 29.521 · T -2.653 / 2.926 | 0.000 |
| 3921817393/2 | `smash` /smæʃ/ · root 1 · `S M AE SH` · fold 3 / 1005 peers · U 1.167 / 27.711 · B 1.005 / 15.075 · T -2.862 / 21.144 · dictionary pronunciation · dictionary spelling | `smash` /smæʃ/ · root 1 · `S M AE SH` · fold 3 / 1005 peers · U 1.167 / 27.711 · B 1.005 / 15.075 · T -2.862 / 21.144 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/3 | `xorment` /ˈzɔrˌmɛnt/ · root 2 · `Z AO R M EH N T` · fold 0 / 1435 peers · U 1.333 / 29.199 · B 1.044 / 53.101 · T -2.914 / 7.317 | `xorment` /ˈzɔrˌmɛnt/ · root 2 · `Z AO R M EH N T` · fold 0 / 1435 peers · U 1.333 / 29.199 · B 1.044 / 53.101 · T -2.914 / 7.317 | 0.000 |
| 3948943232/0 | `bashogive` /ˌbæˈʃɔg.ɪv/ · root 2 · `B AE SH AO G IH V` · fold 4 / 1471 peers · U 1.234 / 3.127 · B 1.013 / 5.099 · T -3.538 / 0.680 | `bashogive` /ˌbæˈʃɔg.ɪv/ · root 2 · `B AE SH AO G IH V` · fold 4 / 1471 peers · U 1.234 / 3.127 · B 1.013 / 5.099 · T -3.538 / 0.680 | 0.000 |
| 3948943232/1 | `skass` /skæs/ · root 1 · `S K AE S` · fold 3 / 1005 peers · U 1.224 / 71.244 · B 1.015 / 67.562 · T -2.476 / 54.925 | `skass` /skæs/ · root 1 · `S K AE S` · fold 3 / 1005 peers · U 1.224 / 71.244 · B 1.015 / 67.562 · T -2.476 / 54.925 | 0.000 |
| 3948943232/2 | `glirculin` /ˈglɚ.kʰə.lən/ · root 3 · `G L ER K AH L AH N` · fold 3 / 1203 peers · U 1.511 / 78.387 · B 1.108 / 96.924 · T -2.475 / 22.278 | `glirculin` /ˈglɚ.kʰə.lən/ · root 3 · `G L ER K AH L AH N` · fold 3 / 1203 peers · U 1.511 / 78.387 · B 1.108 / 96.924 · T -2.475 / 22.278 | 0.000 |
| 3948943232/3 | `signinameisle` /ˌsaɪˌni:ˈneɪ.mə.səl/ · root 5 · `S AY N IY N EY M AH S AH L` · fold 1 / 376 peers · U 1.799 / 88.032 · B 1.110 / 39.628 · T -2.921 / 1.330 | `signinameises` /ˌsaɪˌni:ˈneɪ.mə.səz/ · root 5 · `S AY N IY N EY M AH S AH Z` · fold 3 / 329 peers · U 1.788 / 83.891 · B 1.046 / 2.736 · T -2.938 / 1.216 | -36.892 |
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
| 2089697863/730 | `dishite` /dəˈʃaɪt/ · root 2 · `D AH SH AY T` · fold 1 / 1389 peers · U 1.235 / 39.381 · B 1.007 / 7.199 · T -4.311 / 0.288 | `ribble` /ˈrɪ.bəl/ · root 2 · `R IH B AH L` · fold 4 / 1376 peers · U 1.383 / 97.602 · B 1.051 / 97.456 · T -1.731 / 98.983 | 90.257 | 0.043754 (different held-out models, folds 1 → 4) | Position 1 · `D AH` 159/45888 → `R IH` 635/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `r` · retry count changed |
| 3921817393/9354 | `jewsosed` /ˈdʒuˌzəʊzd/ · root 2 · `JH UW Z OW Z D` · fold 0 / 1543 peers · U 1.160 / 1.037 · B 1.005 / 0.972 · T -3.846 / 0.843 | `leressed` /ˈlɛ.rəst/ · root 2 · `L EH R AH S T` · fold 4 / 1540 peers · U 1.437 / 94.610 · B 1.056 / 89.026 · T -1.995 / 82.468 | 88.054 | 0.051320 (different held-out models, folds 0 → 4) | Position 1 · `JH UW` 35/45888 → `L EH` 167/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `dʒ`, after `l` · retry count changed |
| 2089697863/2695 | `athwhile` /ˈæθ.waɪl/ · root 2 · `AE TH W AY L` · fold 4 / 1376 peers · U 1.110 / 0.727 · B 1.001 / 0.218 · T -3.449 / 3.416 | `ebbgion` /ˈɛb.dʒən/ · root 2 · `EH B JH AH N` · fold 3 / 1392 peers · U 1.231 / 38.362 · B 1.035 / 82.830 · T -3.401 / 3.376 | 82.612 | 0.033925 (different held-out models, folds 4 → 3) | Position 1 · `AE TH` 7/45888 → `EH B` 5/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɛ` · retry count changed |
| 3948943232/8096 | `salread` /ˈsæˌrɛd/ · root 2 · `S AE R EH D` · fold 0 / 1430 peers · U 1.313 / 86.294 · B 1.008 / 10.210 · T -3.860 / 0.769 | `cerble` /ˈsɚ.bəl/ · root 2 · `S ER B AH L` · fold 0 / 1430 peers · U 1.354 / 94.056 · B 1.041 / 90.699 · T -2.183 / 70.769 | 80.490 | 0.033516 | Position 1 · `S AE` 187/45888 → `S ER` 197/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɚ` · retry count changed |
| 3921817393/4919 | `derfare` /ˈdɚˌfɛr/ · root 2 · `D ER F EH R` · fold 2 / 1396 peers · U 1.188 / 13.682 · B 1.006 / 6.232 · T -3.000 / 7.808 | `sution` /ˈsu.ʃən/ · root 2 · `S UW SH AH N` · fold 3 / 1392 peers · U 1.328 / 87.787 · B 1.038 / 86.638 · T -2.116 / 78.089 | 80.406 | 0.031719 (different held-out models, folds 2 → 3) | Position 1 · `D ER` 47/45888 → `S UW` 124/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `s` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/4041 | `rucile` /ˈru.səl/ · root 2 · `R UW S AH L` · fold 0 / 1430 peers · U 1.358 / 94.545 · B 1.046 / 94.825 · T -2.277 / 59.720 | `judaph` /ˈdʒuˌdæf/ · root 2 · `JH UW D AE F` · fold 4 / 1376 peers · U 1.102 / 0.509 · B 1.003 / 1.163 · T -3.244 / 5.451 | -93.662 | -0.042973 (different held-out models, folds 0 → 4) | Position 1 · `R UW` 97/45888 → `JH UW` 35/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `dʒ` · retry count changed |
| 2089697863/7559 | `messen` /ˈmɛ.sən/ · root 2 · `M EH S AH N` · fold 2 / 1396 peers · U 1.395 / 98.281 · B 1.054 / 97.708 · T -2.268 / 59.527 | `feenade` /fi:ˈneɪd/ · root 2 · `F IY N EY D` · fold 0 / 1430 peers · U 1.238 / 40.769 · B 1.006 / 6.294 · T -2.982 / 11.399 | -91.414 | -0.048109 (different held-out models, folds 2 → 0) | Position 1 · `M EH` 247/45888 → `F IY` 72/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `f` · retry count changed |
| 2089697863/9693 | `dicath` /ˈdɪ.kəθ/ · root 2 · `D IH K AH TH` · fold 2 / 1396 peers · U 1.352 / 93.123 · B 1.050 / 96.347 · T -2.699 / 20.415 | `rheumet` /ˈruˌmɛt/ · root 2 · `R UW M EH T` · fold 2 / 1396 peers · U 1.232 / 36.819 · B 1.008 / 10.602 · T -2.675 / 21.920 | -85.745 | -0.042155 | Position 1 · `D IH` 1369/45888 → `R UW` 97/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `r` · retry count changed · aspiration events differ |
| 3948943232/3019 | `sycome` /ˈsɪ.kʰəm/ · root 2 · `S IH K AH M` · fold 0 / 1430 peers · U 1.420 / 99.720 · B 1.037 / 85.315 · T -2.083 / 80.559 | `toyball` /ˈtʰɔɪˌbɔl/ · root 2 · `T OY B AO L` · fold 1 / 1389 peers · U 1.147 / 3.744 · B 1.002 / 0.360 · T -2.994 / 9.143 | -84.955 | -0.034333 (different held-out models, folds 0 → 1) | Position 1 · `S IH` 378/45888 → `T OY` 13/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `t` · retry count changed · aspiration events differ |
| 101601885/935 | `jeason` /ˈdʒi:.zən/ · root 2 · `JH IY Z AH N` · fold 2 / 1396 peers · U 1.271 / 61.891 · B 1.039 / 88.754 · T -2.503 / 35.530 | `myphone` /ˌmaɪˈfəʊn/ · root 2 · `M AY F OW N` · fold 4 / 1376 peers · U 1.194 / 14.971 · B 1.006 / 4.869 · T -3.229 / 5.741 | -83.884 | -0.033035 (different held-out models, folds 2 → 4) | Position 1 · `JH IY` 52/45888 → `M AY` 134/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `dʒ`, after `m` · retry count changed |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/9721 | `vapuctush` /vəˈpʰʌk.ʃəʃ/ · root 3 · `V AH P AH K SH AH SH` · fold 1 / 1121 peers · U 1.447 / 49.688 · B 1.030 / 13.738 · T -4.194 / 0.000 | `vapuction` /vəˈpʰʌk.ʃən/ · root 3 · `V AH P AH K SH AH N` · fold 1 / 1121 peers · U 1.500 / 72.881 · B 1.084 / 83.854 · T -3.067 / 2.765 | 70.116 | 0.053901 | Position 7 · `AH SH` 3/16836 → `AH N` 911/16836 | Same winning attempt 1 · `engineDraws` (after), syllable 3, coda 1 before `ʃ`, after `n` |
| 101601885/910 | `eumexiough` /ˈjuˌmɛk.ʃəp/ · root 3 · `Y UW M EH K SH AH P` · fold 0 / 1228 peers · U 1.274 / 2.606 · B 1.030 / 15.717 · T -3.011 / 3.013 | `eumection` /ˈjuˌmɛk.ʃən/ · root 3 · `Y UW M EH K SH AH N` · fold 4 / 1188 peers · U 1.343 / 12.121 · B 1.083 / 82.828 · T -2.262 / 43.182 | 67.112 | 0.053066 (different held-out models, folds 0 → 4) | Position 7 · `AH P` 24/16836 → `AH N` 911/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `p`, after `n` |
| 101601885/8562 | `illactages` /ˌɪˈlɑk.ʃədʒ.əz/ · root 3 · `IH L AA K SH AH JH AH Z` · fold 1 / 846 peers · U 1.513 / 47.163 · B 1.029 / 5.556 · T -3.164 / 1.300 | `illactions` /ˌɪˈlɑk.ʃənz/ · root 3 · `IH L AA K SH AH N Z` · fold 4 / 1188 peers · U 1.453 / 53.030 · B 1.070 / 67.677 · T -2.285 / 40.572 | 62.121 | 0.040346 (different held-out models, folds 1 → 4) | Position 6 · `AH JH` 57/23968 → `AH N` 969/23968 | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `dʒ`, after `n` · aspiration events differ |
| 101601885/8537 | `sketrogownly` /ˈskɛ.tʰrəʊˌgaʊn.li:/ · root 3 · `S K EH T R OW G AW N L IY` · fold 1 / 376 peers · U 1.557 / 16.223 · B 1.066 / 11.968 · T -2.954 / 1.330 | `prinsitionly` /ˈpraɪn.sə.ʃən.li:/ · root 3 · `P R AY N S AH SH AH N L IY` · fold 2 / 347 peers · U 1.771 / 84.150 · B 1.172 / 72.334 · T -2.916 / 0.576 | 60.366 | 0.105754 (different held-out models, folds 1 → 2) | Position 1 · `S K` 553/45888 → `P R` 1002/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · aspiration events differ |
| 3948943232/49 | `ansullium` /ænˈʃʊl.jəm/ · root 3 · `AE N SH UH L Y AH M` · fold 3 / 1203 peers · U 1.302 / 4.073 · B 1.019 / 2.411 · T -3.397 / 0.748 | `ansullion` /ænˈʃʊl.jən/ · root 3 · `AE N SH UH L Y AH N` · fold 0 / 1228 peers · U 1.367 / 19.218 · B 1.066 / 62.622 · T -2.857 / 5.863 | 60.212 | 0.047497 (different held-out models, folds 3 → 0) | Position 7 · `AH M` 115/16836 → `AH N` 911/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `m`, after `n` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/9268 | `giviltin` /gɪˈvɪl.tʰən/ · root 3 · `G IH V IH L T AH N` · fold 3 / 1203 peers · U 1.566 / 93.682 · B 1.077 / 77.473 · T -2.490 / 20.698 | `giviltage` /gɪˈvɪl.tʰədʒ/ · root 3 · `G IH V IH L T AH JH` · fold 2 / 1236 peers · U 1.489 / 69.094 · B 1.026 / 9.628 · T -2.775 / 6.715 | -67.845 | -0.051798 (different held-out models, folds 3 → 2) | Position 7 · `AH N` 911/16836 → `AH JH` 49/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `dʒ` |
| 2089697863/7547 | `prequectan` /pʰri:ˈkwɛk.tən/ · root 3 · `P R IY K W EH K T AH N` · fold 4 / 556 peers · U 1.624 / 57.014 · B 1.149 / 82.734 · T -2.476 / 9.173 | `prequected` /pʰri:ˈkwɛk.təd/ · root 3 · `P R IY K W EH K T AH D` · fold 0 / 546 peers · U 1.578 / 35.348 · B 1.064 / 17.033 · T -2.504 / 7.509 | -65.701 | -0.085364 (different held-out models, folds 4 → 0) | Position 9 · `AH N` 572/6469 → `AH D` 37/6469 | Same winning attempt 4 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `d` |
| 69212153/7819 | `gadlengeon` /gædˈlɛn.dʒən/ · root 3 · `G AE D L EH N JH AH N` · fold 1 / 846 peers · U 1.483 / 33.806 · B 1.090 / 66.548 · T -2.904 / 3.073 | `gadlengeas` /gædˈlɛn.dʒəz/ · root 3 · `G AE D L EH N JH AH Z` · fold 3 / 889 peers · U 1.492 / 33.971 · B 1.025 / 3.037 · T -2.830 / 3.262 | -63.511 | -0.064649 (different held-out models, folds 1 → 3) | Position 8 · `AH N` 769/10860 → `AH Z` 73/10860 | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `z` |
| 2089697863/4907 | `stetrallons` /ˈstɛˌtræ.lənz/ · root 3 · `S T EH T R AE L AH N Z` · fold 4 / 556 peers · U 1.662 / 71.942 · B 1.139 / 76.978 · T -2.373 / 15.468 | `stetralases` /ˈstɛˌtræ.ləs.ɪz/ · root 3 · `S T EH T R AE L AH S IH Z` · fold 2 / 347 peers · U 1.709 / 58.501 · B 1.077 / 13.545 · T -2.360 / 12.392 | -63.434 | -0.062015 (different held-out models, folds 4 → 2) | Position 8 · `AH N` 769/10860 → `AH S` 175/10860 | Same winning attempt 0 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `s` · aspiration events differ |
| 3921817393/4223 | `tanronson` /ˌtʰænˈrɑn.sən/ · root 3 · `T AE N R AA N S AH N` · fold 4 / 906 peers · U 1.605 / 81.236 · B 1.108 / 81.567 · T -3.033 / 1.214 | `tanronsome` /ˌtʰænˈrɑn.səm/ · root 3 · `T AE N R AA N S AH M` · fold 2 / 870 peers · U 1.529 / 54.253 · B 1.045 / 18.966 · T -3.086 / 1.609 | -62.602 | -0.063709 (different held-out models, folds 4 → 2) | Position 8 · `AH N` 769/10860 → `AH M` 108/10860 | Same winning attempt 3 · `engineDraws` (after), syllable 3, coda 1 before `n`, after `m` |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/6485 | `audmomoclob` /ɑdˈməʊ.məʊˌkʰlɑb/ · root 4 · `AA D M OW M OW K L AA B` · fold 1 / 571 peers · U 1.213 / 0.000 · B 1.007 / 0.000 · T -3.650 / 0.000 | `unthramation` /ənˈθræ.mə.ʃən/ · root 4 · `AH N TH R AE M AH SH AH N` · fold 0 / 546 peers · U 1.577 / 35.348 · B 1.157 / 86.264 · T -2.545 / 6.044 | 86.264 | 0.150195 (different held-out models, folds 1 → 0) | Position 1 · `AA D` 23/45888 → `AH N` 885/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ə` · retry count changed · aspiration events differ |
| 2089697863/5657 | `createdarid` /ˌkʰri:.təˈdɛ.rəd/ · root 4 · `K R IY T AH D EH R AH D` · fold 2 / 578 peers · U 1.668 / 72.664 · B 1.055 / 15.917 · T -2.296 / 25.087 | `sconibbation` /ˌskɑ.nəˈbɪ.ʃən/ · root 4 · `S K AA N AH B IH SH AH N` · fold 2 / 578 peers · U 1.665 / 71.799 · B 1.155 / 85.467 · T -2.002 / 63.149 | 69.550 | 0.099319 | Position 1 · `K R` 444/45888 → `S K` 553/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `s` · retry count changed · aspiration events differ |
| 3921817393/9632 | `elissartiage` /ˈɪ.lɪˌsɑ.ʃədʒ/ · root 4 · `IH L IH S AA SH AH JH` · fold 4 / 1188 peers · U 1.347 / 13.215 · B 1.030 / 14.226 · T -4.048 / 0.084 | `elissartion` /ˈɪ.lɪˌsɑ.ʃən/ · root 4 · `IH L IH S AA SH AH N` · fold 3 / 1203 peers · U 1.416 / 34.414 · B 1.080 / 80.466 · T -2.853 / 5.403 | 66.240 | 0.050129 (different held-out models, folds 4 → 3) | Position 7 · `AH JH` 49/16836 → `AH N` 911/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 4, coda 1 before `dʒ`, after `n` |
| 3921817393/8520 | `illycatioc` /ˌɪ.li:ˈkʰeɪ.ʃək/ · root 4 · `IH L IY K EY SH AH K` · fold 1 / 1121 peers · U 1.351 / 12.132 · B 1.034 / 19.804 · T -3.549 / 0.268 | `illycation` /ˌɪ.li:ˈkʰeɪ.ʃən/ · root 4 · `IH L IY K EY SH AH N` · fold 3 / 1203 peers · U 1.403 / 30.341 · B 1.083 / 84.289 · T -2.637 / 12.053 | 64.486 | 0.048934 (different held-out models, folds 1 → 3) | Position 7 · `AH K` 99/16836 → `AH N` 911/16836 | Same winning attempt 0 · `engineDraws` (after), syllable 4, coda 1 before `k`, after `n` |
| 101601885/8050 | `flimpsulatiems` /ˌflɪmp.səˈleɪ.ʃəmz/ · root 4 · `F L IH M P S AH L EY SH AH M Z` · fold 0 / 97 peers · U 1.703 / 11.340 · B 1.138 / 30.928 · T -2.497 / 7.216 | `flimpsulations` /ˌflɪmp.səˈleɪ.ʃənz/ · root 4 · `F L IH M P S AH L EY SH AH N Z` · fold 1 / 100 peers · U 1.808 / 39.000 · B 1.293 / 94.000 · T -1.943 / 68.000 | 63.072 | 0.154900 (different held-out models, folds 0 → 1) | Position 11 · `AH M` 21/1832 → `AH N` 199/1832 | Same winning attempt 3 · `engineDraws` (after), syllable 4, coda 1 before `m`, after `n` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/86 | `defoutitins` /dəˈfaʊ.tʰɪ.tənz/ · root 4 · `D AH F AW T IH T AH N Z` · fold 4 / 556 peers · U 1.722 / 90.108 · B 1.134 / 73.201 · T -3.354 / 0.180 | `misheeroopids` /ˈmɪ.ʃi:ˌru.pədz/ · root 4 · `M IH SH IY R UW P AH D Z` · fold 3 / 607 peers · U 1.529 / 21.087 · B 1.024 / 1.483 · T -2.764 / 3.789 | -71.719 | -0.109837 (different held-out models, folds 4 → 3) | Position 1 · `D AH` 159/45888 → `M IH` 453/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `m` · retry count changed · aspiration events differ |
| 3921817393/954 | `sartiherlains` /ˌsɑr.tʰi:ˈhɚ.lənz/ · root 4 · `S AA R T IY HH ER L AH N Z` · fold 1 / 376 peers · U 1.768 / 80.053 · B 1.160 / 74.202 · T -2.654 / 2.926 | `sartiherluks` /ˌsɑr.tʰi:ˈhɚ.ləks/ · root 4 · `S AA R T IY HH ER L AH K S` · fold 4 / 374 peers · U 1.694 / 53.476 · B 1.049 / 5.615 · T -2.833 / 1.872 | -68.587 | -0.110206 (different held-out models, folds 1 → 4) | Position 9 · `AH N` 572/6469 → `AH K` 34/6469 | Same winning attempt 0 · `engineDraws` (after), syllable 4, coda 1 before `n`, after `k` |
| 3948943232/7693 | `ganssedisons` /ˌgæn.səˈdɪ.zənz/ · root 4 · `G AE N S AH D IH Z AH N Z` · fold 4 / 374 peers · U 1.887 / 99.198 · B 1.180 / 78.342 · T -2.304 / 17.380 | `ganssedisms` /ˌgæn.səˈdɪ.zəmz/ · root 4 · `G AE N S AH D IH Z AH M Z` · fold 2 / 347 peers · U 1.799 / 90.202 · B 1.072 / 11.527 · T -2.254 / 19.597 | -66.815 | -0.107181 (different held-out models, folds 4 → 2) | Position 9 · `AH N` 572/6469 → `AH M` 57/6469 | Same winning attempt 0 · `engineDraws` (after), syllable 4, coda 1 before `n`, after `m` |
| 3948943232/6802 | `eccoquarren` /ˈɪ.kəˌkʰwɔ.rən/ · root 4 · `IH K AH K W AO R AH N` · fold 0 / 880 peers · U 1.433 / 14.659 · B 1.096 / 71.136 · T -2.485 / 15.795 | `eccoquarrage` /ˈɪ.kəˌkʰwɔ.rədʒ/ · root 4 · `IH K AH K W AO R AH JH` · fold 1 / 846 peers · U 1.342 / 2.364 · B 1.026 / 4.492 · T -2.768 / 6.147 | -66.645 | -0.069313 (different held-out models, folds 0 → 1) | Position 8 · `AH N` 769/10860 → `AH JH` 31/10860 | Same winning attempt 0 · `engineDraws` (after), syllable 4, coda 1 before `n`, after `dʒ` |
| 2089697863/72 | `delengitans` /dɪˈlɛn.dʒə.tənz/ · root 4 · `D IH L EH N JH AH T AH N Z` · fold 0 / 353 peers · U 1.877 / 98.017 · B 1.200 / 89.802 · T -2.242 / 24.363 | `delengetids` /dɪˈlɛn.dʒə.tədz/ · root 4 · `D IH L EH N JH AH T AH D Z` · fold 0 / 353 peers · U 1.832 / 95.184 · B 1.087 / 23.229 · T -2.401 / 11.048 | -66.572 | -0.113195 | Position 9 · `AH N` 572/6469 → `AH D` 37/6469 | Same winning attempt 1 · `engineDraws` (after), syllable 4, coda 1 before `n`, after `d` |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/6450 | `oversivaspouscorus` /ˈəʊ.vɚˌsaɪ.vəˌspaʊ.skɔ.rəs/ · root 5 · `OW V ER S AY V AH S P AW S K AO R AH S` · fold 0 / 13 peers · U 1.629 / 7.692 · B 1.036 / 0.000 · T -2.766 / 23.077 | `overbaptedandation` /ˈəʊ.vɚ.bæpˌtʰɛ.dənˌdeɪ.ʃən/ · root 5 · `OW V ER B AE P T EH D AH N D EY SH AH N` · fold 1 / 6 peers · U 1.928 / 50.000 · B 1.397 / 100.000 · T -2.523 / 16.667 | 100.000 | 0.360657 (different held-out models, folds 0 → 1) | Position 3 · `ER S` 54/43486 → `ER B` 24/43486 | Different winning attempts (before 8, after 4) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `b` · retry count changed · aspiration events differ |
| 2089697863/8169 | `avermitatiads` /ˌæ.vɚ.məˈtʰeɪ.ʃədz/ · root 5 · `AE V ER M AH T EY SH AH D Z` · fold 3 / 329 peers · U 1.598 / 19.757 · B 1.087 / 25.836 · T -2.705 / 3.343 | `avermitations` /ˌæ.vɚ.məˈtʰeɪ.ʃənz/ · root 5 · `AE V ER M AH T EY SH AH N Z` · fold 2 / 347 peers · U 1.650 / 35.735 · B 1.196 / 87.032 · T -2.118 / 36.311 | 61.196 | 0.108881 (different held-out models, folds 3 → 2) | Position 9 · `AH D` 37/6469 → `AH N` 572/6469 | Same winning attempt 3 · `engineDraws` (after), syllable 5, coda 1 before `d`, after `n` |
| 69212153/5934 | `ecocavaciad` /ɪ.kə.kəˈveɪ.ʃəd/ · root 5 · `IH K AH K AH V EY SH AH D` · fold 4 / 556 peers · U 1.543 / 27.698 · B 1.072 / 27.338 · T -2.695 / 4.137 | `ecocavation` /ɪ.kə.kəˈveɪ.ʃən/ · root 5 · `IH K AH K AH V EY SH AH N` · fold 0 / 546 peers · U 1.590 / 41.026 · B 1.158 / 86.813 · T -2.145 / 43.590 | 59.475 | 0.085140 (different held-out models, folds 4 → 0) | Position 9 · `AH D` 37/6469 → `AH N` 572/6469 | Same winning attempt 1 · `engineDraws` (after), syllable 5, coda 1 before `d`, after `n` |
| 101601885/2207 | `disconormortatic` /ˌdɪsˌkɑ.nɚ.mɚˈtʰeɪ.tɪk/ · root 5 · `D IH S K AA N ER M ER T EY T IH K` · fold 2 / 31 peers · U 1.761 / 12.903 · B 1.129 / 32.258 · T -2.412 / 19.355 | `disreatabitation` /ˌdɪsˌri:.tə.bəˈtʰeɪ.ʃən/ · root 5 · `D IH S R IY T AH B AH T EY SH AH N` · fold 2 / 31 peers · U 2.035 / 93.548 · B 1.282 / 90.323 · T -1.887 / 80.645 | 58.065 | 0.152289 | Position 3 · `S K` 349/43486 → `S R` 33/43486 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `r` · retry count changed · aspiration events differ |
| 3921817393/423 | `eververmatiom` /ɪˈvɚ.vɚˌmeɪ.ʃəm/ · root 5 · `IH V ER V ER M EY SH AH M` · fold 3 / 607 peers · U 1.375 / 0.988 · B 1.070 / 25.535 · T -3.109 / 1.153 | `eververmation` /ɪˈvɚ.vɚˌmeɪ.ʃən/ · root 5 · `IH V ER V ER M EY SH AH N` · fold 4 / 556 peers · U 1.468 / 9.712 · B 1.149 / 82.554 · T -2.565 / 6.475 | 57.019 | 0.079161 (different held-out models, folds 3 → 4) | Position 9 · `AH M` 57/6469 → `AH N` 572/6469 | Same winning attempt 0 · `engineDraws` (after), syllable 5, coda 1 before `m`, after `n` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/5271 | `peasoconforons` /ˌpʰɛˌzəʊ.kənˈfɔ.rənz/ · root 5 · `P EH Z OW K AH N F AO R AH N Z` · fold 4 / 93 peers · U 1.765 / 36.559 · B 1.224 / 67.742 · T -2.548 / 6.452 | `peasoconforids` /ˌpʰɛˌzəʊ.kənˈfɔ.rədz/ · root 5 · `P EH Z OW K AH N F AO R AH D Z` · fold 1 / 100 peers · U 1.697 / 13.000 · B 1.065 / 2.000 · T -2.941 / 0.000 | -65.742 | -0.159521 (different held-out models, folds 4 → 1) | Position 11 · `AH N` 199/1832 → `AH D` 8/1832 | Same winning attempt 1 · `engineDraws` (after), syllable 5, coda 1 before `n`, after `d` |
| 3948943232/9242 | `vabopecelain` /ˌvæ.bɑˈpʰɛ.sə.lən/ · root 5 · `V AE B AA P EH S AH L AH N` · fold 1 / 376 peers · U 1.644 / 36.436 · B 1.159 / 73.670 · T -3.850 / 0.000 | `vabopecilid` /ˌvæ.bɑˈpʰɛ.sə.ləd/ · root 5 · `V AE B AA P EH S AH L AH D` · fold 0 / 353 peers · U 1.583 / 18.980 · B 1.062 / 9.065 · T -3.789 / 0.000 | -64.605 | -0.096351 (different held-out models, folds 1 → 0) | Position 10 · `AH N` 353/3611 → `AH D` 16/3611 | Same winning attempt 2 · `engineDraws` (after), syllable 5, coda 1 before `n`, after `d` |
| 69212153/5619 | `epilishoelain` /ˌɛ.pəˈlɪ.ʃu.lən/ · root 5 · `EH P AH L IH SH UW L AH N` · fold 4 / 556 peers · U 1.501 / 15.288 · B 1.116 / 63.129 · T -2.698 / 3.957 | `epilishoelep` /ˌɛ.pəˈlɪ.ʃu.ləp/ · root 5 · `EH P AH L IH SH UW L AH P` · fold 4 / 556 peers · U 1.404 / 2.518 · B 1.028 / 1.079 · T -2.969 / 1.619 | -62.050 | -0.087980 | Position 9 · `AH N` 572/6469 → `AH P` 1/6469 | Same winning attempt 1 · `engineDraws` (after), syllable 5, coda 1 before `n`, after `p` |
| 3921817393/9952 | `asypatoron` /əˈsaɪ.pəˌtʰɔ.rən/ · root 5 · `AH S AY P AH T AO R AH N` · fold 0 / 546 peers · U 1.565 / 31.685 · B 1.122 / 66.117 · T -2.471 / 9.158 | `asypatorridge` /əˈsaɪ.pəˌtʰɔ.rədʒ/ · root 5 · `AH S AY P AH T AO R AH JH` · fold 2 / 578 peers · U 1.471 / 11.765 · B 1.037 / 5.190 · T -2.693 / 5.363 | -60.927 | -0.084745 (different held-out models, folds 0 → 2) | Position 9 · `AH N` 572/6469 → `AH JH` 18/6469 | Same winning attempt 0 · `engineDraws` (after), syllable 5, coda 1 before `n`, after `dʒ` |
| 69212153/4749 | `cepinimelizons` /ˌsɛˌpʰi:.nə.məˈlɪ.zənz/ · root 6 · `S EH P IY N AH M AH L IH Z AH N Z` · fold 3 / 46 peers · U 2.179 / 100.000 · B 1.273 / 71.739 · T -2.349 / 6.522 | `cepinimelisms` /ˌsɛˌpʰi:.nə.məˈlɪ.zəmz/ · root 6 · `S EH P IY N AH M AH L IH Z AH M Z` · fold 2 / 31 peers · U 2.060 / 96.774 · B 1.110 / 16.129 · T -2.352 / 19.355 | -55.610 | -0.162134 (different held-out models, folds 3 → 2) | Position 12 · `AH N` 98/815 → `AH M` 10/815 | Same winning attempt 18 · `engineDraws` (after), syllable 6, coda 1 before `n`, after `m` |
