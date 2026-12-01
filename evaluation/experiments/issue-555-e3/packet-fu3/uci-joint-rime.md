# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `e3-fu3-legacy-weighted` | `b119eeed4b4129159f187cfec7600439fe070d50` (clean) · source `697d9f4f79f79de04ebabf9e0cf97ad6bdff533e98a613b6f2872c7246aeeb4a` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `e3-fu3-joint-rime` | `b119eeed4b4129159f187cfec7600439fe070d50` (clean) · source `697d9f4f79f79de04ebabf9e0cf97ad6bdff533e98a613b6f2872c7246aeeb4a` | `76360ab44fb54ac30efa1f3c2b0519620f348404cb0286958f9c2b02ed24ea36` | `joint-rime` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `987d6348c6f88d37db623ddc4b371e11ccaf290bf79f60d7bf7bb9068940c66b`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49995 | 49986 | 49985 | 49982/50000 | 0 | 0 | 30293 |
| Before root 1 | 10710 | 10705 | 10696 | 10695 | 10694/10710 | 0 | 0 | 5012 |
| Before root 2 | 26554 | 26554 | 26554 | 26554 | 26552/26554 | 0 | 0 | 17010 |
| Before root 3 | 8769 | 8769 | 8769 | 8769 | 8769/8769 | 0 | 0 | 5430 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 2021 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 820 |
| Seed 69212153 | 10000 | 9999 | 9998 | 9998 | 9998/10000 | 0 | 0 | 6107 |
| Seed 101601885 | 10000 | 10000 | 9996 | 9998 | 9998/10000 | 0 | 0 | 6002 |
| Seed 3921817393 | 10000 | 10000 | 9997 | 9997 | 9995/10000 | 0 | 0 | 6028 |
| Seed 3948943232 | 10000 | 9996 | 9996 | 9996 | 9995/10000 | 0 | 0 | 6101 |
| Seed 2089697863 | 10000 | 10000 | 9999 | 9996 | 9996/10000 | 0 | 0 | 6055 |

Showing 20 of 49995 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ | `fadbaft` /ˈfæd.bəft/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · aspiration events differ |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ | `ergings` /ˈɚ.dʒɪŋz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɚ` · retry count changed · aspiration events differ |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ | `ringuim` /ˈrɪŋˌɪm/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ | `hitioring` /ˈhɪ.ʃɚ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 6, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `ɪ` · retry count changed · hiatus events differ |
| 69212153/4 | `sigedas` /ˈsaɪdʒˌdɑz/ | `hansock` /ˈhɑnˌsɔk/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `h` |
| 69212153/5 | `bivogral` /ˈbɪ.və.grəl/ | `whitotseet` /ˈwɪ.tʰə.tʰsi:t/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `w` · aspiration events differ |
| 69212153/6 | `tocur` /ˈtʰɑ.kɚ/ | `siesor` /ˈsaɪ.sɚ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `s` · retry count changed · aspiration events differ |
| 69212153/7 | `ergast` /ˈɛr.gəst/ | `istald` /ˈɪ.stəld/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 69212153/8 | `hoce` /hʌs/ | `mese` /mi:z/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `m` · retry count changed |
| 69212153/9 | `fosh` /fɔʃ/ | `nach` /nætʃ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `n` · retry count changed |
| 69212153/10 | `spaw` /spɔ/ | `skea` /ski:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 2 before `p`, after `k` · retry count changed |
| 69212153/11 | `rissed` /rɪst/ | `delled` /dɛld/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `d` · retry count changed |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `fyongos` /ˈfjɔŋ.əz/ | spelling, IPA, projected phones | Same winning attempt 2 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `f` |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnastroning` /ˌʌnˈneɪ.strən.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `n` · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `cages` /ˈkʰeɪdʒ.ɪz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `k` · retry count changed · aspiration events differ |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `kipying` /ˈkʰɪ.pʰjɪŋ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `hiesonpand` /ˈhaɪ.sɑn.pənd/ | spelling, IPA, projected phones | Same winning attempt 2 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `h` · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `scrantals` /ˈskræn.tʰəlz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `æ` · retry count changed · aspiration events differ |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `kinshond` /ˈkʰɪnˌʃɑnd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `incimpses` /ˌɪnˈsɪmps.ɪz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `r`, after `s` · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281237. Repeats count at every position within a word.

