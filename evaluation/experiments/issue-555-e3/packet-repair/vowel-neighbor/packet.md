# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `e3-legacy-weighted` | `f1867c134efc67c4512e7ad8fabb3adb4ad397f0` (clean) · source `cae46c075745e7122c79c119d287d9835eb26bb7476a383d05525f6f7d45c556` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v22.23.4 · linux/x64 · lock `1829034f50d0b2c86323d83dcb19ec162514b2d2e27693892235321d6a903b24` |
| After `e3-vowel-neighbor` | `f1867c134efc67c4512e7ad8fabb3adb4ad397f0` (dirty) · source `078c0128e5b1f3653c2e548ca78ab02f61ea263b4c98d0c38c809623a5ec2858` | `387b9a9bac0609c29875060b10451a0b89bfec644027d98ba5c98bc4eea4d0db` | `vowel-neighbor` (declared) | v22.23.4 · linux/x64 · lock `1829034f50d0b2c86323d83dcb19ec162514b2d2e27693892235321d6a903b24` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `987d6348c6f88d37db623ddc4b371e11ccaf290bf79f60d7bf7bb9068940c66b`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49989 | 49978 | 49975 | 49972/50000 | 0 | 0 | 31230 |
| Before root 1 | 10710 | 10699 | 10689 | 10686 | 10685/10710 | 0 | 0 | 5320 |
| Before root 2 | 26554 | 26554 | 26553 | 26553 | 26551/26554 | 0 | 0 | 17452 |
| Before root 3 | 8769 | 8769 | 8769 | 8769 | 8769/8769 | 0 | 0 | 5607 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 2043 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 808 |
| Seed 69212153 | 10000 | 9999 | 9996 | 9997 | 9997/10000 | 0 | 0 | 6241 |
| Seed 101601885 | 10000 | 9999 | 9998 | 9996 | 9995/10000 | 0 | 0 | 6263 |
| Seed 3921817393 | 10000 | 9998 | 9994 | 9994 | 9994/10000 | 0 | 0 | 6274 |
| Seed 3948943232 | 10000 | 9996 | 9994 | 9993 | 9991/10000 | 0 | 0 | 6231 |
| Seed 2089697863 | 10000 | 9997 | 9996 | 9995 | 9995/10000 | 0 | 0 | 6221 |