1089 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4028 | 6215 | +2187 | 143.561 | 220.988 |
| `S T` | 2740 | 4349 | +1609 | 97.656 | 154.638 |
| `AO R` | 285 | 1893 | +1608 | 10.158 | 67.310 |
| `EY T` | 531 | 1917 | +1386 | 18.925 | 68.163 |
| `IH NG` | 4693 | 5763 | +1070 | 167.262 | 204.916 |
| `AH K` | 2599 | 1089 | -1510 | 92.630 | 38.722 |
| `AH R` | 1297 | 276 | -1021 | 46.226 | 9.814 |
| `IY N` | 1758 | 821 | -937 | 62.656 | 29.192 |
| `IY L` | 1307 | 532 | -775 | 46.582 | 18.916 |
| `B R` | 1293 | 599 | -694 | 46.083 | 21.299 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 3 | 46.676 | 37.232 | 9481/49997 | 1.174 | 9.300 | -5.424 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 60.101 | 57.678 | 555/10710 | 2.612 | 3.280 | -1.821 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 46.796 | 36.700 | 4655/26554 | 2.990 | 10.202 | -5.743 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 37.454 | 24.481 | 2452/8769 | -2.153 | 7.477 | -8.222 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 25.836 | 13.810 | 1279/2969 | -7.264 | 3.877 | -7.107 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 3 | 19.723 | 8.000 | 540/995 | -10.680 | 1.583 | -6.030 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 12.184 | 23308/49997 (46.62%) | 2281/50000 (4.56%) | 3102/50000 (6.20%) | 1844/50000 (3.69%) | 1.06% to 1.33% (mean 1.16%) per seed | 1.16% to 1.67% (mean 1.52%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 12.067 | 4671/10000 (46.71%) | 436/10000 (4.36%) | 619/10000 (6.19%) | 356/10000 (3.56%) | 111/10000 (1.11%) | 166/10000 (1.66%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 12.122 | 4710/9998 (47.11%) | 476/10000 (4.76%) | 623/10000 (6.23%) | 388/10000 (3.88%) | 106/10000 (1.06%) | 116/10000 (1.16%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 11.893 | 4689/10000 (46.89%) | 453/10000 (4.53%) | 634/10000 (6.34%) | 379/10000 (3.79%) | 121/10000 (1.21%) | 147/10000 (1.47%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 12.645 | 4588/10000 (45.88%) | 450/10000 (4.50%) | 619/10000 (6.19%) | 358/10000 (3.58%) | 109/10000 (1.09%) | 162/10000 (1.62%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 12.265 | 4650/9999 (46.50%) | 466/10000 (4.66%) | 607/10000 (6.07%) | 363/10000 (3.63%) | 133/10000 (1.33%) | 167/10000 (1.67%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 11.893 to 12.645 (mean 12.198) | 6.179 to 6.799 (mean 6.446) | 6.424 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 45.88% to 47.11% (mean 46.62%) | -13.33 to -12.21 (mean -12.75) | -12.75 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 4.36% to 4.76% (mean 4.56%) | -2.59 to -2.18 (mean -2.42) | -2.42 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 6.07% to 6.34% (mean 6.20%) | +0.79 to +1.29 (mean +1.00) | +1.00 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 3.56% to 3.88% (mean 3.69%) | -0.07 to +0.39 (mean +0.25) | +0.25 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 1.06% to 1.33% (mean 1.16%) | +0.05 to +0.42 (mean +0.27) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 1.16% to 1.67% (mean 1.52%) | +0.14 to +0.70 (mean +0.52) | — |

242 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 106 |
| before | `IY NG` | 1 | 179 | 0 |
| before | `L L` | 3 | 114 | 119 |
| before | `OW NG` | 0 | 111 | 1 |
| before | `F K` | 4 | 100 | 3 |
| before | `Y EY` | 4 | 98 | 95 |
| before | `V UW` | 2 | 86 | 119 |
| before | `AW K` | 0 | 77 | 5 |
| before | `Y AY` | 1 | 75 | 82 |
| before | `AY NG` | 0 | 73 | 2 |
| after | `NG AH` | 4 | 71 | 261 |
| after | `NG IY` | 3 | 53 | 144 |
| after | `L L` | 3 | 114 | 119 |
| after | `V UW` | 2 | 86 | 119 |
| after | `UH N` | 4 | 248 | 106 |
| after | `Y EY` | 4 | 98 | 95 |
| after | `Y AY` | 1 | 75 | 82 |
| after | `EH HH` | 0 | 37 | 66 |
| after | `ZH M` | 1 | 2 | 64 |
| after | `NG EY` | 1 | 7 | 40 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 0.088 | 9999 | 3.524 | 9999 |
| 101601885 | 0.285 | 9998 | 4.299 | 9998 |
| 3921817393 | -0.001 | 10000 | 4.160 | 10000 |
| 3948943232 | -0.029 | 9999 | 3.740 | 9999 |
| 2089697863 | 0.046 | 9999 | 4.255 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | -0.351 to 1.995 (5 seeds) | 8.057 to 10.670 (5 seeds) | -6.581 to -4.852 (5 seeds) |
| 1 | 1.483 to 3.445 (5 seeds) | 1.330 to 4.362 (5 seeds) | -2.890 to -0.859 (5 seeds) |
| 2 | 1.408 to 4.168 (5 seeds) | 8.243 to 11.452 (5 seeds) | -7.163 to -5.134 (5 seeds) |
| 3 | -5.054 to -0.281 (5 seeds) | 5.656 to 9.846 (5 seeds) | -9.292 to -6.940 (5 seeds) |
| 4 | -7.657 to -5.105 (5 seeds) | 2.645 to 5.208 (5 seeds) | -9.462 to -4.152 (5 seeds) |
| 5+ | -13.733 to -5.571 (5 seeds) | -0.626 to 3.104 (5 seeds) | -11.377 to -2.392 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 0 | 46.856 | 36.207 | 1934/10000 | 1.075 | 8.057 | -4.852 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 60.990 | 57.429 | 109/2120 | 3.445 | 2.345 | -1.274 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 46.417 | 35.432 | 951/5337 | 2.830 | 8.243 | -5.284 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 36.573 | 23.138 | 504/1729 | -4.263 | 5.656 | -6.940 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 28.739 | 14.038 | 260/616 | -5.105 | 3.665 | -6.818 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 0 | 20.619 | 7.761 | 110/198 | -10.397 | 2.983 | -7.389 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 2 | 46.482 | 37.089 | 1962/9998 | 1.995 | 9.758 | -4.956 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 59.140 | 57.226 | 116/2195 | 2.618 | 4.035 | -2.141 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 46.824 | 36.769 | 991/5298 | 3.607 | 10.592 | -5.134 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 36.091 | 23.484 | 494/1724 | -0.814 | 6.733 | -8.179 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 22.668 | 13.922 | 256/578 | -7.657 | 3.304 | -4.152 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 2 | 20.000 | 9.000 | 105/203 | -10.909 | 1.820 | -5.349 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 46.107 | 36.939 | 1896/10000 | 0.975 | 9.219 | -5.760 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 60.398 | 57.450 | 99/2145 | 2.948 | 3.319 | -2.890 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 46.816 | 36.558 | 909/5241 | 4.168 | 10.182 | -5.762 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 35.354 | 23.241 | 507/1792 | -5.054 | 6.958 | -8.315 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 27.356 | 14.095 | 266/613 | -7.523 | 5.208 | -9.462 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 20.000 | 7.374 | 115/209 | -11.250 | -0.626 | -2.392 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 0 | 46.823 | 37.500 | 1871/10000 | -0.351 | 8.752 | -4.972 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 60.048 | 57.632 | 115/2096 | 1.483 | 1.330 | -0.859 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 46.723 | 37.136 | 924/5359 | 1.408 | 10.397 | -5.374 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 39.073 | 25.758 | 476/1759 | -1.239 | 8.263 | -8.357 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 26.735 | 14.525 | 236/568 | -7.591 | 2.645 | -5.986 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 0 | 15.790 | 7.837 | 120/218 | -13.733 | 1.133 | -4.862 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 47.273 | 38.539 | 1818/9999 | 1.929 | 10.670 | -6.581 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 59.778 | 58.566 | 116/2154 | 2.759 | 4.362 | -1.903 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 47.273 | 37.674 | 880/5319 | 2.913 | 11.452 | -7.163 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 39.258 | 26.850 | 471/1765 | -0.281 | 9.846 | -9.292 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 24.514 | 12.957 | 261/594 | -7.322 | 4.696 | -8.923 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 23.000 | 8.245 | 90/167 | -5.571 | 3.104 | -11.377 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ · root 2 · `S AO N T OW R M` · fold 3 / 1430 peers · U 1.387 / 53.706 · B 1.020 / 14.545 · T -3.810 / 0.559 | `fadbaft` /ˈfæd.bəft/ · root 2 · `F AE D B AH F T` · fold 1 / 1429 peers · U 1.400 / 59.132 · B 1.016 / 8.258 · T -3.752 / 0.280 | -6.288 |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ · root 2 · `IH K OW TH S` · fold 2 / 1396 peers · U 1.166 / 6.805 · B 1.007 / 7.020 · T -3.599 / 1.719 | `ergings` /ˈɚ.dʒɪŋz/ · root 2 · `ER JH IH NG Z` · fold 0 / 1430 peers · U 1.084 / 0.210 · B 1.004 / 2.727 · T -2.516 / 35.105 | -4.293 |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ · root 2 · `V AE CH OW L` · fold 1 / 1389 peers · U 1.168 / 6.911 · B 1.005 / 4.104 · T -4.276 / 0.360 | `ringuim` /ˈrɪŋˌɪm/ · root 2 · `R IH NG IH M` · fold 3 / 1392 peers · U 1.275 / 66.236 · B 1.020 / 46.695 · T -3.569 / 2.299 | 42.592 |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ · root 2 · `HH AH L EY IH NG` · fold 0 / 1543 peers · U 1.301 / 41.478 · B 1.046 / 75.049 · T -2.187 / 63.772 | `hitioring` /ˈhɪ.ʃɚ.ɪŋ/ · root 2 · `HH IH SH ER IH NG` · fold 2 / 1504 peers · U 1.318 / 49.269 · B 1.041 / 64.628 · T -2.944 / 8.378 | -10.421 |
| 101601885/0 | `insmilled` /ˌɪnˈsmɪld/ · root 1 · `IH N S M IH L D` · fold 3 / 1430 peers · U 1.419 / 69.441 · B 1.051 / 63.077 · T -2.250 / 51.189 | `insquished` /ˌɪnˈskwɪʃt/ · root 1 · `IH N S K W IH SH T` · fold 3 / 1203 peers · U 1.467 / 59.268 · B 1.054 / 45.968 · T -2.121 / 60.266 | -17.109 |
| 101601885/1 | `cebues` /ˈsɜ.buz/ · root 2 · `S ER B UW Z` · fold 0 / 1430 peers · U 1.216 / 26.713 · B 1.007 / 8.392 · T -3.437 / 3.776 | `banguys` /ˈbɑŋ.i:z/ · root 2 · `B AA NG IY Z` · fold 2 / 1396 peers · U 1.213 / 23.639 · B 1.009 / 15.903 · T -3.277 / 3.725 · rare `NG IY` | 7.511 |
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `osucenafil` /ˈɔ.suˌsɛ.næ.fɪl/ · root 5 · `AO S UW S EH N AE F IH L` · fold 4 / 556 peers · U 1.366 / 1.079 · B 1.018 / 0.360 · T -3.753 / 0.000 | -0.332 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `yindsansed` /jəndˈsænst/ · root 2 · `Y AH N D S AE N S T` · fold 1 / 846 peers · U 1.533 / 56.383 · B 1.063 / 37.589 · T -3.050 / 1.537 | 18.579 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chick` /tʃɪk/ · root 1 · `CH IH K` · fold 3 / 431 peers · U 1.173 / 76.682 · B 1.010 / 83.875 · T -2.985 / 34.223 · dictionary pronunciation · dictionary spelling | -8.631 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebarshidest` /ˌpʰri:ˈbɚ.ʃɪd.ɪst/ · root 2 · `P R IY B ER SH IH D IH S T` · fold 0 / 353 peers · U 1.672 / 42.776 · B 1.076 / 16.714 · T -2.638 / 3.683 | 7.204 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `fyack` /fjæk/ · root 1 · `F Y AE K` · fold 1 / 998 peers · U 1.129 / 11.423 · B 1.005 / 17.936 · T -3.716 / 1.804 | -73.803 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `razmapt` /ˈrɑʒˌmɑpt/ · root 2 · `R AA ZH M AA P T` · fold 0 / 1435 peers · U 1.283 / 13.589 · B 1.004 / 0.070 · T -3.506 / 1.045 · rare `ZH M` | -0.420 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `ditowlive` /ˌdɪˈtʰaʊl.ɪv/ · root 2 · `D IH T AW L IH V` · fold 3 / 1430 peers · U 1.387 / 53.776 · B 1.050 / 61.678 · T -3.530 / 1.119 | 19.231 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crol` /kʰrɑl/ · root 1 · `K R AA L` · fold 2 / 976 peers · U 1.235 / 78.893 · B 1.016 / 74.898 · T -2.876 / 19.057 | 0.000 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snunevan` /ˈsnʌ.nɪ.vən/ · root 3 · `S N AH N IH V AH N` · fold 4 / 1188 peers · U 1.535 / 83.838 · B 1.075 / 73.822 · T -2.629 / 13.552 | -10.606 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `perilowsesooge` /pʰɪ.rəˈləʊ.sɛ.sudʒ/ · root 5 · `P IH R AH L OW S EH S UW JH` · fold 2 / 347 peers · U 1.615 / 24.496 · B 1.055 / 4.899 · T -3.571 / 0.000 | 4.899 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `dished` /dɪʃt/ · root 1 · `D IH SH T` · fold 3 / 1005 peers · U 1.265 / 90.100 · B 1.032 / 96.269 · T -1.921 / 96.169 · dictionary pronunciation · dictionary spelling | 16.910 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `gangolkinting` /ˈgæŋ.gɔl.kɪnt.ɪŋ/ · root 3 · `G AE NG G AO L K IH N T IH NG` · fold 0 / 210 peers · U 1.632 / 12.857 · B 1.132 / 37.619 · T -2.513 / 7.143 | -6.381 |
| 2089697863/2 | `tensborsing` /ˈtʰɛns.bɚs.ɪŋ/ · root 2 · `T EH N S B ER S IH NG` · fold 4 / 906 peers · U 1.506 / 41.060 · B 1.087 / 66.115 · T -2.744 / 5.408 | `pinkyening` /ˈpʰɪŋ.kʰjən.ɪŋ/ · root 2 · `P IH NG K Y AH N IH NG` · fold 1 / 846 peers · U 1.559 / 67.021 · B 1.114 / 84.043 · T -2.245 / 38.771 | 17.928 |
| 2089697863/3 | `humesher` /ˈhuˌmɛʃ.ɚ/ · root 2 · `HH UW M EH SH ER` · fold 2 / 1504 peers · U 1.182 / 2.726 · B 1.005 / 1.130 · T -3.080 / 5.785 | `kicheener` /ˌkɪˈtʃi:n.ɚ/ · root 2 · `K IH CH IY N ER` · fold 1 / 1541 peers · U 1.347 / 67.229 · B 1.009 / 4.672 · T -3.143 / 5.451 | 3.542 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/4139 | `moove` /mʊv/ · root 1 · `M UH V` · fold 1 / 401 peers · U 1.082 / 13.466 · B 1.000 / 0.499 · T -4.324 / 0.998 · rare `UH V` | `dick` /dɪk/ · root 1 · `D IH K` · fold 1 / 401 peers · U 1.228 / 94.888 · B 1.038 / 99.875 · T -1.836 / 99.626 · dictionary pronunciation · dictionary spelling | 99.377 | 0.038144 | Position 1 · `M UH` 6/45888 → `D IH` 1369/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` |
| 2089697863/2048 | `vausher` /ˈvɑʃ.ɚ/ · root 1 · `V AA SH ER` · fold 0 / 930 peers · U 1.148 / 19.462 · B 1.002 / 2.903 · T -3.499 / 3.763 | `ricer` /ˈrɪs.ɚ/ · root 1 · `R IH S ER` · fold 3 / 1005 peers · U 1.321 / 99.104 · B 1.041 / 99.403 · T -2.594 / 42.289 | 96.500 | 0.039575 (different held-out models, folds 0 → 3) | Position 1 · `V AA` 28/45888 → `R IH` 635/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `v`, after `r` |
| 101601885/5835 | `choved` /tʃəʊvd/ · root 1 · `CH OW V D` · fold 0 / 930 peers · U 1.109 / 5.161 · B 1.001 / 1.075 · T -3.754 / 2.366 | `lesed` /li:st/ · root 1 · `L IY S T` · fold 4 / 920 peers · U 1.245 / 84.457 · B 1.031 / 96.630 · T -2.630 / 36.957 · dictionary pronunciation | 95.555 | 0.029483 (different held-out models, folds 0 → 4) | Position 1 · `CH OW` 7/45888 → `L IY` 105/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `tʃ`, after `l` · retry count changed |
| 3948943232/4498 | `eald` /i:ld/ · root 1 · `IY L D` · fold 2 / 414 peers · U 1.090 / 16.667 · B 1.001 / 4.348 · T -2.790 / 49.517 | `inse` /ɪns/ · root 1 · `IH N S` · fold 0 / 447 peers · U 1.210 / 93.960 · B 1.039 / 99.776 · T -1.798 / 99.553 | 95.428 | 0.038549 (different held-out models, folds 2 → 0) | Position 1 · `IY L` 5/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `i:`, after `ə` |
| 3948943232/3245 | `une` /un/ · root 1 · `UW N` · fold 3 / 65 peers · U 1.068 / 61.538 · B 1.000 / 0.769 · T -4.999 / 1.538 | `out` /aʊt/ · root 1 · `AW T` · fold 0 / 54 peers · U 1.032 / 17.593 · B 1.004 / 95.370 · T -2.350 / 95.370 · dictionary pronunciation · dictionary spelling | 94.601 | 0.004362 (different held-out models, folds 3 → 0) | Position 1 · `UW N` 0/45888 → `AW T` 204/45888 | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `u`, after `aʊ` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/7955 | `en` /ɛn/ · root 1 · `EH N` · fold 1 / 73 peers · U 1.091 / 79.452 · B 1.007 / 98.630 · T -2.846 / 89.041 · dictionary pronunciation · dictionary spelling | `oom` /um/ · root 1 · `UW M` · fold 3 / 65 peers · U 1.019 / 10.769 · B 1.000 / 0.769 · T -4.958 / 1.538 | -97.861 | -0.006633 (different held-out models, folds 1 → 3) | Position 1 · `EH N` 316/45888 → `UW M` 1/45888 | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `u` · retry count changed |
| 3948943232/6797 | `pra` /pʰrɑ/ · root 1 · `P R AA` · fold 1 / 401 peers · U 1.181 / 83.791 · B 1.027 / 98.254 · T -2.787 / 49.127 | `gwer` /gwɚ/ · root 1 · `G W ER` · fold 0 / 447 peers · U 1.057 / 4.922 · B 1.000 / 2.013 · T -5.219 / 0.447 | -96.241 | -0.026565 (different held-out models, folds 1 → 0) | Position 1 · `P R` 1002/45888 → `G W` 6/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `g` · retry count changed · aspiration events differ |
| 69212153/2531 | `ick` /ɪk/ · root 1 · `IH K` · fold 2 / 55 peers · U 1.089 / 76.364 · B 1.006 / 96.364 · T -2.133 / 100.000 | `ule` /ul/ · root 1 · `UW L` · fold 4 / 68 peers · U 1.050 / 26.471 · B 1.000 / 1.471 · T -4.992 / 4.412 | -94.893 | -0.005601 (different held-out models, folds 2 → 4) | Position 1 · `IH K` 244/45888 → `UW L` 0/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` |
| 3948943232/9318 | `rese` /ri:z/ · root 1 · `R IY Z` · fold 2 / 414 peers · U 1.134 / 48.309 · B 1.023 / 96.860 · T -1.703 / 99.517 | `tooch` /tʰʊtʃ/ · root 1 · `T UH CH` · fold 0 / 447 peers · U 1.060 / 5.145 · B 1.000 / 3.579 · T -3.860 / 4.922 | -93.280 | -0.022113 (different held-out models, folds 2 → 0) | Position 1 · `R IY` 965/45888 → `T UH` 12/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `t` · retry count changed · aspiration events differ |
| 101601885/3796 | `sick` /sɪk/ · root 1 · `S IH K` · fold 1 / 401 peers · U 1.273 / 99.751 · B 1.016 / 94.264 · T -2.221 / 93.766 · dictionary pronunciation · dictionary spelling | `hoon` /hʊn/ · root 1 · `HH UH N` · fold 3 / 431 peers · U 1.133 / 45.940 · B 1.001 / 1.392 · T -3.635 / 7.425 · rare `UH N` | -92.872 | -0.015847 (different held-out models, folds 1 → 3) | Position 1 · `S IH` 378/45888 → `HH UH` 25/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `h` |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/3539 | `alyre` /ˈɑl.jɚ/ · root 2 · `AA L Y ER` · fold 4 / 920 peers · U 1.127 / 11.522 · B 1.000 / 0.000 · T -3.124 / 10.761 | `inder` /ˈɪn.dɚ/ · root 2 · `IH N D ER` · fold 1 / 998 peers · U 1.230 / 76.453 · B 1.045 / 99.599 · T -1.769 / 99.800 | 99.599 | 0.044962 (different held-out models, folds 4 → 1) | Position 1 · `AA L` 10/45888 → `IH N` 1425/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ɪ` |
| 101601885/5571 | `yadgeone` /jədʒˈəʊn/ · root 2 · `Y AH JH OW N` · fold 2 / 1396 peers · U 1.179 / 9.957 · B 1.003 / 0.501 · T -4.758 / 0.072 | `horal` /ˈhɔ.rəl/ · root 2 · `HH AO R AH L` · fold 4 / 1376 peers · U 1.327 / 87.718 · B 1.062 / 99.491 · T -2.085 / 80.378 | 98.990 | 0.058970 (different held-out models, folds 2 → 4) | Position 1 · `Y AH` 17/45888 → `HH AO` 109/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `j`, after `h` · retry count changed |
| 3948943232/9078 | `togleps` /ˈtʰɔˌglɛps/ · root 2 · `T AO G L EH P S` · fold 4 / 1471 peers · U 1.242 / 4.011 · B 1.008 / 0.816 · T -3.552 / 0.680 | `kistals` /ˈkʰɪ.stəlz/ · root 2 · `K IH S T AH L Z` · fold 4 / 1471 peers · U 1.610 / 99.796 · B 1.104 / 99.660 · T -2.112 / 66.485 | 98.844 | 0.096334 | Position 1 · `T AO` 72/45888 → `K IH` 92/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `k` · retry count changed · aspiration events differ |
| 2089697863/9826 | `ermfloke` /ˈɚm.fləʊk/ · root 2 · `ER M F L OW K` · fold 1 / 1541 peers · U 1.139 / 0.324 · B 1.005 / 0.844 · T -4.061 / 0.000 | `anstan` /ˈæn.stən/ · root 2 · `AE N S T AH N` · fold 3 / 1578 peers · U 1.445 / 95.944 · B 1.083 / 99.683 · T -2.095 / 72.814 | 98.840 | 0.077810 (different held-out models, folds 1 → 3) | Position 1 · `ER M` 1/45888 → `AE N` 241/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `æ` |
| 3921817393/2784 | `omsefath` /ˈɔms.fəθ/ · root 2 · `AO M S F AH TH` · fold 0 / 1543 peers · U 1.246 / 15.684 · B 1.006 / 1.620 · T -4.514 / 0.065 | `axtal` /ˈæk.stəl/ · root 2 · `AE K S T AH L` · fold 1 / 1541 peers · U 1.403 / 88.189 · B 1.086 / 100.000 · T -2.054 / 79.494 | 98.380 | 0.080843 (different held-out models, folds 0 → 1) | Position 1 · `AO M` 1/45888 → `AE K` 139/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `æ` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/7312 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `urchue` /ˈɚ.tʃu/ · root 2 · `ER CH UW` · fold 1 / 401 peers · U 1.019 / 0.000 · B 1.000 / 0.499 · T -3.909 / 3.741 | -99.278 | -0.034978 (different held-out models, folds 0 → 1) | Position 1 · `IH N` 1425/45888 → `ER CH` 2/45888 | Different winning attempts (before 9, after 16) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɚ` · retry count changed |
| 3948943232/2360 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `asher` /ˈeɪ.ʃɚ/ · root 2 · `EY SH ER` · fold 0 / 447 peers · U 1.023 / 0.224 · B 1.000 / 0.783 · T -4.992 / 0.447 | -98.993 | -0.034949 | Position 1 · `IH N` 1425/45888 → `EY SH` 0/45888 | Different winning attempts (before 10, after 8) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `eɪ` · retry count changed |
| 101601885/4450 | `innom` /ˈɪnˌʌm/ · root 2 · `IH N AH M` · fold 0 / 930 peers · U 1.199 / 53.011 · B 1.040 / 99.032 · T -2.160 / 83.763 | `isune` /ˌaɪˈsun/ · root 2 · `AY S UW N` · fold 1 / 998 peers · U 1.072 / 1.202 · B 1.002 / 1.403 · T -3.777 / 1.603 | -97.629 | -0.037808 (different held-out models, folds 0 → 1) | Position 1 · `IH N` 1425/45888 → `AY S` 32/45888 | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `aɪ` · retry count changed |
| 3921817393/1358 | `honna` /ˈhʌn.ə/ · root 2 · `HH AH N AH` · fold 4 / 920 peers · U 1.328 / 99.348 · B 1.032 / 97.174 · T -2.790 / 25.109 | `noifey` /ˈnɔɪˌfeɪ/ · root 2 · `N OY F EY` · fold 3 / 1005 peers · U 1.063 / 0.498 · B 1.000 / 0.100 · T -4.489 / 0.697 | -97.074 | -0.031483 (different held-out models, folds 4 → 3) | Position 1 · `HH AH` 132/45888 → `N OY` 6/45888 | Different winning attempts (before 7, after 6) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `n` · retry count changed |
| 3921817393/649 | `cuntalt` /ˈkʰʌn.təlt/ · root 2 · `K AH N T AH L T` · fold 2 / 1367 peers · U 1.623 / 99.854 · B 1.103 / 99.927 · T -2.023 / 78.054 | `witehift` /ˈwaɪt.həft/ · root 2 · `W AY T HH AH F T` · fold 2 / 1367 peers · U 1.360 / 40.161 · B 1.012 / 2.999 · T -3.310 / 1.170 | -96.928 | -0.091166 | Position 1 · `K AH` 1021/45888 → `W AY` 98/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `k`, after `w` · aspiration events differ |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/2300 | `socoosda` /ˈsəʊ.kus.də/ · root 3 · `S OW K UW S D AH` · fold 4 / 1471 peers · U 1.429 / 71.720 · B 1.010 / 1.564 · T -4.426 / 0.000 | `vistelar` /ˈvɪ.stə.lɚ/ · root 3 · `V IH S T AH L ER` · fold 2 / 1367 peers · U 1.505 / 95.099 · B 1.102 / 99.927 · T -2.292 / 44.916 | 98.363 | 0.091516 (different held-out models, folds 4 → 2) | Position 1 · `S OW` 73/45888 → `V IH` 122/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `v` · retry count changed · aspiration events differ |
| 101601885/257 | `hachiheve` /ˈhɑtʃ.ɪ.hi:v/ · root 3 · `HH AA CH IH HH IY V` · fold 4 / 1471 peers · U 1.213 / 1.632 · B 1.007 / 0.340 · T -3.911 / 0.204 | `mihanan` /ˈmɪ.hə.nən/ · root 3 · `M IH HH AH N AH N` · fold 4 / 1471 peers · U 1.533 / 97.009 · B 1.092 / 98.504 · T -3.486 / 0.748 | 98.165 | 0.085446 | Position 1 · `HH AA` 211/45888 → `M IH` 453/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `h`, after `m` · boundary events differ · hiatus events differ |
| 101601885/7240 | `ahosheat` /əˈhɑʃˌi:t/ · root 3 · `AH HH AA SH IY T` · fold 1 / 1541 peers · U 1.198 / 3.829 · B 1.003 / 0.065 · T -3.482 / 1.557 | `inoring` /ˈɪ.nɑ.rɪŋ/ · root 3 · `IH N AA R IH NG` · fold 3 / 1578 peers · U 1.287 / 34.601 · B 1.071 / 97.909 · T -2.467 / 32.826 | 97.844 | 0.068754 (different held-out models, folds 1 → 3) | Position 1 · `AH HH` 2/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ə` · retry count changed |
| 3921817393/6781 | `yelgizern` /jɛlˈgɪ.zɚn/ · root 3 · `Y EH L G IH Z ER N` · fold 0 / 1228 peers · U 1.403 / 30.293 · B 1.015 / 2.199 · T -4.139 / 0.081 | `kintoting` /kʰənˈtʰɔ.tɪŋ/ · root 3 · `K AH N T AO T IH NG` · fold 1 / 1121 peers · U 1.568 / 90.633 · B 1.127 / 99.376 · T -2.363 / 32.382 | 97.177 | 0.111986 (different held-out models, folds 0 → 1) | Position 1 · `Y EH` 23/45888 → `K AH` 1021/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 3948943232/5860 | `walkilpeal` /ˈwælk.ɪlp.i:l/ · root 3 · `W AE L K IH L P IY L` · fold 1 / 846 peers · U 1.445 / 19.622 · B 1.014 / 0.709 · T -3.744 / 0.000 | `kensandan` /ˈkʰɛn.sən.dən/ · root 3 · `K EH N S AH N D AH N` · fold 4 / 906 peers · U 1.758 / 99.558 · B 1.152 / 97.682 · T -2.321 / 28.477 | 96.973 | 0.138576 (different held-out models, folds 1 → 4) | Position 1 · `W AE` 29/45888 → `K EH` 70/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `w`, after `k` · boundary events differ · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7671 | `nugeanon` /ˈnudʒ.ənˌʌn/ · root 3 · `N UW JH AH N AH N` · fold 1 / 1429 peers · U 1.430 / 72.778 · B 1.089 / 98.111 · T -2.897 / 7.908 | `wamupil` /ˈweɪ.mu.pʰɪl/ · root 3 · `W EY M UW P IH L` · fold 4 / 1471 peers · U 1.262 / 7.138 · B 1.010 / 1.156 · T -4.442 / 0.000 | -96.955 | -0.079301 (different held-out models, folds 1 → 4) | Position 1 · `N UW` 119/45888 → `W EY` 102/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `w` · retry count changed · aspiration events differ |
| 3948943232/9736 | `silocant` /səlˈʌ.kənt/ · root 3 · `S AH L AH K AH N T` · fold 2 / 1236 peers · U 1.702 / 99.838 · B 1.106 / 95.550 · T -2.041 / 71.521 | `besurporse` /bɪʒˈɚ.pɔrs/ · root 3 · `B IH ZH ER P AO R S` · fold 1 / 1121 peers · U 1.360 / 15.343 · B 1.015 / 1.517 · T -3.798 / 0.000 | -94.034 | -0.090483 (different held-out models, folds 2 → 1) | Position 1 · `S AH` 528/45888 → `B IH` 286/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `b` · aspiration events differ |
| 3948943232/251 | `wackola` /ˈwæk.əl.ə/ · root 3 · `W AE K AH L AH` · fold 0 / 1543 peers · U 1.445 / 96.565 · B 1.061 / 93.714 · T -2.672 / 20.220 | `demongur` /ˌdi:ˈmɑŋ.ɚ/ · root 3 · `D IY M AA NG ER` · fold 2 / 1504 peers · U 1.236 / 11.436 · B 1.007 / 2.460 · T -3.266 / 3.457 | -91.253 | -0.053556 (different held-out models, folds 0 → 2) | Position 1 · `W AE` 29/45888 → `D IY` 153/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `d` · retry count changed |
| 3948943232/5566 | `tramenint` /ˈtʰrɑ.mən.ənt/ · root 3 · `T R AA M AH N AH N T` · fold 4 / 906 peers · U 1.662 / 93.598 · B 1.154 / 98.013 · T -2.067 / 61.589 | `flurmatacs` /ˈflɚ.mæ.təks/ · root 3 · `F L ER M AE T AH K S` · fold 3 / 889 peers · U 1.457 / 23.397 · B 1.036 / 7.312 · T -2.718 / 5.399 | -90.702 | -0.117704 (different held-out models, folds 4 → 3) | Position 1 · `T R` 562/45888 → `F L` 354/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `f` · retry count changed · aspiration events differ |
| 2089697863/3166 | `unsackolan` /ˌʌn.sæˈkʌl.ən/ · root 3 · `AH N S AE K AH L AH N` · fold 3 / 889 peers · U 1.628 / 85.377 · B 1.145 / 96.850 · T -2.412 / 19.010 | `unrupaishor` /ˌʌnˈru.pʰeɪ.ʃɔr/ · root 3 · `AH N R UW P EY SH AO R` · fold 3 / 889 peers · U 1.287 / 0.450 · B 1.035 / 6.299 · T -3.530 / 0.450 | -90.551 | -0.110356 | Position 2 · `N S` 351/45573 → `N R` 74/45573 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `r` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/1405 | `hofodiloke` /ˈhəʊf.əd.ɪl.əʊk/ · root 4 · `HH OW F AH D IH L OW K` · fold 4 / 906 peers · U 1.411 / 11.589 · B 1.019 / 0.993 · T -3.386 / 0.221 | `ciffitonen` /ˈsɪˌfɪ.tʰə.nən/ · root 4 · `S IH F IH T AH N AH N` · fold 3 / 889 peers · U 1.769 / 99.888 · B 1.152 / 97.638 · T -2.395 / 20.135 | 96.644 | 0.132293 (different held-out models, folds 4 → 3) | Position 1 · `HH OW` 138/45888 → `S IH` 378/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `s` · retry count changed · aspiration events differ |
| 2089697863/72 | `molkethimocks` /ˈmɔk.ɪt.hɪm.ɔks/ · root 4 · `M AO K IH T HH IH M AO K S` · fold 3 / 329 peers · U 1.485 / 2.736 · B 1.016 / 0.000 · T -3.147 / 0.912 | `dirantajans` /ˈdɪ.rən.tə.dʒənz/ · root 4 · `D IH R AH N T AH JH AH N Z` · fold 1 / 376 peers · U 1.956 / 100.000 · B 1.229 / 96.543 · T -2.121 / 36.702 | 96.543 | 0.212619 (different held-out models, folds 3 → 1) | Position 1 · `M AO` 87/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · retry count changed · aspiration events differ |
| 101601885/947 | `macabirefe` /ˈmeɪk.ɑb.ɪ.rəv/ · root 4 · `M EY K AA B IH R AH V` · fold 0 / 880 peers · U 1.406 / 8.977 · B 1.016 / 0.682 · T -3.352 / 0.455 | `parmirunon` /pɚˈmaɪ.rə.nən/ · root 4 · `P ER M AY R AH N AH N` · fold 0 / 880 peers · U 1.599 / 80.000 · B 1.142 / 96.932 · T -2.490 / 15.455 | 96.250 | 0.125182 | Position 1 · `M EY` 106/45888 → `P ER` 305/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `p` · retry count changed · aspiration events differ |
| 3921817393/2581 | `ratickifede` /reɪˈtɪk.ɪ.fi:d/ · root 4 · `R EY T IH K IH F IY D` · fold 3 / 889 peers · U 1.432 / 15.748 · B 1.023 / 2.587 · T -2.745 / 4.499 | `bocamilan` /ˈbəʊ.kʰə.mə.lən/ · root 4 · `B OW K AH M AH L AH N` · fold 4 / 906 peers · U 1.674 / 95.033 · B 1.145 / 96.358 · T -2.601 / 9.823 | 93.770 | 0.122332 (different held-out models, folds 3 → 4) | Position 1 · `R EY` 157/45888 → `B OW` 76/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `b` · retry count changed · aspiration events differ |
| 69212153/3259 | `olekisunieve` /ˈəʊlˌkɪ.su.ni:v/ · root 4 · `OW L K IH S UW N IY V` · fold 1 / 846 peers · U 1.372 / 5.083 · B 1.014 / 0.709 · T -3.970 / 0.000 | `infetuman` /ˈɪn.fəˌtu.mən/ · root 4 · `IH N F AH T UW M AH N` · fold 0 / 880 peers · U 1.583 / 75.114 · B 1.133 / 94.432 · T -2.181 / 48.182 | 93.723 | 0.119821 (different held-out models, folds 1 → 0) | Position 1 · `OW L` 15/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/3706 | `monittilan` /ˈmʌ.nəˌtʰɪl.ən/ · root 4 · `M AH N AH T IH L AH N` · fold 2 / 870 peers · U 1.755 / 99.540 · B 1.144 / 96.092 · T -2.170 / 46.092 | `nurcowbigim` /nɚˈkʰəʊ.bə.gɪm/ · root 4 · `N ER K OW B AH G IH M` · fold 0 / 880 peers · U 1.358 / 2.727 · B 1.013 / 0.227 · T -3.727 / 0.000 | -95.865 | -0.130996 (different held-out models, folds 2 → 0) | Position 1 · `M AH` 355/45888 → `N ER` 28/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `n` · retry count changed · aspiration events differ |
| 101601885/4912 | `thotilithan` /ðəʊ.təlˈɪθ.ən/ · root 4 · `DH OW T AH L IH TH AH N` · fold 4 / 906 peers · U 1.570 / 68.433 · B 1.128 / 90.839 · T -3.024 / 1.214 · rare `DH OW` | `wireakaifap` /wɪ.ri:ˈkʰaɪ.fəp/ · root 4 · `W IH R IY K AY F AH P` · fold 0 / 880 peers · U 1.424 / 11.932 · B 1.020 / 1.136 · T -4.025 / 0.000 | -89.702 | -0.107898 (different held-out models, folds 4 → 0) | Position 1 · `DH OW` 3/45888 → `W IH` 233/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `ð`, after `w` · retry count changed · aspiration events differ |
| 101601885/9897 | `ashasining` /əˈʃæs.ən.ɪŋ/ · root 4 · `AH SH AE S AH N IH NG` · fold 1 / 1121 peers · U 1.444 / 48.171 · B 1.090 / 87.779 · T -3.268 / 1.070 | `amitheerit` /ə.mɪˈθi:.rɪt/ · root 4 · `AH M IH TH IY R IH T` · fold 1 / 1121 peers · U 1.364 / 16.860 · B 1.013 / 1.070 · T -3.352 / 0.624 | -86.708 | -0.077464 | Position 1 · `AH SH` 13/45888 → `AH M` 71/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 2, onset 1 before `ʃ`, after `m` · retry count changed |
| 3948943232/6443 | `songanican` /ˈsɑŋ.ə.nɪ.kʰən/ · root 4 · `S AA NG AH N IH K AH N` · fold 1 / 846 peers · U 1.691 / 97.991 · B 1.128 / 91.017 · T -3.343 / 0.827 · rare `NG AH` | `coramusop` /ˈkʰɔ.rɑˌmu.səp/ · root 4 · `K AO R AA M UW S AH P` · fold 3 / 889 peers · U 1.436 / 17.210 · B 1.033 / 5.174 · T -2.988 / 1.912 | -85.842 | -0.095082 (different held-out models, folds 1 → 3) | Position 1 · `S AA` 95/45888 → `K AO` 191/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 3921817393/2986 | `hopitisont` /ˈhʌ.pʰə.tʰə.ʃʌnt/ · root 4 · `HH AH P AH T AH SH AH N T` · fold 4 / 556 peers · U 1.804 / 99.460 · B 1.166 / 90.647 · T -3.017 / 1.259 | `rolosifonk` /ˈrəʊ.lə.sə.fəŋk/ · root 4 · `R OW L AH S AH F AH NG K` · fold 1 / 571 peers · U 1.656 / 70.578 · B 1.040 / 5.954 · T -2.421 / 15.762 | -84.693 | -0.125999 (different held-out models, folds 4 → 1) | Position 1 · `HH AH` 132/45888 → `R OW` 125/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `h`, after `r` · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/7915 | `yitsorilbubarmit` /ˈjɪts.ər.əlˌbʊb.ɑr.mət/ · root 6 · `Y IH T S AH R AH L B UH B AA R M AH T` · fold 2 / 5 peers · U 1.887 / 0.000 · B 1.081 / 0.000 · T -3.815 / 0.000 · rare `UH B` | `mazwoplerdiliten` /mæʒ.wəˈpʰlɛr.də.lɪ.tʰən/ · root 6 · `M AE ZH W AH P L EH R D AH L IH T AH N` · fold 2 / 5 peers · U 2.168 / 80.000 · B 1.329 / 100.000 · T -2.829 / 0.000 | 100.000 | 0.247605 | Position 1 · `Y IH` 10/45888 → `M AE` 325/45888 | Different winning attempts (before 11, after 13) · `engineDraws` (after), syllable 1, onset 1 before `j`, after `m` · aspiration events differ |
| 69212153/8440 | `cepalugipit` /si:ˈpʰæl.ə.gə.pɪt/ · root 5 · `S IY P AE L AH G AH P IH T` · fold 0 / 353 peers · U 1.707 / 60.057 · B 1.033 / 0.567 · T -2.914 / 0.850 | `bechainatonan` /ˌbɛˈtʃeɪ.nə.tʌ.nən/ · root 5 · `B EH CH EY N AH T AH N AH N` · fold 4 / 374 peers · U 1.878 / 98.930 · B 1.218 / 94.385 · T -2.905 / 0.802 | 93.818 | 0.185002 (different held-out models, folds 0 → 4) | Position 1 · `S IY` 148/45888 → `B EH` 152/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `b` · retry count changed · aspiration events differ |
| 69212153/6455 | `hobimiretatut` /ˈhɔb.ə.mə.rɜ.tʰæ.tʊt/ · root 6 · `HH AO B AH M AH R ER T AE T UH T` · fold 3 / 110 peers · U 1.722 / 15.455 · B 1.027 / 0.000 · T -4.161 / 0.000 | `lealelatunenan` /ˈli:.lə.lə.təˌni:.nən/ · root 6 · `L IY L AH L AH T AH N IY N AH N` · fold 3 / 110 peers · U 2.169 / 100.000 · B 1.288 / 92.727 · T -3.513 / 0.000 | 92.727 | 0.261232 | Position 1 · `HH AO` 109/45888 → `L IY` 105/45888 | Different winning attempts (before 2, after 18) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `l` · retry count changed · aspiration events differ |
| 2089697863/8961 | `ackidonikinds` /əkˌɪd.ɑnˈɪ.kaɪndz/ · root 5 · `AH K IH D AA N IH K AY N D Z` · fold 3 / 200 peers · U 1.620 / 14.000 · B 1.030 / 0.500 · T -3.059 / 0.500 | `azinittingants` /ə.zɪ.nəˈtʰɪŋ.ənts/ · root 5 · `AH Z IH N AH T IH NG AH N T S` · fold 3 / 200 peers · U 1.872 / 86.000 · B 1.250 / 93.000 · T -3.194 / 0.500 · rare `NG AH` | 92.500 | 0.220043 | Position 1 · `AH K` 134/45888 → `AH Z` 2/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, coda 1 before `k`, after absent · retry count changed · aspiration events differ |
| 3921817393/9154 | `itrarogizete` /ɪˌtʰræ.rɔˈgɪ.zi:t/ · root 5 · `IH T R AE R AO G IH Z IY T` · fold 2 / 347 peers · U 1.586 / 17.003 · B 1.025 / 0.288 · T -4.103 / 0.000 | `esmowtizunan` /i:.sməʊˈtʰaɪ.zə.nən/ · root 5 · `IY S M OW T AY Z AH N AH N` · fold 4 / 374 peers · U 1.681 / 48.128 · B 1.195 / 84.492 · T -3.002 / 0.535 | 84.204 | 0.170376 (different held-out models, folds 2 → 4) | Position 1 · `IH T` 14/45888 → `IY S` 7/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `eɪ`, after `i:` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/590 | `saptaplisulenonsy` /ˈsɑp.təpˌlɪ.sʌ.lən.ən.si:/ · root 7 · `S AA P T AH P L IH S AH L AH N AH N S IY` · fold 3 / 4 peers · U 2.635 / 100.000 · B 1.324 / 100.000 · T -2.533 / 25.000 | `ratanifanclangiza` /rə.tʰə.naɪ.fænˈklɑn.dʒə.zə/ · root 7 · `R AH T AH N AY F AE N K L AA N JH AH Z AH` · fold 4 / 2 peers · U 2.116 / 0.000 · B 1.063 / 0.000 · T -3.043 / 0.000 | -100.000 | -0.260834 (different held-out models, folds 3 → 4) | Position 1 · `S AA` 95/45888 → `R AH` 180/45888 | Different winning attempts (before 9, after 6) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `r` · aspiration events differ |
| 3948943232/6542 | `vodvockolinan` /ˈvɔd.vəˌkʰʌ.lən.ən/ · root 5 · `V AO D V AH K AH L AH N AH N` · fold 3 / 200 peers · U 1.875 / 86.500 · B 1.257 / 96.500 · T -3.162 / 0.500 | `cervoevehyivac` /ˈsɚ.vəʊˌvi:.hjə.vək/ · root 5 · `S ER V OW V IY HH Y AH V AH K` · fold 2 / 214 peers · U 1.522 / 0.935 · B 1.014 / 0.000 · T -4.133 / 0.000 | -96.500 | -0.243393 (different held-out models, folds 3 → 2) | Position 1 · `V AO` 9/45888 → `S ER` 197/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `s` · retry count changed · aspiration events differ |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `jorailadechocorta` /ˈdʒɑˌreɪ.ləˌdɛ.tʃə.kɚ.tʰə/ · root 7 · `JH AA R EY L AH D EH CH AH K ER T AH` · fold 2 / 31 peers · U 1.760 / 12.903 · B 1.045 / 0.000 · T -3.779 / 0.000 | -90.323 | -0.231122 | Position 1 · `R IY` 965/45888 → `JH AA` 38/45888 | Different winning attempts (before 11, after 15) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `dʒ` · retry count changed · aspiration events differ |
| 101601885/4743 | `lesiniffiman` /lɪs.ə.nəˈfɪ.mən/ · root 5 · `L IH S AH N AH F IH M AH N` · fold 0 / 353 peers · U 1.867 / 97.450 · B 1.190 / 86.402 · T -2.706 / 2.550 | `waiviferitise` /ˈwɜ.və.fɪ.rɪ.taɪz/ · root 5 · `W ER V AH F IH R IH T AY Z` · fold 1 / 376 peers · U 1.594 / 22.074 · B 1.033 / 1.862 · T -3.189 / 1.064 | -84.541 | -0.156569 (different held-out models, folds 0 → 1) | Position 1 · `L IH` 221/45888 → `W ER` 100/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `w` · retry count changed · aspiration events differ |
| 3948943232/8422 | `tupicurnconon` /ˈtʰʌ.pə.kʰɚn.kən.ən/ · root 5 · `T AH P AH K ER N K AH N AH N` · fold 3 / 200 peers · U 1.911 / 91.500 · B 1.230 / 84.500 · T -3.289 / 0.000 | `biraddovrered` /bɪ.ræˈdʌv.rɪ.rɛd/ · root 5 · `B IH R AE D AH V R IH R EH D` · fold 3 / 200 peers · U 1.584 / 8.000 · B 1.022 / 0.000 · T -3.199 / 0.500 | -84.500 | -0.208052 | Position 1 · `T AH` 104/45888 → `B IH` 286/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `b` · retry count changed · aspiration events differ |