Showing 20 of 49989 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ | `feecsast` /ˈfi:k.səst/ | spelling, IPA, projected phones | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ | `avooths` /ˈeɪ.vuθs/ | spelling, IPA, projected phones | Same winning attempt 1 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ | `kibete` /ˈkʰaɪ.bi:t/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ | `piboring` /ˈpʰɪ.bɚ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 6, after 5) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · hiatus events differ · aspiration events differ |
| 69212153/4 | `sigedas` /ˈsaɪdʒˌdɑz/ | `heshive` /ˈhɛsˌʃaɪv/ | spelling, IPA, projected phones | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws |
| 69212153/5 | `bivogral` /ˈbɪ.və.grəl/ | `whituquepe` /ˈwɪ.tʰʊ.kʰwi:p/ | spelling, IPA, projected phones | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 69212153/6 | `tocur` /ˈtʰɑ.kɚ/ | `shore` /ˈʃɑ.rə/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 9) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/7 | `ergast` /ˈɛr.gəst/ | `erhord` /ˈɛr.hɑrd/ | spelling, IPA, projected phones | Same winning attempt 1 · Stage 1 · before generateSyllables, after engineDraws |
| 69212153/8 | `hoce` /hʌs/ | `doll` /dʌl/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 2) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 69212153/9 | `fosh` /fɔʃ/ | `pall` /pʰæl/ | spelling, IPA, projected phones | Same winning attempt 1 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 69212153/10 | `spaw` /spɔ/ | `pyoo` /pʰju/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/11 | `rissed` /rɪst/ | `pinged` /pʰɪŋd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `trobies` /ˈtʰrɔˌbi:z/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 5) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnestruming` /ˌʌnˈni:.strum.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `geems` /gi:mz/ | spelling, IPA, projected phones | Same winning attempt 2 · Stage 1 · before generateSyllables, after engineDraws |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `torjote` /ˈtʰɔr.dʒəʊt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `ficanguict` /ˈfɪkˌsæŋ.ɪkt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `scrictams` /ˈskrɪk.tʰəmz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `coukinse` /ˈkʰaʊkˌsaɪns/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `incirpses` /ˌɪnˈsaɪrps.ɪz/ | spelling, IPA, projected phones | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281123. Repeats count at every position within a word.

1093 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4028 | 5845 | +1817 | 143.561 | 207.916 |
| `AO R` | 285 | 1547 | +1262 | 10.158 | 55.029 |
| `EY T` | 531 | 1776 | +1245 | 18.925 | 63.175 |
| `S T` | 2740 | 3850 | +1110 | 97.656 | 136.951 |
| `EY SH` | 93 | 988 | +895 | 3.315 | 35.145 |
| `AH K` | 2599 | 1189 | -1410 | 92.630 | 42.295 |
| `AH R` | 1297 | 320 | -977 | 46.226 | 11.383 |
| `B R` | 1293 | 560 | -733 | 46.083 | 19.920 |
| `AH T` | 2794 | 2120 | -674 | 99.580 | 75.412 |
| `R AH` | 2864 | 2222 | -642 | 102.075 | 79.040 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 1 | 45.852 | 34.416 | 10670/49999 | 0.351 | 6.483 | -3.047 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 57.581 | 54.194 | 594/10710 | 0.092 | -0.204 | -1.457 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 45.878 | 33.377 | 5339/26554 | 2.072 | 6.878 | -3.167 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 37.386 | 21.945 | 2788/8769 | -2.221 | 4.941 | -4.390 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 25.606 | 11.616 | 1399/2969 | -7.494 | 1.684 | -3.065 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 1 | 18.883 | 7.181 | 550/997 | -11.520 | 0.764 | -5.136 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 7.206 | 27643/49999 (55.29%) | 2297/50000 (4.59%) | 2859/50000 (5.72%) | 1671/50000 (3.34%) | 0.79% to 0.92% (mean 0.88%) per seed | 0.99% to 1.40% (mean 1.19%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 7.521 | 5474/10000 (54.74%) | 470/10000 (4.70%) | 576/10000 (5.76%) | 326/10000 (3.26%) | 91/10000 (0.91%) | 125/10000 (1.25%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 7.158 | 5562/10000 (55.62%) | 453/10000 (4.53%) | 567/10000 (5.67%) | 333/10000 (3.33%) | 79/10000 (0.79%) | 99/10000 (0.99%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 7.118 | 5526/10000 (55.26%) | 428/10000 (4.28%) | 577/10000 (5.77%) | 339/10000 (3.39%) | 92/10000 (0.92%) | 119/10000 (1.19%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 7.291 | 5507/10000 (55.07%) | 449/10000 (4.49%) | 592/10000 (5.92%) | 338/10000 (3.38%) | 92/10000 (0.92%) | 140/10000 (1.40%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 6.916 | 5574/9999 (55.75%) | 497/10000 (4.97%) | 547/10000 (5.47%) | 335/10000 (3.35%) | 84/10000 (0.84%) | 110/10000 (1.10%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 6.916 to 7.521 (mean 7.201) | 1.105 to 1.846 (mean 1.449) | 1.446 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 54.74% to 55.75% (mean 55.29%) | -4.84 to -3.77 (mean -4.08) | -4.08 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 4.28% to 4.97% (mean 4.59%) | -2.74 to -1.84 (mean -2.39) | -2.39 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 5.47% to 5.92% (mean 5.72%) | +0.23 to +0.69 (mean +0.51) | +0.51 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 3.26% to 3.39% (mean 3.34%) | -0.38 to +0.10 (mean -0.10) | -0.10 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 0.79% to 0.92% (mean 0.88%) | -0.13 to +0.13 (mean -0.02) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 0.99% to 1.40% (mean 1.19%) | -0.03 to +0.35 (mean +0.19) | — |

251 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 87 |
| before | `IY NG` | 1 | 179 | 6 |
| before | `L L` | 3 | 114 | 89 |
| before | `OW NG` | 0 | 111 | 0 |
| before | `F K` | 4 | 100 | 18 |
| before | `Y EY` | 4 | 98 | 89 |
| before | `V UW` | 2 | 86 | 81 |
| before | `AW K` | 0 | 77 | 6 |
| before | `Y AY` | 1 | 75 | 77 |
| before | `AY NG` | 0 | 73 | 0 |
| after | `AH IH` | 1 | 72 | 156 |
| after | `NG AH` | 4 | 71 | 97 |
| after | `L L` | 3 | 114 | 89 |
| after | `Y EY` | 4 | 98 | 89 |
| after | `UH N` | 4 | 248 | 87 |
| after | `V UW` | 2 | 86 | 81 |
| after | `Y AY` | 1 | 75 | 77 |
| after | `EY HH` | 4 | 19 | 56 |
| after | `G ZH` | 4 | 0 | 54 |
| after | `AY HH` | 0 | 11 | 46 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | -0.186 | 9999 | 2.364 | 9999 |
| 101601885 | 0.000 | 10000 | 2.642 | 10000 |
| 3921817393 | -0.455 | 10000 | 2.267 | 10000 |
| 3948943232 | -0.338 | 9999 | 2.031 | 9999 |
| 2089697863 | -0.420 | 9999 | 1.771 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | -1.246 to 1.215 (5 seeds) | 5.449 to 6.936 (5 seeds) | -3.420 to -2.852 (5 seeds) |
| 1 | -1.373 to 1.120 (5 seeds) | -2.959 to 1.112 (5 seeds) | -2.378 to -0.811 (5 seeds) |
| 2 | 0.357 to 3.296 (5 seeds) | 5.795 to 7.732 (5 seeds) | -4.058 to -2.557 (5 seeds) |
| 3 | -4.756 to -0.314 (5 seeds) | 3.552 to 7.069 (5 seeds) | -6.006 to -2.088 (5 seeds) |
| 4 | -9.808 to -4.552 (5 seeds) | 0.721 to 3.544 (5 seeds) | -6.397 to -1.730 (5 seeds) |
| 5+ | -14.400 to -8.510 (5 seeds) | -0.907 to 2.387 (5 seeds) | -12.575 to -1.463 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 0 | 46.241 | 34.484 | 2134/10000 | 0.459 | 6.334 | -2.852 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 58.666 | 55.381 | 114/2120 | 1.120 | 0.297 | -1.038 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 46.521 | 33.838 | 1070/5337 | 2.934 | 6.650 | -3.054 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 36.081 | 21.034 | 552/1729 | -4.756 | 3.552 | -4.164 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 26.040 | 11.881 | 286/616 | -7.804 | 1.508 | -2.597 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 0 | 20.215 | 7.033 | 112/198 | -10.801 | 2.256 | -6.379 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 0 | 45.702 | 34.267 | 2169/10000 | 1.215 | 6.936 | -2.890 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 57.161 | 54.303 | 138/2195 | 0.640 | 1.112 | -1.139 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 46.267 | 33.559 | 1048/5298 | 3.050 | 7.382 | -4.058 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 36.431 | 20.407 | 599/1724 | -0.474 | 3.656 | -2.088 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 25.774 | 12.158 | 270/578 | -4.552 | 1.539 | -1.730 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 0 | 18.946 | 6.916 | 114/205 | -11.963 | -0.264 | -1.463 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 45.831 | 34.361 | 2154/10000 | 0.699 | 6.641 | -3.180 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 57.773 | 54.489 | 110/2145 | 0.323 | 0.358 | -2.378 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 45.944 | 34.109 | 1038/5241 | 3.296 | 7.732 | -3.301 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 36.901 | 20.993 | 582/1792 | -3.506 | 4.710 | -4.129 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 25.072 | 9.720 | 309/613 | -9.808 | 0.834 | -2.447 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 16.850 | 7.093 | 115/209 | -14.400 | -0.907 | -2.392 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 0 | 45.928 | 34.197 | 2079/10000 | -1.246 | 5.449 | -2.892 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 57.193 | 53.343 | 116/2096 | -1.373 | -2.959 | -0.811 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 45.845 | 32.534 | 1058/5359 | 0.531 | 5.795 | -2.874 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 38.117 | 22.767 | 526/1759 | -2.195 | 5.272 | -5.514 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 27.134 | 12.601 | 258/568 | -7.192 | 0.721 | -2.113 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 0 | 21.014 | 7.616 | 121/218 | -8.510 | 0.912 | -4.403 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 45.385 | 34.570 | 2134/9999 | 0.041 | 6.701 | -3.420 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 56.966 | 53.952 | 116/2154 | -0.054 | -0.252 | -1.903 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 44.717 | 32.890 | 1125/5319 | 0.357 | 6.668 | -2.557 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 39.225 | 24.072 | 529/1765 | -0.314 | 7.069 | -6.006 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 25.000 | 11.805 | 276/594 | -6.836 | 3.544 | -6.397 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 18.883 | 7.527 | 88/167 | -9.688 | 2.387 | -12.575 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ · root 2 · `S AO N T OW R M` · fold 3 / 1430 peers · U 1.387 / 53.706 · B 1.020 / 14.545 · T -3.810 / 0.559 | `feecsast` /ˈfi:k.səst/ · root 2 · `F IY K S AH S T` · fold 1 / 1429 peers · U 1.488 / 90.693 · B 1.059 / 76.837 · T -2.817 / 10.287 | 62.291 |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ · root 2 · `IH K OW TH S` · fold 2 / 1396 peers · U 1.166 / 6.805 · B 1.007 / 7.020 · T -3.599 / 1.719 | `avooths` /ˈeɪ.vuθs/ · root 2 · `EY V UW TH S` · fold 3 / 1392 peers · U 1.089 / 0.144 · B 1.001 / 0.000 · T -3.629 / 1.724 · rare `V UW` | -7.020 |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ · root 2 · `V AE CH OW L` · fold 1 / 1389 peers · U 1.168 / 6.911 · B 1.005 / 4.104 · T -4.276 / 0.360 | `kibete` /ˈkʰaɪ.bi:t/ · root 2 · `K AY B IY T` · fold 3 / 1392 peers · U 1.265 / 59.052 · B 1.005 / 2.371 · T -4.124 / 0.359 | -1.733 |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ · root 2 · `HH AH L EY IH NG` · fold 0 / 1543 peers · U 1.301 / 41.478 · B 1.046 / 75.049 · T -2.187 / 63.772 | `piboring` /ˈpʰɪ.bɚ.ɪŋ/ · root 2 · `P IH B ER IH NG` · fold 1 / 1541 peers · U 1.374 / 78.585 · B 1.045 / 72.096 · T -2.787 / 14.731 | -2.953 |
| 101601885/0 | `insmilled` /ˌɪnˈsmɪld/ · root 1 · `IH N S M IH L D` · fold 3 / 1430 peers · U 1.419 / 69.441 · B 1.051 / 63.077 · T -2.250 / 51.189 | `insquicked` /ˌɪnˈskwɪkt/ · root 1 · `IH N S K W IH K T` · fold 2 / 1236 peers · U 1.479 / 64.159 · B 1.069 / 66.343 · T -2.321 / 36.893 | 3.266 |
| 101601885/1 | `cebues` /ˈsɜ.buz/ · root 2 · `S ER B UW Z` · fold 0 / 1430 peers · U 1.216 / 26.713 · B 1.007 / 8.392 · T -3.437 / 3.776 | `gashors` /ˈgeɪ.ʃɚz/ · root 2 · `G EY SH ER Z` · fold 2 / 1396 peers · U 1.171 / 7.880 · B 1.013 / 25.716 · T -2.740 / 17.980 | 17.325 |
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `ocorburvepash` /ˈɔ.kɚ.bɚ.və.pəʃ/ · root 5 · `AO K ER B ER V AH P AH SH` · fold 1 / 571 peers · U 1.417 / 4.028 · B 1.009 / 0.000 · T -4.348 / 0.000 | -0.692 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `lingrounded` /ˈlɪn.graʊnd.əd/ · root 2 · `L IH N G R AW N D AH D` · fold 3 / 607 peers · U 1.582 / 39.044 · B 1.037 / 3.789 · T -2.248 / 28.171 | -15.221 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chene` /tʃi:n/ · root 1 · `CH IY N` · fold 0 / 447 peers · U 1.147 / 54.139 · B 1.004 / 34.228 · T -2.808 / 44.743 | -58.277 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebesortest` /ˌpʰri:ˈbɛ.sɚt.ɪst/ · root 2 · `P R IY B EH S ER T IH S T` · fold 3 / 329 peers · U 1.707 / 56.839 · B 1.100 / 33.739 · T -2.569 / 6.383 | 24.229 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `fyered` /fjɚt/ · root 1 · `F Y ER T` · fold 0 / 930 peers · U 1.157 / 23.978 · B 1.003 / 5.484 · T -4.504 / 0.323 | -86.255 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `zeasramp` /zi:sˈræmp/ · root 2 · `Z IY S R AE M P` · fold 2 / 1367 peers · U 1.234 / 3.146 · B 1.008 / 1.317 · T -4.256 / 0.146 | 0.827 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `bingonive` /ˌbɪŋˈəʊn.ɪv/ · root 2 · `B IH NG OW N IH V` · fold 3 / 1430 peers · U 1.346 / 35.524 · B 1.024 / 21.189 · T -3.936 / 0.420 · rare `NG OW` | -21.259 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crot` /kʰrɑt/ · root 1 · `K R AA T` · fold 3 / 1005 peers · U 1.281 / 94.328 · B 1.017 / 71.741 · T -2.522 / 48.955 | -3.156 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snutormat` /ˈsnu.tʰɚ.mət/ · root 3 · `S N UW T ER M AH T` · fold 4 / 1188 peers · U 1.581 / 94.865 · B 1.044 / 33.670 · T -2.370 / 31.481 | -50.758 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `panodallimig` /pʰæ.nə.dæˈlɪ.mɪg/ · root 5 · `P AE N AH D AE L IH M IH G` · fold 0 / 353 peers · U 1.639 / 30.312 · B 1.043 / 1.983 · T -3.094 / 0.283 | 1.983 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `linned` /lɪnd/ · root 1 · `L IH N D` · fold 4 / 920 peers · U 1.272 / 93.696 · B 1.029 / 95.652 · T -2.426 / 56.304 | 16.293 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `cockyentalding` /ˈkʰɑ.kʰjɪn.təld.ɪŋ/ · root 3 · `K AA K Y IH N T AH L D IH NG` · fold 3 / 200 peers · U 1.809 / 64.000 · B 1.133 / 40.000 · T -2.810 / 0.500 | -4.000 |
| 2089697863/2 | `tensborsing` /ˈtʰɛns.bɚs.ɪŋ/ · root 2 · `T EH N S B ER S IH NG` · fold 4 / 906 peers · U 1.506 / 41.060 · B 1.087 / 66.115 · T -2.744 / 5.408 | `maulsteeling` /ˈmɔlˌsti:l.ɪŋ/ · root 2 · `M AO L S T IY L IH NG` · fold 2 / 870 peers · U 1.502 / 41.724 · B 1.079 / 53.448 · T -2.423 / 20.805 | -12.667 |
| 2089697863/3 | `humesher` /ˈhuˌmɛʃ.ɚ/ · root 2 · `HH UW M EH SH ER` · fold 2 / 1504 peers · U 1.182 / 2.726 · B 1.005 / 1.130 · T -3.080 / 5.785 | `rashouter` /ˈreɪˌʃaʊt.ɚ/ · root 2 · `R EY SH AW T ER` · fold 4 / 1540 peers · U 1.213 / 8.506 · B 1.012 / 9.870 · T -3.422 / 2.013 | 8.740 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/4867 | `alve` /ɑlv/ · root 1 · `AA L V` · fold 2 / 414 peers · U 1.079 / 12.560 · B 1.000 / 1.208 · T -3.286 / 16.908 | `ince` /ɪns/ · root 1 · `IH N S` · fold 0 / 447 peers · U 1.210 / 93.960 · B 1.039 / 99.776 · T -1.798 / 99.553 | 98.569 | 0.038796 (different held-out models, folds 2 → 0) | Position 1 · `AA L` 10/45888 → `IH N` 1425/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws |
| 3921817393/3410 | `booged` /bʊdʒd/ · root 1 · `B UH JH D` · fold 1 / 998 peers · U 1.125 / 9.820 · B 1.003 / 3.206 · T -3.402 / 5.210 · rare `UH JH` | `kissed` /kʰɪst/ · root 1 · `K IH S T` · fold 0 / 930 peers · U 1.365 / 99.839 · B 1.051 / 99.624 · T -2.445 / 57.366 · dictionary pronunciation · dictionary spelling | 96.417 | 0.048507 (different held-out models, folds 1 → 0) | Position 1 · `B UH` 107/45888 → `K IH` 92/45888 | Different winning attempts (before 2, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 101601885/8629 | `shorve` /ʃʌrv/ · root 1 · `SH AH R V` · fold 1 / 998 peers · U 1.178 / 38.377 · B 1.002 / 1.303 · T -5.024 / 0.000 | `faust` /fɔst/ · root 1 · `F AO S T` · fold 0 / 930 peers · U 1.247 / 83.763 · B 1.032 / 95.806 · T -2.682 / 33.118 | 94.504 | 0.029954 (different held-out models, folds 1 → 0) | Position 1 · `SH AH` 51/45888 → `F AO` 256/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws |
| 3948943232/426 | `heeshes` /ˈhi:ʃ.ɪz/ · root 1 · `HH IY SH IH Z` · fold 0 / 1430 peers · U 1.198 / 16.364 · B 1.005 / 4.196 · T -3.038 / 10.070 | `risses` /ˈrɪs.əz/ · root 1 · `R IH S AH Z` · fold 0 / 1430 peers · U 1.416 / 99.650 · B 1.053 / 98.322 · T -1.990 / 88.951 | 94.126 | 0.047398 | Position 1 · `HH IY` 51/45888 → `R IH` 635/45888 | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 3948943232/9726 | `saved` /sɑvd/ · root 1 · `S AA V D` · fold 2 / 976 peers · U 1.239 / 81.148 · B 1.003 / 5.840 · T -3.169 / 9.631 · dictionary spelling | `tissed` /tʰɪst/ · root 1 · `T IH S T` · fold 0 / 930 peers · U 1.318 / 98.602 · B 1.052 / 99.677 · T -2.397 / 62.473 | 93.837 | 0.048830 (different held-out models, folds 2 → 0) | Position 1 · `S AA` 95/45888 → `T IH` 109/45888 | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/1458 | `dists` /dɪsts/ · root 1 · `D IH S T S` · fold 1 / 1389 peers · U 1.395 / 98.344 · B 1.085 / 100.000 · T -1.388 / 100.000 | `shimfs` /ʃaɪmfs/ · root 1 · `SH AY M F S` · fold 0 / 1430 peers · U 1.168 / 7.832 · B 1.003 / 0.699 · T -3.982 / 0.350 | -99.301 | -0.081789 (different held-out models, folds 1 → 0) | Position 1 · `D IH` 1369/45888 → `SH AY` 17/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws |
| 3948943232/6851 | `sossed` /sʌst/ · root 1 · `S AH S T` · fold 2 / 976 peers · U 1.357 / 100.000 · B 1.044 / 99.590 · T -2.021 / 93.648 | `choched` /tʃʌtʃt/ · root 1 · `CH AH CH T` · fold 3 / 1005 peers · U 1.182 / 38.408 · B 1.002 / 0.796 · T -3.711 / 2.488 | -98.794 | -0.042098 (different held-out models, folds 2 → 3) | Position 1 · `S AH` 528/45888 → `CH AH` 21/45888 | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 3948943232/1088 | `ins` /ɪnz/ · root 1 · `IH N Z` · fold 1 / 401 peers · U 1.146 / 58.105 · B 1.031 / 99.002 · T -1.974 / 98.753 · dictionary pronunciation · dictionary spelling | `ines` /aɪnz/ · root 1 · `AY N Z` · fold 4 / 394 peers · U 1.094 / 18.020 · B 1.000 / 1.015 · T -3.792 / 7.614 | -97.987 | -0.030448 (different held-out models, folds 1 → 4) | Position 1 · `IH N` 1425/45888 → `AY N` 0/45888 | Different winning attempts (before 5, after 3) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 3948943232/6797 | `pra` /pʰrɑ/ · root 1 · `P R AA` · fold 1 / 401 peers · U 1.181 / 83.791 · B 1.027 / 98.254 · T -2.787 / 49.127 | `gwer` /gwɚ/ · root 1 · `G W ER` · fold 0 / 447 peers · U 1.057 / 4.922 · B 1.000 / 2.013 · T -5.219 / 0.447 | -96.241 | -0.026565 (different held-out models, folds 1 → 0) | Position 1 · `P R` 1002/45888 → `G W` 6/45888 | Different winning attempts (before 3, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/2531 | `ick` /ɪk/ · root 1 · `IH K` · fold 2 / 55 peers · U 1.089 / 76.364 · B 1.006 / 96.364 · T -2.133 / 100.000 | `une` /un/ · root 1 · `UW N` · fold 3 / 65 peers · U 1.068 / 61.538 · B 1.000 / 0.769 · T -4.999 / 1.538 | -95.594 | -0.005601 (different held-out models, folds 2 → 3) | Position 1 · `IH K` 244/45888 → `UW N` 0/45888 | Same winning attempt 3 · Stage 1 · before generateSyllables, after engineDraws |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/1600 | `wathed` /ˈweɪˌθɛd/ · root 2 · `W EY TH EH D` · fold 2 / 1396 peers · U 1.122 / 1.146 · B 1.003 / 0.645 · T -4.463 / 0.287 | `disal` /ˈdɪ.səl/ · root 2 · `D IH S AH L` · fold 3 / 1392 peers · U 1.441 / 99.713 · B 1.095 / 100.000 · T -1.658 / 99.569 | 99.355 | 0.092108 (different held-out models, folds 2 → 3) | Position 1 · `W EY` 102/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 4) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 3921817393/8989 | `relmpeas` /ˈrɜlmˌpi:s/ · root 2 · `R ER L M P IY S` · fold 3 / 1430 peers · U 1.315 / 22.937 · B 1.007 / 0.699 · T -5.125 / 0.000 | `hantran` /ˈhæn.trən/ · root 2 · `HH AE N T R AH N` · fold 0 / 1435 peers · U 1.498 / 92.265 · B 1.093 / 98.955 · T -1.918 / 88.571 | 98.255 | 0.086072 (different held-out models, folds 3 → 0) | Position 1 · `R ER` 0/45888 → `HH AE` 222/45888 | Different winning attempts (before 8, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 101601885/9619 | `bolscairms` /ˈbɔlˌskeɪrmz/ · root 2 · `B AO L S K EY R M Z` · fold 2 / 870 peers · U 1.422 / 14.023 · B 1.015 / 0.460 · T -3.660 / 0.115 | `dinstants` /ˈdɪn.stənts/ · root 2 · `D IH N S T AH N T S` · fold 2 / 870 peers · U 1.749 / 99.425 · B 1.157 / 98.621 · T -1.912 / 82.989 | 98.161 | 0.142724 | Position 1 · `B AO` 78/45888 → `D IH` 1369/45888 | Different winning attempts (before 7, after 11) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 69212153/9592 | `hearvip` /ˈhi:r.vɪp/ · root 2 · `HH IY R V IH P` · fold 0 / 1543 peers · U 1.252 / 18.146 · B 1.005 / 1.102 · T -3.436 / 2.722 | `mental` /ˈmɛn.təl/ · root 2 · `M EH N T AH L` · fold 2 / 1504 peers · U 1.473 / 98.371 · B 1.078 / 99.235 · T -1.760 / 97.507 · dictionary pronunciation · dictionary spelling | 98.134 | 0.072906 (different held-out models, folds 0 → 2) | Position 1 · `HH IY` 51/45888 → `M EH` 247/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 3948943232/26 | `atrooths` /ˈɑtˌruθs/ · root 2 · `AA T R UW TH S` · fold 2 / 1504 peers · U 1.188 / 3.590 · B 1.007 / 2.061 · T -3.735 / 0.864 | `intans` /ˈɪn.tənz/ · root 2 · `IH N T AH N Z` · fold 4 / 1540 peers · U 1.436 / 94.545 · B 1.094 / 99.935 · T -1.603 / 99.740 | 97.874 | 0.087685 (different held-out models, folds 2 → 4) | Position 1 · `AA T` 3/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 3) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/2360 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `oshoy` /ˈəʊˌʃɔɪ/ · root 2 · `OW SH OY` · fold 3 / 431 peers · U 1.012 / 0.000 · B 1.000 / 0.464 · T -4.687 / 0.464 · rare `SH OY` | -99.312 | -0.034841 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `OW SH` 8/45888 | Different winning attempts (before 10, after 17) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 101601885/4450 | `innom` /ˈɪnˌʌm/ · root 2 · `IH N AH M` · fold 0 / 930 peers · U 1.199 / 53.011 · B 1.040 / 99.032 · T -2.160 / 83.763 | `oshune` /ˌəʊˈʃun/ · root 2 · `OW SH UW N` · fold 2 / 976 peers · U 1.069 / 0.512 · B 1.001 / 0.512 · T -4.209 / 1.025 | -98.520 | -0.038216 (different held-out models, folds 0 → 2) | Position 1 · `IH N` 1425/45888 → `OW SH` 8/45888 | Different winning attempts (before 4, after 3) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 3948943232/4021 | `inner` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation · dictionary spelling | `asha` /ˈeɪ.ʃə/ · root 2 · `EY SH AH` · fold 3 / 431 peers · U 1.048 / 2.088 · B 1.000 / 0.464 · T -4.697 / 0.464 | -98.394 | -0.032530 (different held-out models, folds 4 → 3) | Position 1 · `IH N` 1425/45888 → `EY SH` 0/45888 | Different winning attempts (before 0, after 3) · Stage 1 · before generateSyllables, after engineDraws |
| 3948943232/9902 | `wissand` /ˈwɪs.ənd/ · root 2 · `W IH S AH N D` · fold 0 / 1543 peers · U 1.454 / 97.602 · B 1.081 / 99.417 · T -2.316 / 49.125 | `kibmeach` /ˈkʰɪbˌmi:tʃ/ · root 2 · `K IH B M IY CH` · fold 2 / 1504 peers · U 1.288 / 31.848 · B 1.005 / 1.130 · T -4.836 / 0.066 | -98.286 | -0.075226 (different held-out models, folds 0 → 2) | Position 1 · `W IH` 233/45888 → `K IH` 92/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 3948943232/5772 | `antan` /ˈɑn.tən/ · root 2 · `AA N T AH N` · fold 1 / 1389 peers · U 1.333 / 89.417 · B 1.057 / 98.632 · T -2.366 / 50.324 | `ousmuse` /ˈaʊz.mus/ · root 2 · `AW Z M UW S` · fold 4 / 1376 peers · U 1.120 / 1.017 · B 1.002 / 0.363 · T -5.257 / 0.000 | -98.269 | -0.055161 (different held-out models, folds 1 → 4) | Position 1 · `AA N` 44/45888 → `AW Z` 0/45888 | Different winning attempts (before 3, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/1960 | `yiecaifede` /ˈjaɪ.keɪ.fi:d/ · root 3 · `Y AY K EY F IY D` · fold 0 / 1435 peers · U 1.212 / 1.603 · B 1.006 / 0.557 · T -5.213 / 0.000 · rare `Y AY` | `cukinan` /ˈku.kʰə.nən/ · root 3 · `K UW K AH N AH N` · fold 1 / 1429 peers · U 1.548 / 98.251 · B 1.097 / 99.230 · T -2.546 / 23.023 | 98.673 | 0.090652 (different held-out models, folds 0 → 1) | Position 1 · `Y AY` 1/45888 → `K UW` 41/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 2089697863/5269 | `smilirouk` /ˈsmɪ.lɪ.raʊk/ · root 3 · `S M IH L IH R AW K` · fold 3 / 1203 peers · U 1.335 / 9.061 · B 1.013 / 0.582 · T -3.956 / 0.000 · rare `AW K` | `spenunan` /ˈspɛ.nə.nən/ · root 3 · `S P EH N AH N AH N` · fold 3 / 1203 peers · U 1.574 / 94.347 · B 1.116 / 98.587 · T -2.230 / 45.553 | 98.005 | 0.103387 | Position 1 · `S M` 104/45888 → `S P` 458/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws |
| 3921817393/2565 | `yeralemy` /jɪˈreɪl.mi:/ · root 3 · `Y IH R EY L M IY` · fold 4 / 1471 peers · U 1.329 / 25.969 · B 1.010 / 1.632 · T -3.111 / 4.215 | `cannonda` /kʰəˈnʌn.də/ · root 3 · `K AH N AH N D AH` · fold 4 / 1471 peers · U 1.613 / 99.796 · B 1.097 / 99.184 · T -2.403 / 32.495 | 97.553 | 0.086533 | Position 1 · `Y IH` 10/45888 → `K AH` 1021/45888 | Same winning attempt 1 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 3921817393/1615 | `hatniflop` /ˌhɑtˈnɪf.ləp/ · root 3 · `HH AA T N IH F L AH P` · fold 1 / 846 peers · U 1.465 / 26.596 · B 1.022 / 2.364 · T -3.350 / 0.827 | `hortantan` /ˈhɔr.tʰən.tən/ · root 3 · `HH AO R T AH N T AH N` · fold 4 / 906 peers · U 1.726 / 98.675 · B 1.169 / 99.448 · T -1.908 / 80.795 | 97.084 | 0.147399 (different held-out models, folds 1 → 4) | Position 1 · `HH AA` 211/45888 → `HH AO` 109/45888 | Different winning attempts (before 1, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 3948943232/6931 | `talmepeel` /ˈtʰæl.mi:ˌpʰi:l/ · root 3 · `T AE L M IY P IY L` · fold 0 / 1228 peers · U 1.343 / 12.704 · B 1.014 / 1.466 · T -3.700 / 0.326 | `tortiman` /ˈtʰɑr.tʰə.mən/ · root 3 · `T AA R T AH M AH N` · fold 0 / 1228 peers · U 1.600 / 96.336 · B 1.114 / 98.127 · T -1.974 / 79.805 | 96.661 | 0.100531 | Position 1 · `T AE` 172/45888 → `T AA` 92/45888 | Same winning attempt 1 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7671 | `nugeanon` /ˈnudʒ.ənˌʌn/ · root 3 · `N UW JH AH N AH N` · fold 1 / 1429 peers · U 1.430 / 72.778 · B 1.089 / 98.111 · T -2.897 / 7.908 | `wabapar` /ˈweɪ.bɑ.pʰər/ · root 3 · `W EY B AA P AH R` · fold 4 / 1471 peers · U 1.256 / 6.118 · B 1.008 / 0.476 · T -4.422 / 0.000 | -97.635 | -0.081335 (different held-out models, folds 1 → 4) | Position 1 · `N UW` 119/45888 → `W EY` 102/45888 | Different winning attempts (before 0, after 6) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 3948943232/2169 | `rickilan` /ˈrɪk.sə.lən/ · root 3 · `R IH K S AH L AH N` · fold 1 / 1121 peers · U 1.656 / 99.197 · B 1.136 / 99.643 · T -2.103 / 63.961 | `dalserman` /ˈdɑl.sɚˌmæn/ · root 3 · `D AA L S ER M AE N` · fold 3 / 1203 peers · U 1.424 / 38.321 · B 1.019 / 2.494 · T -3.089 / 1.995 | -97.149 | -0.116748 (different held-out models, folds 1 → 3) | Position 1 · `R IH` 635/45888 → `D AA` 120/45888 | Different winning attempts (before 1, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 2089697863/7049 | `snassulen` /snəˈsʌl.ən/ · root 3 · `S N AH S AH L AH N` · fold 1 / 1121 peers · U 1.646 / 99.019 · B 1.116 / 98.305 · T -2.265 / 41.838 | `vyillanor` /vjəˈlæ.nɔr/ · root 3 · `V Y AH L AE N AO R` · fold 1 / 1121 peers · U 1.213 / 0.357 · B 1.018 / 2.765 · T -3.564 / 0.268 | -95.540 | -0.098416 | Position 1 · `S N` 166/45888 → `V Y` 10/45888 | Different winning attempts (before 0, after 6) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 3948943232/9736 | `silocant` /səlˈʌ.kənt/ · root 3 · `S AH L AH K AH N T` · fold 2 / 1236 peers · U 1.702 / 99.838 · B 1.106 / 95.550 · T -2.041 / 71.521 | `bihafapt` /baɪˈhɑ.fəpt/ · root 3 · `B AY HH AA F AH P T` · fold 4 / 1188 peers · U 1.360 / 15.657 · B 1.011 / 1.263 · T -4.179 / 0.084 · rare `AY HH` | -94.288 | -0.094320 (different held-out models, folds 2 → 4) | Position 1 · `S AH` 528/45888 → `B AY` 131/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · boundary events differ · hiatus events differ · aspiration events differ |
| 3948943232/5320 | `sticaishan` /ˈstɪˌkʰeɪʃ.ən/ · root 3 · `S T IH K EY SH AH N` · fold 2 / 1236 peers · U 1.444 / 46.521 · B 1.098 / 92.476 · T -1.602 / 99.838 | `spetubat` /ˈspɛ.tuˌbæt/ · root 3 · `S P EH T UW B AE T` · fold 2 / 1236 peers · U 1.375 / 20.550 · B 1.016 / 1.780 · T -3.539 / 0.566 | -90.696 | -0.082064 | Position 1 · `S T` 879/45888 → `S P` 458/45888 | Different winning attempts (before 0, after 2) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/2504 | `durnaeripac` /ˈdɚ.neɪˌrɪ.pək/ · root 4 · `D ER N EY R IH P AH K` · fold 2 / 870 peers · U 1.477 / 31.839 · B 1.015 / 0.690 · T -3.850 / 0.000 | `shanilemen` /ˈʃæ.nəˌli:.mən/ · root 4 · `SH AE N AH L IY M AH N` · fold 4 / 906 peers · U 1.618 / 85.541 · B 1.143 / 95.806 · T -2.526 / 13.576 | 95.116 | 0.127911 (different held-out models, folds 2 → 4) | Position 1 · `D ER` 47/45888 → `SH AE` 54/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 69212153/3827 | `rocigoovack` /ˈrʌ.sɪgˌʊ.vək/ · root 4 · `R AH S IH G UH V AH K` · fold 0 / 880 peers · U 1.458 / 20.682 · B 1.021 / 1.477 · T -3.771 / 0.000 · rare `UH V` | `hinosenan` /hɪˈnɑ.sə.nən/ · root 4 · `HH IH N AA S AH N AH N` · fold 0 / 880 peers · U 1.694 / 96.932 · B 1.139 / 95.795 · T -2.583 / 10.341 | 94.318 | 0.117395 | Position 1 · `R AH` 180/45888 → `HH IH` 136/45888 | Different winning attempts (before 0, after 7) · Stage 1 · before generateSyllables, after engineDraws · retry count changed |
| 69212153/1868 | `lugeziplin` /ˌlʊ.gəˈzaɪ.plɪn/ · root 4 · `L UH G AH Z AY P L IH N` · fold 1 / 571 peers · U 1.488 / 15.061 · B 1.016 / 0.000 · T -4.520 / 0.000 | `dizifistan` /dɪˈzaɪ.fə.stən/ · root 4 · `D IH Z AY F AH S T AH N` · fold 3 / 607 peers · U 1.734 / 91.598 · B 1.176 / 94.234 · T -2.508 / 11.038 | 94.234 | 0.159548 (different held-out models, folds 1 → 3) | Position 1 · `L UH` 14/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 2089697863/7803 | `cracabivite` /ˈkʰreɪk.ə.bə.vaɪt/ · root 4 · `K R EY K AH B AH V AY T` · fold 1 / 571 peers · U 1.609 / 50.963 · B 1.035 / 3.327 · T -2.738 / 4.203 | `prediraishan` /pʰri:.dɪˈreɪ.ʃən/ · root 4 · `P R IY D IH R EY SH AH N` · fold 3 / 607 peers · U 1.617 / 54.036 · B 1.179 / 95.387 · T -2.008 / 61.120 | 92.060 | 0.144491 (different held-out models, folds 1 → 3) | Position 1 · `K R` 444/45888 → `P R` 1002/45888 | Different winning attempts (before 0, after 4) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 69212153/5202 | `uchernabowl` /ˌʌˈtʃɛrn.əb.əʊl/ · root 4 · `AH CH EH R N AH B OW L` · fold 2 / 870 peers · U 1.372 / 5.632 · B 1.020 / 1.724 · T -3.583 / 0.345 | `urmodunton` /ɚ.mɔˈdʌn.tʰən/ · root 4 · `ER M AO D AH N T AH N` · fold 1 / 846 peers · U 1.571 / 71.749 · B 1.133 / 93.026 · T -2.877 / 3.783 | 91.302 | 0.112900 (different held-out models, folds 2 → 1) | Position 1 · `AH CH` 9/45888 → `ER M` 1/45888 | Different winning attempts (before 1, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/3706 | `monittilan` /ˈmʌ.nəˌtʰɪl.ən/ · root 4 · `M AH N AH T IH L AH N` · fold 2 / 870 peers · U 1.755 / 99.540 · B 1.144 / 96.092 · T -2.170 / 46.092 | `dokerserhac` /ˈdəʊ.kʰɚ.sɚ.hək/ · root 4 · `D OW K ER S ER HH AH K` · fold 0 / 880 peers · U 1.456 / 20.114 · B 1.016 / 0.568 · T -3.901 / 0.000 | -95.524 | -0.128296 (different held-out models, folds 2 → 0) | Position 1 · `M AH` 355/45888 → `D OW` 53/45888 | Same winning attempt 0 · Stage 1 · before generateSyllables, after engineDraws · boundary events differ · hiatus events differ · aspiration events differ |
| 3948943232/6443 | `songanican` /ˈsɑŋ.ə.nɪ.kʰən/ · root 4 · `S AA NG AH N IH K AH N` · fold 1 / 846 peers · U 1.691 / 97.991 · B 1.128 / 91.017 · T -3.343 / 0.827 · rare `NG AH` | `cumavowvach` /ˈkʰu.mæˌvəʊ.vətʃ/ · root 4 · `K UW M AE V OW V AH CH` · fold 2 / 870 peers · U 1.326 / 2.069 · B 1.006 / 0.000 · T -4.794 / 0.000 | -91.017 | -0.122093 (different held-out models, folds 1 → 2) | Position 1 · `S AA` 95/45888 → `K UW` 41/45888 | Different winning attempts (before 0, after 5) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 3921817393/282 | `azzelkintan` /əˈzɜl.kən.tʰən/ · root 4 · `AH Z ER L K AH N T AH N` · fold 1 / 571 peers · U 1.664 / 74.606 · B 1.168 / 92.644 · T -3.277 / 0.350 | `eshatchmeret` /ˈɛs.hætʃˌmɛ.rət/ · root 4 · `EH S HH AE CH M EH R AH T` · fold 2 / 578 peers · U 1.355 / 1.557 · B 1.031 / 3.460 · T -3.136 / 0.692 | -89.184 | -0.137530 (different held-out models, folds 1 → 2) | Position 1 · `AH Z` 2/45888 → `EH S` 66/45888 | Different winning attempts (before 1, after 4) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 3921817393/2986 | `hopitisont` /ˈhʌ.pʰə.tʰə.ʃʌnt/ · root 4 · `HH AH P AH T AH SH AH N T` · fold 4 / 556 peers · U 1.804 / 99.460 · B 1.166 / 90.647 · T -3.017 / 1.259 | `cipemmoptose` /ˈsaɪ.pəˌmʌp.təʊz/ · root 4 · `S AY P AH M AH P T OW Z` · fold 0 / 546 peers · U 1.650 / 65.934 · B 1.031 / 2.198 · T -3.265 / 0.733 | -88.450 | -0.135132 (different held-out models, folds 4 → 0) | Position 1 · `HH AH` 132/45888 → `S AY` 162/45888 | Different winning attempts (before 1, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 2089697863/5182 | `hiliteton` /ˈhɪ.lətˌɛ.tʰən/ · root 4 · `HH IH L AH T EH T AH N` · fold 1 / 846 peers · U 1.731 / 99.291 · B 1.124 / 88.889 · T -2.311 / 31.915 | `jazirkideal` /dʒə.zɚ.kʰɪˈdɛl/ · root 4 · `JH AH Z ER K IH D EH L` · fold 2 / 870 peers · U 1.410 / 11.954 · B 1.019 / 1.149 · T -3.193 / 0.690 | -87.739 | -0.105355 (different held-out models, folds 1 → 2) | Position 1 · `HH IH` 136/45888 → `JH AH` 84/45888 | Different winning attempts (before 0, after 1) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/4200 | `nakiticlehin` /ˌneɪ.kʰɪ.təkˈlɛ.hɪn/ · root 5 · `N EY K IH T AH K L EH HH IH N` · fold 0 / 210 peers · U 1.641 / 15.714 · B 1.031 / 1.905 · T -3.417 / 0.000 · rare `EH HH` | `misbakeranan` /ˈmɪsˌbæ.kɪ.rə.nən/ · root 5 · `M IH S B AE K IH R AH N AH N` · fold 2 / 214 peers · U 1.887 / 88.318 · B 1.261 / 95.794 · T -2.792 / 0.935 | 93.890 | 0.229711 (different held-out models, folds 0 → 2) | Position 1 · `N EY` 47/45888 → `M IH` 453/45888 | Different winning attempts (before 1, after 0) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · boundary events differ · aspiration events differ |
| 3948943232/6130 | `ritenukitlem` /ˈraɪ.tʰɪnˌʊ.kʰət.ləm/ · root 5 · `R AY T IH N UH K AH T L AH M` · fold 2 / 214 peers · U 1.764 / 45.794 · B 1.055 / 5.140 · T -3.131 / 0.000 | `cafetonormenan` /ˈkʰeɪfˌtʰʌ.nɚ.mə.nən/ · root 5 · `K EY F T AH N ER M AH N AH N` · fold 1 / 200 peers · U 1.938 / 97.000 · B 1.272 / 98.000 · T -3.189 / 0.000 | 92.860 | 0.216892 (different held-out models, folds 2 → 1) | Position 1 · `R AY` 89/45888 → `K EY` 64/45888 | Different winning attempts (before 2, after 3) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · boundary events differ · aspiration events differ |
| 69212153/6482 | `farcimlifory` /ˈfærˌsɪm.lɪ.fʌ.ri:/ · root 5 · `F AE R S IH M L IH F AH R IY` · fold 2 / 214 peers · U 1.735 / 33.178 · B 1.039 / 1.402 · T -4.047 / 0.000 | `pandiltilaly` /ˈpɑn.dəl.tə.lə.li:/ · root 5 · `P AA N D AH L T AH L AH L IY` · fold 0 / 210 peers · U 2.053 / 100.000 · B 1.248 / 92.857 · T -2.413 / 12.857 | 91.455 | 0.208835 (different held-out models, folds 2 → 0) | Position 1 · `F AE` 143/45888 → `P AA` 284/45888 | Same winning attempt 2 · Stage 1 · before generateSyllables, after engineDraws · aspiration events differ |
| 2089697863/3493 | `duriluriplaims` /ˈdu.rɪˌlur.ə.pleɪmz/ · root 5 · `D UW R IH L UW R AH P L EY M Z` · fold 0 / 97 peers · U 1.672 / 6.186 · B 1.021 / 0.000 · T -2.991 / 0.000 | `dichidmelosans` /ˈdɪ.tʃəd.mə.lʌ.sənz/ · root 5 · `D IH CH AH D M AH L AH S AH N Z` · fold 3 / 110 peers · U 2.082 / 98.182 · B 1.271 / 89.091 · T -2.831 / 2.727 | 89.091 | 0.250127 (different held-out models, folds 0 → 3) | Position 1 · `D UW` 66/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 2) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 3948943232/3691 | `wilitweratele` /wəlˈɪ.tʰwə.rə.ti:l/ · root 5 · `W AH L IH T W AH R AH T IY L` · fold 0 / 210 peers · U 1.868 / 84.762 · B 1.065 / 7.619 · T -3.415 / 0.000 | `calumitantan` /ˈkʰæ.luˌmɪ.tʰən.tən/ · root 5 · `K AE L UW M IH T AH N T AH N` · fold 0 / 210 peers · U 1.981 / 99.524 · B 1.250 / 94.762 · T -2.308 / 19.524 | 87.143 | 0.185582 | Position 1 · `W AH` 25/45888 → `K AE` 411/45888 | Different winning attempts (before 0, after 2) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/6542 | `vodvockolinan` /ˈvɔd.vəˌkʰʌ.lən.ən/ · root 5 · `V AO D V AH K AH L AH N AH N` · fold 3 / 200 peers · U 1.875 / 86.500 · B 1.257 / 96.500 · T -3.162 / 0.500 | `sannisiceyitok` /ˈsæˌnɪ.sɪʃ.jɪ.tək/ · root 5 · `S AE N IH S IH SH Y IH T AH K` · fold 3 / 200 peers · U 1.830 / 73.000 · B 1.057 / 5.000 · T -3.695 / 0.000 · rare `SH Y` | -91.500 | -0.200372 | Position 1 · `V AO` 9/45888 → `S AE` 187/45888 | Different winning attempts (before 0, after 8) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · boundary events differ · aspiration events differ |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `keckimedupanilo` /ˈkʰɛ.kəˌmi:.du.pæ.nɪ.lɑ/ · root 7 · `K EH K AH M IY D UW P AE N IH L AA` · fold 4 / 43 peers · U 1.740 / 13.953 · B 1.036 / 0.000 · T -3.887 / 0.000 | -90.323 | -0.240888 (different held-out models, folds 2 → 4) | Position 1 · `R IY` 965/45888 → `K EH` 70/45888 | Different winning attempts (before 11, after 16) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 3948943232/8422 | `tupicurnconon` /ˈtʰʌ.pə.kʰɚn.kən.ən/ · root 5 · `T AH P AH K ER N K AH N AH N` · fold 3 / 200 peers · U 1.911 / 91.500 · B 1.230 / 84.500 · T -3.289 / 0.000 | `bicailancifege` /bɪ.keɪˈlæn.sɪ.fɛdʒ/ · root 5 · `B IH K EY L AE N S IH F EH JH` · fold 0 / 210 peers · U 1.549 / 4.762 · B 1.037 / 2.381 · T -3.338 / 0.000 | -82.119 | -0.193200 (different held-out models, folds 3 → 0) | Position 1 · `T AH` 104/45888 → `B IH` 286/45888 | Different winning attempts (before 0, after 4) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · aspiration events differ |
| 101601885/1150 | `divifratitivaism` /ˈdaɪˌvaɪ.fræ.tʰə.tɪ.və.ɪz.əm/ · root 6 · `D AY V AY F R AE T AH T IH V AH IH Z AH M` · fold 1 / 5 peers · U 2.321 / 80.000 · B 1.382 / 80.000 · T -3.340 / 0.000 · rare `AH IH` | `hakeckobasobloism` /ˈheɪ.kʰɪˌkʰʌ.bɑ.sə.bləʊ.əz.əm/ · root 6 · `HH EY K IH K AH B AA S AH B L OW AH Z AH M` · fold 2 / 1 peers · U 2.136 / 0.000 · B 1.140 / 0.000 · T -2.840 / 0.000 | -80.000 | -0.241629 (different held-out models, folds 1 → 2) | Position 1 · `D AY` 184/45888 → `HH EY` 54/45888 | Different winning attempts (before 3, after 5) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · hiatus events differ · aspiration events differ |
| 3921817393/3400 | `satitrittilan` /sæ.tʰə.trəˈtʰɪ.lən/ · root 5 · `S AE T AH T R AH T IH L AH N` · fold 4 / 193 peers · U 2.089 / 100.000 · B 1.219 / 81.865 · T -2.336 / 15.026 | `latahobbercsam` /læ.tə.həˈbɚk.səm/ · root 5 · `L AE T AH HH AH B ER K S AH M` · fold 2 / 214 peers · U 1.685 / 22.897 · B 1.049 / 2.804 · T -3.568 / 0.000 | -79.062 | -0.169529 (different held-out models, folds 4 → 2) | Position 1 · `S AE` 187/45888 → `L AE` 186/45888 | Different winning attempts (before 0, after 8) · Stage 1 · before generateSyllables, after engineDraws · retry count changed · boundary events differ · hiatus events differ · aspiration events differ |
