# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `e3-fu4-legacy-weighted` | `0ede7e12abd20785f3b8e70ef1debaf73ac9ffde` (clean) · source `89f662f957b49565253cdd69279a0453c4c90e037becdb7d126e387782746e21` | `8ceb623079d93778ba2e9ef189b9ee04bb240082986de1b8a73ff5ff4b9b20fb` | `legacy-weighted` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `e3-fu4-vowel-neighbor` | `0ede7e12abd20785f3b8e70ef1debaf73ac9ffde` (clean) · source `89f662f957b49565253cdd69279a0453c4c90e037becdb7d126e387782746e21` | `387b9a9bac0609c29875060b10451a0b89bfec644027d98ba5c98bc4eea4d0db` | `vowel-neighbor` (declared) | v22.23.4 · linux/x64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `987d6348c6f88d37db623ddc4b371e11ccaf290bf79f60d7bf7bb9068940c66b`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 49990 | 49981 | 49974 | 49971/50000 | 0 | 0 | 31256 |
| Before root 1 | 10710 | 10700 | 10691 | 10685 | 10684/10710 | 0 | 0 | 5357 |
| Before root 2 | 26554 | 26554 | 26554 | 26553 | 26551/26554 | 0 | 0 | 17494 |
| Before root 3 | 8769 | 8769 | 8769 | 8769 | 8769/8769 | 0 | 0 | 5568 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 2029 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 808 |
| Seed 69212153 | 10000 | 9999 | 9997 | 9997 | 9997/10000 | 0 | 0 | 6273 |
| Seed 101601885 | 10000 | 10000 | 10000 | 9997 | 9997/10000 | 0 | 0 | 6254 |
| Seed 3921817393 | 10000 | 9998 | 9994 | 9994 | 9993/10000 | 0 | 0 | 6269 |
| Seed 3948943232 | 10000 | 9996 | 9994 | 9991 | 9989/10000 | 0 | 0 | 6262 |
| Seed 2089697863 | 10000 | 9997 | 9996 | 9995 | 9995/10000 | 0 | 0 | 6198 |

Showing 20 of 49990 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ | `feecsast` /ˈfi:k.səst/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · aspiration events differ |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ | `avooths` /ˈeɪ.vuθs/ | spelling, IPA, projected phones | Same winning attempt 1 · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `eɪ` · aspiration events differ |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ | `kimete` /ˈkʰaɪ.mi:t/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `k` · retry count changed · aspiration events differ |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ | `piboring` /ˈpʰɪ.bɚ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 6, after 5) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `p` · retry count changed · hiatus events differ · aspiration events differ |
| 69212153/4 | `sigedas` /ˈsaɪdʒˌdɑz/ | `heshive` /ˈhɛsˌʃaɪv/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `h` |
| 69212153/5 | `bivogral` /ˈbɪ.və.grəl/ | `whituquepe` /ˈwɪ.tʰʊ.kʰwi:p/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `w` · aspiration events differ |
| 69212153/6 | `tocur` /ˈtʰɑ.kɚ/ | `shore` /ˈʃɑ.rə/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 9) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `ʃ` · retry count changed · aspiration events differ |
| 69212153/7 | `ergast` /ˈɛr.gəst/ | `ithramp` /ˈɪ.θrəmp/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed |
| 69212153/8 | `hoce` /hʌs/ | `doll` /dʌl/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 2) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 69212153/9 | `fosh` /fɔʃ/ | `pall` /pʰæl/ | spelling, IPA, projected phones | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `f`, after `p` · aspiration events differ |
| 69212153/10 | `spaw` /spɔ/ | `pyoo` /pʰju/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · aspiration events differ |
| 69212153/11 | `rissed` /rɪst/ | `pinged` /pʰɪŋd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `p` · retry count changed · aspiration events differ |
| 69212153/12 | `breckres` /ˈbrɛk.ɚz/ | `tromies` /ˈtʰrɔˌmi:z/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 5) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `t` · retry count changed · aspiration events differ |
| 69212153/13 | `unwichclerning` /ˌʌnˈwaɪʃ.klɚn.ɪŋ/ | `unnestruming` /ˌʌnˈni:.strum.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `n` · retry count changed · aspiration events differ |
| 69212153/14 | `bines` /baɪnz/ | `geems` /gi:mz/ | spelling, IPA, projected phones | Same winning attempt 2 · `engineDraws` (after), syllable 1, onset 1 before `b`, after `g` |
| 69212153/15 | `loglote` /ˈləʊ.gləʊt/ | `torjote` /ˈtʰɔr.dʒəʊt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `t` · retry count changed · aspiration events differ |
| 69212153/16 | `sutagzent` /ˈsʌ.təg.zənt/ | `ficanguict` /ˈfɪkˌsæŋ.ɪkt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `f` · retry count changed · aspiration events differ |
| 69212153/17 | `scraubzerls` /ˈskrɔb.zɚlz/ | `scrictams` /ˈskrɪk.tʰəmz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `ɪ` · retry count changed · aspiration events differ |
| 69212153/18 | `samzint` /ˈsæm.zɪnt/ | `hactint` /ˈhæk.tɪnt/ | spelling, IPA, projected phones | Same winning attempt 1 · `engineDraws` (after), syllable 1, onset 1 before `s`, after `h` · aspiration events differ |
| 69212153/19 | `inrankths` /ˌɪnˈrɑŋkθs/ | `immilvses` /ˌɪmˈmɪlvz.ɪz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `m` · retry count changed · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280578 adjacent tokens and after had 281079. Repeats count at every position within a word.

1084 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `AH N` | 4028 | 5810 | +1782 | 143.561 | 206.703 |
| `S T` | 2740 | 4431 | +1691 | 97.656 | 157.643 |
| `EY T` | 531 | 1821 | +1290 | 18.925 | 64.786 |
| `AO R` | 285 | 1485 | +1200 | 10.158 | 52.832 |
| `IH S` | 1676 | 2635 | +959 | 59.734 | 93.746 |
| `AH K` | 2599 | 1217 | -1382 | 92.630 | 43.297 |
| `AH R` | 1297 | 303 | -994 | 46.226 | 10.780 |
| `B R` | 1293 | 603 | -690 | 46.083 | 21.453 |
| `N T` | 2663 | 1983 | -680 | 94.911 | 70.550 |
| `AH T` | 2794 | 2116 | -678 | 99.580 | 75.281 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 3 | 45.501 | 27.933 | 12193/49997 | 50000 | 0 | 3 | 46.324 | 34.710 | 10435/49997 | 0.823 | 6.777 | -3.516 |
| 1 | 10710 | 0 | 0 | 57.488 | 54.397 | 750/10710 | 10710 | 0 | 0 | 57.741 | 54.378 | 566/10710 | 0.253 | -0.019 | -1.718 |
| 2 | 26554 | 0 | 0 | 43.806 | 26.499 | 6180/26554 | 26554 | 0 | 0 | 46.704 | 33.839 | 5189/26554 | 2.898 | 7.341 | -3.732 |
| 3 | 8769 | 0 | 0 | 39.607 | 17.003 | 3173/8769 | 8769 | 0 | 0 | 37.929 | 22.727 | 2694/8769 | -1.679 | 5.724 | -5.462 |
| 4 | 2969 | 0 | 0 | 33.100 | 9.933 | 1490/2969 | 2969 | 0 | 0 | 25.401 | 11.111 | 1435/2969 | -7.699 | 1.178 | -1.852 |
| 5+ | 998 | 0 | 3 | 30.403 | 6.417 | 600/995 | 998 | 0 | 3 | 19.453 | 7.329 | 551/995 | -10.950 | 0.911 | -4.925 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 5.760 | 29684/49997 (59.37%) | 3491/50000 (6.98%) | 2603/50000 (5.21%) | 1719/50000 (3.44%) | 0.79% to 1.04% (mean 0.89%) per seed | 0.95% to 1.05% (mean 0.99%) per seed |
| Pooled | after | 7.622 | 27208/49997 (54.42%) | 2265/50000 (4.53%) | 2827/50000 (5.65%) | 1617/50000 (3.23%) | 0.80% to 0.93% (mean 0.85%) per seed | 1.04% to 1.40% (mean 1.20%) per seed |
| Seed 69212153 | before | 5.675 | 5957/9999 (59.58%) | 654/10000 (6.54%) | 507/10000 (5.07%) | 317/10000 (3.17%) | 79/10000 (0.79%) | 96/10000 (0.96%) |
| Seed 69212153 | after | 7.971 | 5380/9999 (53.81%) | 449/10000 (4.49%) | 565/10000 (5.65%) | 312/10000 (3.12%) | 88/10000 (0.88%) | 123/10000 (1.23%) |
| Seed 101601885 | before | 5.714 | 5939/10000 (59.39%) | 727/10000 (7.27%) | 544/10000 (5.44%) | 371/10000 (3.71%) | 92/10000 (0.92%) | 102/10000 (1.02%) |
| Seed 101601885 | after | 7.614 | 5469/10000 (54.69%) | 458/10000 (4.58%) | 551/10000 (5.51%) | 313/10000 (3.13%) | 80/10000 (0.80%) | 104/10000 (1.04%) |
| Seed 3921817393 | before | 5.714 | 5910/10000 (59.10%) | 697/10000 (6.97%) | 534/10000 (5.34%) | 341/10000 (3.41%) | 79/10000 (0.79%) | 95/10000 (0.95%) |
| Seed 3921817393 | after | 7.516 | 5455/10000 (54.55%) | 430/10000 (4.30%) | 577/10000 (5.77%) | 335/10000 (3.35%) | 93/10000 (0.93%) | 120/10000 (1.20%) |
| Seed 3948943232 | before | 5.846 | 5920/9999 (59.21%) | 709/10000 (7.09%) | 540/10000 (5.40%) | 365/10000 (3.65%) | 104/10000 (1.04%) | 105/10000 (1.05%) |
| Seed 3948943232 | after | 7.692 | 5411/9999 (54.12%) | 454/10000 (4.54%) | 586/10000 (5.86%) | 335/10000 (3.35%) | 81/10000 (0.81%) | 140/10000 (1.40%) |
| Seed 2089697863 | before | 5.812 | 5958/9999 (59.59%) | 704/10000 (7.04%) | 478/10000 (4.78%) | 325/10000 (3.25%) | 93/10000 (0.93%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 7.329 | 5493/9999 (54.94%) | 474/10000 (4.74%) | 548/10000 (5.48%) | 322/10000 (3.22%) | 83/10000 (0.83%) | 112/10000 (1.12%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 5.675 to 5.846 (mean 5.752) | 7.329 to 7.971 (mean 7.625) | 1.517 to 2.296 (mean 1.872) | 1.863 |
| T < 10 | 59.10% to 59.59% (mean 59.37%) | 53.81% to 54.94% (mean 54.42%) | -5.77 to -4.55 (mean -4.95) | -4.95 |
| Rare pair | 6.54% to 7.27% (mean 6.98%) | 4.30% to 4.74% (mean 4.53%) | -2.69 to -2.05 (mean -2.45) | -2.45 |
| Dictionary pronunciation | 4.78% to 5.44% (mean 5.21%) | 5.48% to 5.86% (mean 5.65%) | +0.07 to +0.70 (mean +0.45) | +0.45 |
| Dictionary spelling | 3.17% to 3.71% (mean 3.44%) | 3.12% to 3.35% (mean 3.23%) | -0.58 to -0.03 (mean -0.20) | -0.20 |
| Duplicate spelling | 0.79% to 1.04% (mean 0.89%) | 0.80% to 0.93% (mean 0.85%) | -0.23 to +0.14 (mean -0.04) | — |
| Duplicate IPA | 0.95% to 1.05% (mean 0.99%) | 1.04% to 1.40% (mean 1.20%) | +0.02 to +0.35 (mean +0.21) | — |

251 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `UH N` | 4 | 248 | 97 |
| before | `IY NG` | 1 | 179 | 7 |
| before | `L L` | 3 | 114 | 86 |
| before | `OW NG` | 0 | 111 | 1 |
| before | `F K` | 4 | 100 | 13 |
| before | `Y EY` | 4 | 98 | 98 |
| before | `V UW` | 2 | 86 | 88 |
| before | `AW K` | 0 | 77 | 10 |
| before | `Y AY` | 1 | 75 | 72 |
| before | `AY NG` | 0 | 73 | 0 |
| after | `AH IH` | 1 | 72 | 161 |
| after | `NG AH` | 4 | 71 | 101 |
| after | `Y EY` | 4 | 98 | 98 |
| after | `UH N` | 4 | 248 | 97 |
| after | `V UW` | 2 | 86 | 88 |
| after | `L L` | 3 | 114 | 86 |
| after | `Y AY` | 1 | 75 | 72 |
| after | `EY HH` | 4 | 19 | 55 |
| after | `EH HH` | 0 | 37 | 53 |
| after | `AY HH` | 0 | 11 | 52 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 0.000 | 9998 | 2.520 | 9998 |
| 101601885 | 0.070 | 10000 | 2.584 | 10000 |
| 3921817393 | 0.000 | 10000 | 2.461 | 10000 |
| 3948943232 | -0.120 | 9998 | 2.120 | 9998 |
| 2089697863 | -0.175 | 9999 | 2.248 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | -0.865 to 1.915 (5 seeds) | 5.663 to 7.187 (5 seeds) | -4.070 to -3.210 (5 seeds) |
| 1 | -1.273 to 1.939 (5 seeds) | -2.730 to 1.074 (5 seeds) | -2.378 to -1.097 (5 seeds) |
| 2 | 1.244 to 4.144 (5 seeds) | 6.486 to 8.106 (5 seeds) | -4.153 to -3.260 (5 seeds) |
| 3 | -3.175 to 1.375 (5 seeds) | 5.136 to 6.702 (5 seeds) | -6.310 to -3.770 (5 seeds) |
| 4 | -9.822 to -4.406 (5 seeds) | -0.993 to 3.502 (5 seeds) | -5.724 to 2.076 (5 seeds) |
| 5+ | -13.068 to -9.524 (5 seeds) | -1.750 to 2.860 (5 seeds) | -11.377 to 2.392 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.782 | 28.150 | 2419/9999 | 10000 | 0 | 1 | 46.633 | 34.986 | 2086/9999 | 0.852 | 6.836 | -3.330 |
| 1 | 2120 | 0 | 0 | 57.546 | 55.084 | 136/2120 | 2120 | 0 | 0 | 59.485 | 55.243 | 110/2120 | 1.939 | 0.159 | -1.226 |
| 2 | 5337 | 0 | 0 | 43.587 | 27.189 | 1233/5337 | 5337 | 0 | 0 | 47.236 | 34.485 | 1059/5337 | 3.649 | 7.297 | -3.260 |
| 3 | 1729 | 0 | 0 | 40.836 | 17.483 | 624/1729 | 1729 | 0 | 0 | 37.661 | 22.618 | 524/1729 | -3.175 | 5.136 | -5.784 |
| 4 | 616 | 0 | 0 | 33.844 | 10.373 | 302/616 | 616 | 0 | 0 | 25.322 | 13.051 | 279/616 | -8.523 | 2.678 | -3.734 |
| 5+ | 198 | 0 | 1 | 31.016 | 4.778 | 124/197 | 198 | 0 | 1 | 19.453 | 6.452 | 114/197 | -11.563 | 1.674 | -5.076 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 44.487 | 27.331 | 2458/10000 | 10000 | 0 | 0 | 46.402 | 34.518 | 2137/10000 | 1.915 | 7.187 | -3.210 |
| 1 | 2195 | 0 | 0 | 56.522 | 53.191 | 163/2195 | 2195 | 0 | 0 | 57.236 | 54.266 | 129/2195 | 0.714 | 1.074 | -1.549 |
| 2 | 5298 | 0 | 0 | 43.217 | 26.176 | 1263/5298 | 5298 | 0 | 0 | 46.831 | 33.530 | 1043/5298 | 3.615 | 7.354 | -4.153 |
| 3 | 1724 | 0 | 0 | 36.905 | 16.751 | 635/1724 | 1724 | 0 | 0 | 38.280 | 21.945 | 570/1724 | 1.375 | 5.194 | -3.770 |
| 4 | 578 | 0 | 0 | 30.325 | 10.619 | 280/578 | 578 | 0 | 0 | 25.919 | 9.626 | 292/578 | -4.406 | -0.993 | 2.076 |
| 5+ | 205 | 0 | 0 | 30.909 | 7.180 | 117/205 | 205 | 0 | 0 | 20.758 | 9.720 | 103/205 | -10.151 | 2.540 | -6.829 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 45.132 | 27.720 | 2472/10000 | 10000 | 0 | 0 | 46.709 | 34.588 | 2111/10000 | 1.577 | 6.868 | -3.610 |
| 1 | 2145 | 0 | 0 | 57.450 | 54.130 | 161/2145 | 2145 | 0 | 0 | 58.360 | 55.070 | 110/2145 | 0.910 | 0.939 | -2.378 |
| 2 | 5241 | 0 | 0 | 42.648 | 26.377 | 1211/5241 | 5241 | 0 | 0 | 46.792 | 34.483 | 1005/5241 | 4.144 | 8.106 | -3.931 |
| 3 | 1792 | 0 | 0 | 40.408 | 16.283 | 656/1792 | 1792 | 0 | 0 | 37.361 | 22.027 | 559/1792 | -3.047 | 5.744 | -5.413 |
| 4 | 613 | 0 | 0 | 34.880 | 8.886 | 324/613 | 613 | 0 | 0 | 25.057 | 9.677 | 312/613 | -9.822 | 0.791 | -1.958 |
| 5+ | 209 | 0 | 0 | 31.250 | 8.000 | 120/209 | 209 | 0 | 0 | 18.182 | 6.250 | 125/209 | -13.068 | -1.750 | 2.392 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 47.174 | 28.748 | 2368/9999 | 10000 | 0 | 1 | 46.309 | 34.411 | 2032/9999 | -0.865 | 5.663 | -3.360 |
| 1 | 2096 | 0 | 0 | 58.566 | 56.302 | 133/2096 | 2096 | 0 | 0 | 57.293 | 53.571 | 110/2096 | -1.273 | -2.730 | -1.097 |
| 2 | 5359 | 0 | 0 | 45.315 | 26.739 | 1212/5359 | 5359 | 0 | 0 | 46.558 | 33.225 | 1019/5359 | 1.244 | 6.486 | -3.601 |
| 3 | 1759 | 0 | 0 | 40.311 | 17.495 | 623/1759 | 1759 | 0 | 0 | 37.955 | 23.167 | 512/1759 | -2.357 | 5.672 | -6.310 |
| 4 | 568 | 0 | 0 | 34.326 | 11.880 | 270/568 | 568 | 0 | 0 | 25.653 | 11.243 | 272/568 | -8.673 | -0.637 | 0.352 |
| 5+ | 218 | 0 | 1 | 29.524 | 6.705 | 130/217 | 218 | 0 | 1 | 20.000 | 7.772 | 119/217 | -9.524 | 1.067 | -5.069 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 45.344 | 27.869 | 2476/9999 | 10000 | 0 | 1 | 45.714 | 35.029 | 2069/9999 | 0.370 | 7.160 | -4.070 |
| 1 | 2154 | 0 | 0 | 57.020 | 54.204 | 157/2154 | 2154 | 0 | 0 | 56.763 | 54.126 | 107/2154 | -0.257 | -0.078 | -2.321 |
| 2 | 5319 | 0 | 0 | 44.360 | 26.221 | 1261/5319 | 5319 | 0 | 0 | 45.844 | 33.577 | 1063/5319 | 1.484 | 7.356 | -3.723 |
| 3 | 1765 | 0 | 0 | 39.539 | 17.003 | 635/1765 | 1765 | 0 | 0 | 38.511 | 23.706 | 529/1765 | -1.027 | 6.702 | -6.006 |
| 4 | 594 | 0 | 0 | 31.836 | 8.261 | 314/594 | 594 | 0 | 0 | 24.654 | 11.763 | 280/594 | -7.182 | 3.502 | -5.724 |
| 5+ | 168 | 0 | 1 | 28.571 | 5.140 | 109/167 | 168 | 0 | 1 | 18.541 | 8.000 | 90/167 | -10.030 | 2.860 | -11.377 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `sontoarm` /ˈsɔn.tʰəʊrm/ · root 2 · `S AO N T OW R M` · fold 3 / 1430 peers · U 1.387 / 53.706 · B 1.020 / 14.545 · T -3.810 / 0.559 | `feecsast` /ˈfi:k.səst/ · root 2 · `F IY K S AH S T` · fold 1 / 1429 peers · U 1.488 / 90.693 · B 1.059 / 76.837 · T -2.817 / 10.287 | 62.291 |
| 69212153/1 | `icoaths` /ˈɪ.kəʊθs/ · root 2 · `IH K OW TH S` · fold 2 / 1396 peers · U 1.166 / 6.805 · B 1.007 / 7.020 · T -3.599 / 1.719 | `avooths` /ˈeɪ.vuθs/ · root 2 · `EY V UW TH S` · fold 3 / 1392 peers · U 1.089 / 0.144 · B 1.001 / 0.000 · T -3.629 / 1.724 · rare `V UW` | -7.020 |
| 69212153/2 | `vachowl` /ˈvætʃˌəʊl/ · root 2 · `V AE CH OW L` · fold 1 / 1389 peers · U 1.168 / 6.911 · B 1.005 / 4.104 · T -4.276 / 0.360 | `kimete` /ˈkʰaɪ.mi:t/ · root 2 · `K AY M IY T` · fold 2 / 1396 peers · U 1.283 / 67.908 · B 1.005 / 3.009 · T -3.448 / 2.292 | -1.095 |
| 69212153/3 | `huleying` /ˌhʌˈleɪ.ɪŋ/ · root 2 · `HH AH L EY IH NG` · fold 0 / 1543 peers · U 1.301 / 41.478 · B 1.046 / 75.049 · T -2.187 / 63.772 | `piboring` /ˈpʰɪ.bɚ.ɪŋ/ · root 2 · `P IH B ER IH NG` · fold 1 / 1541 peers · U 1.374 / 78.585 · B 1.045 / 72.096 · T -2.787 / 14.731 | -2.953 |
| 101601885/0 | `insmilled` /ˌɪnˈsmɪld/ · root 1 · `IH N S M IH L D` · fold 3 / 1430 peers · U 1.419 / 69.441 · B 1.051 / 63.077 · T -2.250 / 51.189 | `insquicked` /ˌɪnˈskwɪkt/ · root 1 · `IH N S K W IH K T` · fold 2 / 1236 peers · U 1.479 / 64.159 · B 1.069 / 66.343 · T -2.321 / 36.893 | 3.266 |
| 101601885/1 | `cebues` /ˈsɜ.buz/ · root 2 · `S ER B UW Z` · fold 0 / 1430 peers · U 1.216 / 26.713 · B 1.007 / 8.392 · T -3.437 / 3.776 | `gashors` /ˈgeɪ.ʃɚz/ · root 2 · `G EY SH ER Z` · fold 2 / 1396 peers · U 1.171 / 7.880 · B 1.013 / 25.716 · T -2.740 / 17.980 | 17.325 |
| 101601885/2 | `ekerzigimarn` /ˈɛ.kɚ.zə.gəm.ɚn/ · root 5 · `EH K ER Z AH G AH M ER N` · fold 2 / 578 peers · U 1.478 / 12.284 · B 1.019 / 0.692 · T -4.064 / 0.000 | `ocorburvepaf` /ˈɔ.kɚ.bɚ.və.pəf/ · root 5 · `AO K ER B ER V AH P AH F` · fold 3 / 607 peers · U 1.387 / 1.318 · B 1.012 / 0.000 · T -4.198 / 0.000 | -0.692 |
| 101601885/3 | `mintroulched` /ˈmɪn.tʰrəʊltʃt/ · root 2 · `M IH N T R OW L CH T` · fold 3 / 889 peers · U 1.552 / 58.830 · B 1.046 / 19.010 · T -2.682 / 6.187 | `chastricted` /ˈkʰeɪˌstrɪkt.ɪd/ · root 2 · `K EY S T R IH K T IH D` · fold 0 / 546 peers · U 1.689 / 80.769 · B 1.129 / 70.330 · T -2.079 / 51.282 | 51.320 |
| 3921817393/0 | `dear` /dɛr/ · root 1 · `D EH R` · fold 0 / 447 peers · U 1.207 / 92.506 · B 1.018 / 92.506 · T -2.603 / 64.541 · dictionary pronunciation · dictionary spelling | `chene` /tʃi:n/ · root 1 · `CH IY N` · fold 0 / 447 peers · U 1.147 / 54.139 · B 1.004 / 34.228 · T -2.808 / 44.743 | -58.277 |
| 3921817393/1 | `precepernest` /ˌpʰri:ˈsɜ.pɚn.ɪst/ · root 2 · `P R IY S ER P ER N IH S T` · fold 2 / 347 peers · U 1.697 / 51.873 · B 1.066 / 9.510 · T -2.600 / 2.882 | `prebesortest` /ˌpʰri:ˈbɛ.sɚt.ɪst/ · root 2 · `P R IY B EH S ER T IH S T` · fold 3 / 329 peers · U 1.707 / 56.839 · B 1.100 / 33.739 · T -2.569 / 6.383 | 24.229 |
| 3921817393/2 | `brack` /bræk/ · root 1 · `B R AE K` · fold 4 / 920 peers · U 1.224 / 69.022 · B 1.025 / 91.739 · T -2.299 / 69.674 | `fyered` /fjɚt/ · root 1 · `F Y ER T` · fold 0 / 930 peers · U 1.157 / 23.978 · B 1.003 / 5.484 · T -4.504 / 0.323 | -86.255 |
| 3921817393/3 | `voardaft` /ˈvəʊrˌdæft/ · root 2 · `V OW R D AE F T` · fold 3 / 1430 peers · U 1.290 / 14.476 · B 1.007 / 0.490 · T -4.017 / 0.280 | `zeasramp` /zi:sˈræmp/ · root 2 · `Z IY S R AE M P` · fold 2 / 1367 peers · U 1.234 / 3.146 · B 1.008 / 1.317 · T -4.256 / 0.146 | 0.827 |
| 3948943232/0 | `ceddetive` /ˌsɛdˈɛt.ɪv/ · root 2 · `S EH D EH T IH V` · fold 3 / 1430 peers · U 1.402 / 60.909 · B 1.036 / 42.448 · T -3.158 / 3.566 | `bingonive` /ˌbɪŋˈəʊn.ɪv/ · root 2 · `B IH NG OW N IH V` · fold 3 / 1430 peers · U 1.346 / 35.524 · B 1.024 / 21.189 · T -3.936 / 0.420 · rare `NG OW` | -21.259 |
| 3948943232/1 | `shrack` /ʃræk/ · root 1 · `SH R AE K` · fold 2 / 976 peers · U 1.173 / 34.324 · B 1.016 / 74.898 · T -2.861 / 19.877 | `crot` /kʰrɑt/ · root 1 · `K R AA T` · fold 3 / 1005 peers · U 1.281 / 94.328 · B 1.017 / 71.741 · T -2.522 / 48.955 | -3.156 |
| 3948943232/2 | `brepirin` /ˈbri:.pʰə.rən/ · root 3 · `B R IY P AH R AH N` · fold 4 / 1188 peers · U 1.551 / 88.973 · B 1.085 / 84.428 · T -2.574 / 15.825 | `snutormat` /ˈsnu.tʰɚ.mət/ · root 3 · `S N UW T ER M AH T` · fold 4 / 1188 peers · U 1.581 / 94.865 · B 1.044 / 33.670 · T -2.370 / 31.481 | -50.758 |
| 3948943232/3 | `nalelasaisowl` /næ.li:.ləˈʒeɪ.saʊl/ · root 5 · `N AE L IY L AH ZH EY S AW L` · fold 0 / 353 peers · U 1.563 / 14.164 · B 1.024 / 0.000 · T -4.655 / 0.000 · rare `AH ZH`, `ZH EY` | `panodallimig` /pʰæ.nə.dæˈlɪ.mɪg/ · root 5 · `P AE N AH D AE L IH M IH G` · fold 0 / 353 peers · U 1.639 / 30.312 · B 1.043 / 1.983 · T -3.094 / 0.283 | 1.983 |
| 2089697863/0 | `mened` /mi:nd/ · root 1 · `M IY N D` · fold 1 / 998 peers · U 1.235 / 78.657 · B 1.020 / 79.359 · T -2.598 / 42.385 | `linned` /lɪnd/ · root 1 · `L IH N D` · fold 4 / 920 peers · U 1.272 / 93.696 · B 1.029 / 95.652 · T -2.426 / 56.304 | 16.293 |
| 2089697863/1 | `soclidbeanting` /sɑˈkʰlɪd.bi:nt.ɪŋ/ · root 3 · `S AA K L IH D B IY N T IH NG` · fold 3 / 200 peers · U 1.764 / 51.000 · B 1.139 / 44.000 · T -3.508 / 0.000 | `lostrudanting` /ˈlɔ.strʊ.dənt.ɪŋ/ · root 3 · `L AO S T R UH D AH N T IH NG` · fold 4 / 193 peers · U 1.764 / 50.259 · B 1.225 / 84.974 · T -2.869 / 1.036 | 40.974 |
| 2089697863/2 | `tensborsing` /ˈtʰɛns.bɚs.ɪŋ/ · root 2 · `T EH N S B ER S IH NG` · fold 4 / 906 peers · U 1.506 / 41.060 · B 1.087 / 66.115 · T -2.744 / 5.408 | `partrocking` /ˈpʰærˌtʰrɔk.ɪŋ/ · root 2 · `P AE R T R AO K IH NG` · fold 3 / 889 peers · U 1.511 / 41.957 · B 1.072 / 43.757 · T -3.166 / 1.125 | -22.358 |
| 2089697863/3 | `humesher` /ˈhuˌmɛʃ.ɚ/ · root 2 · `HH UW M EH SH ER` · fold 2 / 1504 peers · U 1.182 / 2.726 · B 1.005 / 1.130 · T -3.080 / 5.785 | `rashouter` /ˈreɪˌʃaʊt.ɚ/ · root 2 · `R EY SH AW T ER` · fold 4 / 1540 peers · U 1.213 / 8.506 · B 1.012 / 9.870 · T -3.422 / 2.013 | 8.740 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/4867 | `alve` /ɑlv/ · root 1 · `AA L V` · fold 2 / 414 peers · U 1.079 / 12.560 · B 1.000 / 1.208 · T -3.286 / 16.908 | `ince` /ɪns/ · root 1 · `IH N S` · fold 0 / 447 peers · U 1.210 / 93.960 · B 1.039 / 99.776 · T -1.798 / 99.553 | 98.569 | 0.038796 (different held-out models, folds 2 → 0) | Position 1 · `AA L` 10/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ə` |
| 3921817393/3410 | `booged` /bʊdʒd/ · root 1 · `B UH JH D` · fold 1 / 998 peers · U 1.125 / 9.820 · B 1.003 / 3.206 · T -3.402 / 5.210 · rare `UH JH` | `kissed` /kʰɪst/ · root 1 · `K IH S T` · fold 0 / 930 peers · U 1.365 / 99.839 · B 1.051 / 99.624 · T -2.445 / 57.366 · dictionary pronunciation · dictionary spelling | 96.417 | 0.048507 (different held-out models, folds 1 → 0) | Position 1 · `B UH` 107/45888 → `K IH` 92/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `k` · retry count changed · aspiration events differ |
| 101601885/8629 | `shorve` /ʃʌrv/ · root 1 · `SH AH R V` · fold 1 / 998 peers · U 1.178 / 38.377 · B 1.002 / 1.303 · T -5.024 / 0.000 | `faust` /fɔst/ · root 1 · `F AO S T` · fold 0 / 930 peers · U 1.247 / 83.763 · B 1.032 / 95.806 · T -2.682 / 33.118 | 94.504 | 0.029954 (different held-out models, folds 1 → 0) | Position 1 · `SH AH` 51/45888 → `F AO` 256/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `ʃ`, after `f` |
| 3948943232/9726 | `saved` /sɑvd/ · root 1 · `S AA V D` · fold 2 / 976 peers · U 1.239 / 81.148 · B 1.003 / 5.840 · T -3.169 / 9.631 · dictionary spelling | `tissed` /tʰɪst/ · root 1 · `T IH S T` · fold 0 / 930 peers · U 1.318 / 98.602 · B 1.052 / 99.677 · T -2.397 / 62.473 | 93.837 | 0.048830 (different held-out models, folds 2 → 0) | Position 1 · `S AA` 95/45888 → `T IH` 109/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `t` · retry count changed · aspiration events differ |
| 3921817393/9693 | `foon` /fʊn/ · root 1 · `F UH N` · fold 3 / 431 peers · U 1.145 / 56.148 · B 1.001 / 4.176 · T -4.351 / 1.624 · rare `UH N` | `rill` /rɪl/ · root 1 · `R IH L` · fold 2 / 414 peers · U 1.238 / 97.464 · B 1.023 / 97.464 · T -2.559 / 72.343 · dictionary pronunciation · dictionary spelling | 93.287 | 0.022386 (different held-out models, folds 3 → 2) | Position 1 · `F UH` 46/45888 → `R IH` 635/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `r` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/1458 | `dists` /dɪsts/ · root 1 · `D IH S T S` · fold 1 / 1389 peers · U 1.395 / 98.344 · B 1.085 / 100.000 · T -1.388 / 100.000 | `shimfs` /ʃaɪmfs/ · root 1 · `SH AY M F S` · fold 0 / 1430 peers · U 1.168 / 7.832 · B 1.003 / 0.699 · T -3.982 / 0.350 | -99.301 | -0.081789 (different held-out models, folds 1 → 0) | Position 1 · `D IH` 1369/45888 → `SH AY` 17/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `ʃ` |
| 3948943232/6851 | `sossed` /sʌst/ · root 1 · `S AH S T` · fold 2 / 976 peers · U 1.357 / 100.000 · B 1.044 / 99.590 · T -2.021 / 93.648 | `choched` /tʃʌtʃt/ · root 1 · `CH AH CH T` · fold 3 / 1005 peers · U 1.182 / 38.408 · B 1.002 / 0.796 · T -3.711 / 2.488 | -98.794 | -0.042098 (different held-out models, folds 2 → 3) | Position 1 · `S AH` 528/45888 → `CH AH` 21/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `tʃ` · retry count changed |
| 3948943232/6797 | `pra` /pʰrɑ/ · root 1 · `P R AA` · fold 1 / 401 peers · U 1.181 / 83.791 · B 1.027 / 98.254 · T -2.787 / 49.127 | `gwer` /gwɚ/ · root 1 · `G W ER` · fold 0 / 447 peers · U 1.057 / 4.922 · B 1.000 / 2.013 · T -5.219 / 0.447 | -96.241 | -0.026565 (different held-out models, folds 1 → 0) | Position 1 · `P R` 1002/45888 → `G W` 6/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `g` · retry count changed · aspiration events differ |
| 69212153/2531 | `ick` /ɪk/ · root 1 · `IH K` · fold 2 / 55 peers · U 1.089 / 76.364 · B 1.006 / 96.364 · T -2.133 / 100.000 | `une` /un/ · root 1 · `UW N` · fold 3 / 65 peers · U 1.068 / 61.538 · B 1.000 / 0.769 · T -4.999 / 1.538 | -95.594 | -0.005601 (different held-out models, folds 2 → 3) | Position 1 · `IH K` 244/45888 → `UW N` 0/45888 | Same winning attempt 3 · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` |
| 3921817393/8270 | `bossed` /bʌst/ · root 1 · `B AH S T` · fold 0 / 930 peers · U 1.306 / 97.581 · B 1.036 / 97.903 · T -2.256 / 76.183 · dictionary pronunciation · dictionary spelling | `darsed` /dɚzd/ · root 1 · `D ER Z D` · fold 4 / 920 peers · U 1.165 / 26.413 · B 1.002 / 2.391 · T -3.654 / 2.826 | -95.512 | -0.034042 (different held-out models, folds 0 → 4) | Position 1 · `B AH` 240/45888 → `D ER` 47/45888 | Different winning attempts (before 1, after 2) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `d` · retry count changed |

### Before root 2

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/9042 | `vothqueel` /ˈvʌθ.kwi:l/ · root 2 · `V AH TH K W IY L` · fold 2 / 1367 peers · U 1.242 / 4.170 · B 1.003 / 0.000 · T -3.757 / 0.146 · rare `TH K` | `sostran` /ˈsʌ.strən/ · root 2 · `S AH S T R AH N` · fold 2 / 1367 peers · U 1.583 / 99.634 · B 1.104 / 99.927 · T -1.912 / 90.783 | 99.927 | 0.101123 | Position 1 · `V AH` 28/45888 → `S AH` 528/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `s` · retry count changed · aspiration events differ |
| 69212153/1600 | `wathed` /ˈweɪˌθɛd/ · root 2 · `W EY TH EH D` · fold 2 / 1396 peers · U 1.122 / 1.146 · B 1.003 / 0.645 · T -4.463 / 0.287 | `disal` /ˈdɪ.səl/ · root 2 · `D IH S AH L` · fold 3 / 1392 peers · U 1.441 / 99.713 · B 1.095 / 100.000 · T -1.658 / 99.569 | 99.355 | 0.092108 (different held-out models, folds 2 → 3) | Position 1 · `W EY` 102/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `d` · retry count changed |
| 3921817393/8989 | `relmpeas` /ˈrɜlmˌpi:s/ · root 2 · `R ER L M P IY S` · fold 3 / 1430 peers · U 1.315 / 22.937 · B 1.007 / 0.699 · T -5.125 / 0.000 | `hantran` /ˈhæn.trən/ · root 2 · `HH AE N T R AH N` · fold 0 / 1435 peers · U 1.498 / 92.265 · B 1.093 / 98.955 · T -1.918 / 88.571 | 98.255 | 0.086072 (different held-out models, folds 3 → 0) | Position 1 · `R ER` 0/45888 → `HH AE` 222/45888 | Different winning attempts (before 8, after 0) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `h` · retry count changed · aspiration events differ |
| 69212153/9592 | `hearvip` /ˈhi:r.vɪp/ · root 2 · `HH IY R V IH P` · fold 0 / 1543 peers · U 1.252 / 18.146 · B 1.005 / 1.102 · T -3.436 / 2.722 | `mental` /ˈmɛn.təl/ · root 2 · `M EH N T AH L` · fold 2 / 1504 peers · U 1.473 / 98.371 · B 1.078 / 99.235 · T -1.760 / 97.507 · dictionary pronunciation · dictionary spelling | 98.134 | 0.072906 (different held-out models, folds 0 → 2) | Position 1 · `HH IY` 51/45888 → `M EH` 247/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `h`, after `m` · aspiration events differ |
| 2089697863/9372 | `ingole` /ˈɪŋˌəʊl/ · root 2 · `IH NG OW L` · fold 3 / 1005 peers · U 1.113 / 5.572 · B 1.002 / 0.995 · T -4.802 / 0.498 · rare `NG OW` | `inong` /ˈɪˌnʌŋ/ · root 2 · `IH N AH NG` · fold 4 / 920 peers · U 1.176 / 33.478 · B 1.037 / 98.804 · T -3.692 / 2.826 | 97.809 | 0.035098 (different held-out models, folds 3 → 4) | Position 1 · `IH NG` 28/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, coda 1 before `ŋ`, after absent · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/2360 | `inna` /ˈɪn.ə/ · root 2 · `IH N AH` · fold 0 / 447 peers · U 1.170 / 76.286 · B 1.035 / 99.776 · T -2.564 / 69.799 | `oshoy` /ˈəʊˌʃɔɪ/ · root 2 · `OW SH OY` · fold 3 / 431 peers · U 1.012 / 0.000 · B 1.000 / 0.464 · T -4.687 / 0.464 · rare `SH OY` | -99.312 | -0.034841 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `OW SH` 8/45888 | Different winning attempts (before 10, after 17) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · retry count changed |
| 101601885/4450 | `innom` /ˈɪnˌʌm/ · root 2 · `IH N AH M` · fold 0 / 930 peers · U 1.199 / 53.011 · B 1.040 / 99.032 · T -2.160 / 83.763 | `ogune` /ˌəʊˈgun/ · root 2 · `OW G UW N` · fold 1 / 998 peers · U 1.075 / 1.603 · B 1.001 / 0.401 · T -3.824 / 1.503 | -98.631 | -0.038461 (different held-out models, folds 0 → 1) | Position 1 · `IH N` 1425/45888 → `OW G` 5/45888 | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · retry count changed |
| 69212153/9262 | `acsan` /ˈɑk.sən/ · root 2 · `AA K S AH N` · fold 0 / 1430 peers · U 1.315 / 86.538 · B 1.054 / 98.566 · T -2.320 / 55.839 · dictionary pronunciation | `auschike` /ˈɔsˌtʃaɪk/ · root 2 · `AO S CH AY K` · fold 1 / 1389 peers · U 1.070 / 0.000 · B 1.001 / 0.072 · T -4.496 / 0.144 | -98.494 | -0.053137 (different held-out models, folds 0 → 1) | Position 1 · `AA K` 51/45888 → `AO S` 16/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ɔ` · retry count changed |
| 3921817393/6551 | `bistay` /ˈbɪst.ə/ · root 2 · `B IH S T AH` · fold 1 / 1389 peers · U 1.450 / 99.928 · B 1.068 / 99.784 · T -2.595 / 28.942 | `havewoo` /heɪvˈwu/ · root 2 · `HH EY V W UW` · fold 4 / 1376 peers · U 1.108 / 0.727 · B 1.003 / 1.381 · T -3.759 / 2.180 | -98.403 | -0.064796 (different held-out models, folds 1 → 4) | Position 1 · `B IH` 286/45888 → `HH EY` 54/45888 | Different winning attempts (before 3, after 2) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `h` · retry count changed |
| 3948943232/4021 | `inner` /ˈɪn.ɚ/ · root 2 · `IH N ER` · fold 4 / 394 peers · U 1.144 / 55.457 · B 1.033 / 98.858 · T -2.113 / 96.574 · dictionary pronunciation · dictionary spelling | `asha` /ˈeɪ.ʃə/ · root 2 · `EY SH AH` · fold 3 / 431 peers · U 1.048 / 2.088 · B 1.000 / 0.464 · T -4.697 / 0.464 | -98.394 | -0.032530 (different held-out models, folds 4 → 3) | Position 1 · `IH N` 1425/45888 → `EY SH` 0/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `eɪ` |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/5269 | `smilirouk` /ˈsmɪ.lɪ.raʊk/ · root 3 · `S M IH L IH R AW K` · fold 3 / 1203 peers · U 1.335 / 9.061 · B 1.013 / 0.582 · T -3.956 / 0.000 · rare `AW K` | `spenunan` /ˈspɛ.nə.nən/ · root 3 · `S P EH N AH N AH N` · fold 3 / 1203 peers · U 1.574 / 94.347 · B 1.116 / 98.587 · T -2.230 / 45.553 | 98.005 | 0.103387 | Position 1 · `S M` 104/45888 → `S P` 458/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 2 before `m`, after `p` |
| 69212153/2116 | `halpainlerd` /ˈhɑlˌpʰeɪn.lɚd/ · root 3 · `HH AA L P EY N L ER D` · fold 3 / 889 peers · U 1.437 / 17.323 · B 1.018 / 1.462 · T -3.542 / 0.450 | `kistraytan` /ˈkʰɪ.streɪ.tʰən/ · root 3 · `K IH S T R EY T AH N` · fold 4 / 906 peers · U 1.745 / 99.448 · B 1.160 / 98.565 · T -2.171 / 48.124 | 97.103 | 0.142041 (different held-out models, folds 3 → 4) | Position 1 · `HH AA` 211/45888 → `K IH` 92/45888 | Different winning attempts (before 4, after 2) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `k` · retry count changed · aspiration events differ |
| 3921817393/1615 | `hatniflop` /ˌhɑtˈnɪf.ləp/ · root 3 · `HH AA T N IH F L AH P` · fold 1 / 846 peers · U 1.465 / 26.596 · B 1.022 / 2.364 · T -3.350 / 0.827 | `hortantan` /ˈhɔr.tʰən.tən/ · root 3 · `HH AO R T AH N T AH N` · fold 4 / 906 peers · U 1.726 / 98.675 · B 1.169 / 99.448 · T -1.908 / 80.795 | 97.084 | 0.147399 (different held-out models, folds 1 → 4) | Position 1 · `HH AA` 211/45888 → `HH AO` 109/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɑ`, after `ɔ` · retry count changed · aspiration events differ |
| 101601885/1960 | `yiecaifede` /ˈjaɪ.keɪ.fi:d/ · root 3 · `Y AY K EY F IY D` · fold 0 / 1435 peers · U 1.212 / 1.603 · B 1.006 / 0.557 · T -5.213 / 0.000 · rare `Y AY` | `cufinan` /ˈku.fə.nən/ · root 3 · `K UW F AH N AH N` · fold 4 / 1471 peers · U 1.507 / 93.406 · B 1.086 / 96.873 · T -3.049 / 5.506 | 96.315 | 0.079918 (different held-out models, folds 0 → 4) | Position 1 · `Y AY` 1/45888 → `K UW` 41/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · aspiration events differ |
| 2089697863/7458 | `loomnireke` /ˈlumˌnɪ.ri:k/ · root 3 · `L UW M N IH R IY K` · fold 1 / 1121 peers · U 1.315 / 5.531 · B 1.015 / 1.784 · T -3.195 / 1.695 | `continal` /ˈkʰʌnˌtʰɪ.nəl/ · root 3 · `K AH N T IH N AH L` · fold 3 / 1203 peers · U 1.646 / 98.836 · B 1.111 / 97.672 · T -2.051 / 71.820 | 95.888 | 0.095599 (different held-out models, folds 1 → 3) | Position 1 · `L UW` 77/45888 → `K AH` 1021/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `l`, after `k` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/2169 | `rickilan` /ˈrɪk.sə.lən/ · root 3 · `R IH K S AH L AH N` · fold 1 / 1121 peers · U 1.656 / 99.197 · B 1.136 / 99.643 · T -2.103 / 63.961 | `dalserman` /ˈdɑl.sɚˌmæn/ · root 3 · `D AA L S ER M AE N` · fold 3 / 1203 peers · U 1.424 / 38.321 · B 1.019 / 2.494 · T -3.089 / 1.995 | -97.149 | -0.116748 (different held-out models, folds 1 → 3) | Position 1 · `R IH` 635/45888 → `D AA` 120/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `d` · retry count changed |
| 2089697863/7452 | `aftilan` /ˈæft.ə.lən/ · root 3 · `AE F T AH L AH N` · fold 2 / 1367 peers · U 1.463 / 85.296 · B 1.094 / 98.830 · T -2.459 / 29.993 | `amyolurt` /ˈæˌmjɑ.lɚt/ · root 3 · `AE M Y AA L ER T` · fold 0 / 1435 peers · U 1.259 / 8.223 · B 1.009 / 1.951 · T -3.800 / 0.348 | -96.878 | -0.085278 (different held-out models, folds 2 → 0) | Position 1 · `AE F` 47/45888 → `AE M` 101/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, coda 1 before `f`, after absent · retry count changed |
| 3921817393/7671 | `nugeanon` /ˈnudʒ.ənˌʌn/ · root 3 · `N UW JH AH N AH N` · fold 1 / 1429 peers · U 1.430 / 72.778 · B 1.089 / 98.111 · T -2.897 / 7.908 | `wamasar` /ˈweɪ.mɑ.sər/ · root 3 · `W EY M AA S AH R` · fold 4 / 1471 peers · U 1.314 / 21.414 · B 1.012 / 2.515 · T -4.520 / 0.000 | -95.595 | -0.077010 (different held-out models, folds 1 → 4) | Position 1 · `N UW` 119/45888 → `W EY` 102/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `w` · retry count changed |
| 2089697863/7049 | `snassulen` /snəˈsʌl.ən/ · root 3 · `S N AH S AH L AH N` · fold 1 / 1121 peers · U 1.646 / 99.019 · B 1.116 / 98.305 · T -2.265 / 41.838 | `vyillanor` /vjəˈlæ.nɔr/ · root 3 · `V Y AH L AE N AO R` · fold 1 / 1121 peers · U 1.213 / 0.357 · B 1.018 / 2.765 · T -3.564 / 0.268 | -95.540 | -0.098416 | Position 1 · `S N` 166/45888 → `V Y` 10/45888 | Different winning attempts (before 0, after 6) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `v` · retry count changed |
| 3948943232/5320 | `sticaishan` /ˈstɪˌkʰeɪʃ.ən/ · root 3 · `S T IH K EY SH AH N` · fold 2 / 1236 peers · U 1.444 / 46.521 · B 1.098 / 92.476 · T -1.602 / 99.838 | `spetubat` /ˈspɛ.tuˌbæt/ · root 3 · `S P EH T UW B AE T` · fold 2 / 1236 peers · U 1.375 / 20.550 · B 1.016 / 1.780 · T -3.539 / 0.566 | -90.696 | -0.082064 | Position 1 · `S T` 879/45888 → `S P` 458/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 2 before `t`, after `p` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/2504 | `durnaeripac` /ˈdɚ.neɪˌrɪ.pək/ · root 4 · `D ER N EY R IH P AH K` · fold 2 / 870 peers · U 1.477 / 31.839 · B 1.015 / 0.690 · T -3.850 / 0.000 | `shanilemen` /ˈʃæ.nəˌli:.mən/ · root 4 · `SH AE N AH L IY M AH N` · fold 4 / 906 peers · U 1.618 / 85.541 · B 1.143 / 95.806 · T -2.526 / 13.576 | 95.116 | 0.127911 (different held-out models, folds 2 → 4) | Position 1 · `D ER` 47/45888 → `SH AE` 54/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `d`, after `ʃ` · aspiration events differ |
| 69212153/3827 | `rocigoovack` /ˈrʌ.sɪgˌʊ.vək/ · root 4 · `R AH S IH G UH V AH K` · fold 0 / 880 peers · U 1.458 / 20.682 · B 1.021 / 1.477 · T -3.771 / 0.000 · rare `UH V` | `hinosenan` /hɪˈnɑ.sə.nən/ · root 4 · `HH IH N AA S AH N AH N` · fold 0 / 880 peers · U 1.694 / 96.932 · B 1.139 / 95.795 · T -2.583 / 10.341 | 94.318 | 0.117395 | Position 1 · `R AH` 180/45888 → `HH IH` 136/45888 | Different winning attempts (before 0, after 7) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `h` · retry count changed |
| 2089697863/4267 | `ataypareet` /əˈteɪ.pər.i:t/ · root 4 · `AH T EY P AH R IY T` · fold 2 / 1236 peers · U 1.427 / 40.291 · B 1.016 / 1.942 · T -2.977 / 3.803 | `edershilan` /ˈɛ.dɚ.ʃə.lən/ · root 4 · `EH D ER SH AH L AH N` · fold 1 / 1121 peers · U 1.431 / 42.997 · B 1.102 / 93.220 · T -2.790 / 7.672 | 91.279 | 0.086172 (different held-out models, folds 2 → 1) | Position 1 · `AH T` 78/45888 → `EH D` 22/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɛ` · retry count changed · aspiration events differ |
| 69212153/5202 | `uchernabowl` /ˌʌˈtʃɛrn.əb.əʊl/ · root 4 · `AH CH EH R N AH B OW L` · fold 2 / 870 peers · U 1.372 / 5.632 · B 1.020 / 1.724 · T -3.583 / 0.345 | `urmofontan` /ɚ.mɔˈfʌn.tʰən/ · root 4 · `ER M AO F AH N T AH N` · fold 0 / 880 peers · U 1.547 / 59.545 · B 1.131 / 92.955 · T -3.462 / 0.114 | 91.230 | 0.111213 (different held-out models, folds 2 → 0) | Position 1 · `AH CH` 9/45888 → `ER M` 1/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `ɚ` · retry count changed · aspiration events differ |
| 2089697863/7803 | `cracabivite` /ˈkʰreɪk.ə.bə.vaɪt/ · root 4 · `K R EY K AH B AH V AY T` · fold 1 / 571 peers · U 1.609 / 50.963 · B 1.035 / 3.327 · T -2.738 / 4.203 | `predipayshan` /pʰri:.dəˈpʰeɪ.ʃən/ · root 4 · `P R IY D AH P EY SH AH N` · fold 0 / 546 peers · U 1.648 / 65.385 · B 1.181 / 94.322 · T -2.056 / 54.945 | 90.995 | 0.145984 (different held-out models, folds 1 → 0) | Position 1 · `K R` 444/45888 → `P R` 1002/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `p` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/3706 | `monittilan` /ˈmʌ.nəˌtʰɪl.ən/ · root 4 · `M AH N AH T IH L AH N` · fold 2 / 870 peers · U 1.755 / 99.540 · B 1.144 / 96.092 · T -2.170 / 46.092 | `dokerserhac` /ˈdəʊ.kʰɚ.sɚ.hək/ · root 4 · `D OW K ER S ER HH AH K` · fold 0 / 880 peers · U 1.456 / 20.114 · B 1.016 / 0.568 · T -3.901 / 0.000 | -95.524 | -0.128296 (different held-out models, folds 2 → 0) | Position 1 · `M AH` 355/45888 → `D OW` 53/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, onset 1 before `m`, after `d` · boundary events differ · hiatus events differ · aspiration events differ |
| 3921817393/282 | `azzelkintan` /əˈzɜl.kən.tʰən/ · root 4 · `AH Z ER L K AH N T AH N` · fold 1 / 571 peers · U 1.664 / 74.606 · B 1.168 / 92.644 · T -3.277 / 0.350 | `onitletrin` /əʊˈnɪt.lɛ.trɪn/ · root 4 · `OW N IH T L EH T R IH N` · fold 4 / 556 peers · U 1.592 / 45.863 · B 1.018 / 0.360 · T -3.246 / 0.360 | -92.285 | -0.149728 (different held-out models, folds 1 → 4) | Position 1 · `AH Z` 2/45888 → `OW N` 10/45888 | Different winning attempts (before 1, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `əʊ` · retry count changed · aspiration events differ |
| 3948943232/6443 | `songanican` /ˈsɑŋ.ə.nɪ.kʰən/ · root 4 · `S AA NG AH N IH K AH N` · fold 1 / 846 peers · U 1.691 / 97.991 · B 1.128 / 91.017 · T -3.343 / 0.827 · rare `NG AH` | `cumashowvach` /ˈkʰu.mæˌʃəʊ.vətʃ/ · root 4 · `K UW M AE SH OW V AH CH` · fold 0 / 880 peers · U 1.328 / 1.477 · B 1.006 / 0.000 · T -4.307 / 0.000 | -91.017 | -0.122126 (different held-out models, folds 1 → 0) | Position 1 · `S AA` 95/45888 → `K UW` 41/45888 | Different winning attempts (before 0, after 5) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 3921817393/2986 | `hopitisont` /ˈhʌ.pʰə.tʰə.ʃʌnt/ · root 4 · `HH AH P AH T AH SH AH N T` · fold 4 / 556 peers · U 1.804 / 99.460 · B 1.166 / 90.647 · T -3.017 / 1.259 | `cipebboptose` /ˈsaɪ.pəˌbʌp.təʊz/ · root 4 · `S AY P AH B AH P T OW Z` · fold 3 / 607 peers · U 1.647 / 68.204 · B 1.027 / 1.647 · T -3.421 / 0.494 | -89.000 | -0.139361 (different held-out models, folds 4 → 3) | Position 1 · `HH AH` 132/45888 → `S AY` 162/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `s` · retry count changed · aspiration events differ |
| 2089697863/5182 | `hiliteton` /ˈhɪ.lətˌɛ.tʰən/ · root 4 · `HH IH L AH T EH T AH N` · fold 1 / 846 peers · U 1.731 / 99.291 · B 1.124 / 88.889 · T -2.311 / 31.915 | `jazirvideal` /dʒə.zɚ.vəˈdɛl/ · root 4 · `JH AH Z ER V AH D EH L` · fold 2 / 870 peers · U 1.425 / 14.368 · B 1.015 / 0.460 · T -2.753 / 4.943 | -88.429 | -0.109283 (different held-out models, folds 1 → 2) | Position 1 · `HH IH` 136/45888 → `JH AH` 84/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `dʒ` · retry count changed · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/4348 | `ekifinliskezecekin` /ˈɛ.kʰəf.aɪn.lə.skɪ.zəʃ.kʰɪn/ · root 7 · `EH K AH F AY N L AH S K IH Z AH SH K IH N` · fold 3 / 4 peers · U 1.853 / 25.000 · B 1.075 / 0.000 · T -3.511 / 0.000 | `iguprojunalantsade` /ɪ.gə.prʌ.dʒəˈnɑ.lən.tʰseɪd/ · root 7 · `IH G AH P R AH JH AH N AA L AH N T S EY D` · fold 3 / 4 peers · U 2.027 / 50.000 · B 1.270 / 100.000 · T -2.835 / 25.000 | 100.000 | 0.194831 | Position 1 · `EH K` 234/45888 → `IH G` 126/45888 | Different winning attempts (before 8, after 3) · `engineDraws` (after), syllable 2, onset 1 before `k`, after `g` · aspiration events differ |
| 2089697863/4200 | `nakiticlehin` /ˌneɪ.kʰɪ.təkˈlɛ.hɪn/ · root 5 · `N EY K IH T AH K L EH HH IH N` · fold 0 / 210 peers · U 1.641 / 15.714 · B 1.031 / 1.905 · T -3.417 / 0.000 · rare `EH HH` | `misbakeranan` /ˈmɪsˌbæ.kɪ.rə.nən/ · root 5 · `M IH S B AE K IH R AH N AH N` · fold 2 / 214 peers · U 1.887 / 88.318 · B 1.261 / 95.794 · T -2.792 / 0.935 | 93.890 | 0.229711 (different held-out models, folds 0 → 2) | Position 1 · `N EY` 47/45888 → `M IH` 453/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `m` · retry count changed · boundary events differ · aspiration events differ |
| 3948943232/6130 | `ritenukitlem` /ˈraɪ.tʰɪnˌʊ.kʰət.ləm/ · root 5 · `R AY T IH N UH K AH T L AH M` · fold 2 / 214 peers · U 1.764 / 45.794 · B 1.055 / 5.140 · T -3.131 / 0.000 | `cafetonormenan` /ˈkʰeɪfˌtʰʌ.nɚ.mə.nən/ · root 5 · `K EY F T AH N ER M AH N AH N` · fold 1 / 200 peers · U 1.938 / 97.000 · B 1.272 / 98.000 · T -3.189 / 0.000 | 92.860 | 0.216892 (different held-out models, folds 2 → 1) | Position 1 · `R AY` 89/45888 → `K EY` 64/45888 | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · boundary events differ · aspiration events differ |
| 69212153/6482 | `farcimlifory` /ˈfærˌsɪm.lɪ.fʌ.ri:/ · root 5 · `F AE R S IH M L IH F AH R IY` · fold 2 / 214 peers · U 1.735 / 33.178 · B 1.039 / 1.402 · T -4.047 / 0.000 | `pandiltilaly` /ˈpɑn.dəl.tə.lə.li:/ · root 5 · `P AA N D AH L T AH L AH L IY` · fold 0 / 210 peers · U 2.053 / 100.000 · B 1.248 / 92.857 · T -2.413 / 12.857 | 91.455 | 0.208835 (different held-out models, folds 2 → 0) | Position 1 · `F AE` 143/45888 → `P AA` 284/45888 | Same winning attempt 2 · `engineDraws` (after), syllable 1, onset 1 before `f`, after `p` · aspiration events differ |
| 2089697863/3493 | `duriluriplaims` /ˈdu.rɪˌlur.ə.pleɪmz/ · root 5 · `D UW R IH L UW R AH P L EY M Z` · fold 0 / 97 peers · U 1.672 / 6.186 · B 1.021 / 0.000 · T -2.991 / 0.000 | `dichidmelosans` /ˈdɪ.tʃəd.mə.lʌ.sənz/ · root 5 · `D IH CH AH D M AH L AH S AH N Z` · fold 3 / 110 peers · U 2.082 / 98.182 · B 1.271 / 89.091 · T -2.831 / 2.727 | 89.091 | 0.250127 (different held-out models, folds 0 → 3) | Position 1 · `D UW` 66/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `u`, after `ɪ` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/597 | `relikinenanisa` /ri:.ləˌkʰɪn.ən.ənˈɪz.ə/ · root 7 · `R IY L AH K IH N AH N AH N IH Z AH` · fold 2 / 31 peers · U 2.198 / 100.000 · B 1.276 / 90.323 · T -2.830 / 6.452 | `keckibedupanilo` /ˈkʰɛ.kəˌbi:.du.pæ.nɪ.lɑ/ · root 7 · `K EH K AH B IY D UW P AE N IH L AA` · fold 0 / 32 peers · U 1.735 / 12.500 · B 1.034 / 0.000 · T -4.183 / 0.000 | -90.323 | -0.242193 (different held-out models, folds 2 → 0) | Position 1 · `R IY` 965/45888 → `K EH` 70/45888 | Different winning attempts (before 11, after 16) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `k` · retry count changed · aspiration events differ |
| 3948943232/6542 | `vodvockolinan` /ˈvɔd.vəˌkʰʌ.lən.ən/ · root 5 · `V AO D V AH K AH L AH N AH N` · fold 3 / 200 peers · U 1.875 / 86.500 · B 1.257 / 96.500 · T -3.162 / 0.500 | `sannisiceyitos` /ˈsæˌnɪ.sɪʃ.jɪ.təs/ · root 5 · `S AE N IH S IH SH Y IH T AH S` · fold 0 / 210 peers · U 1.903 / 90.476 · B 1.075 / 12.381 · T -3.501 / 0.000 · rare `SH Y` | -84.119 | -0.181877 (different held-out models, folds 3 → 0) | Position 1 · `V AO` 9/45888 → `S AE` 187/45888 | Different winning attempts (before 0, after 8) · `engineDraws` (after), syllable 1, onset 1 before `v`, after `s` · retry count changed · boundary events differ · aspiration events differ |
| 3948943232/8422 | `tupicurnconon` /ˈtʰʌ.pə.kʰɚn.kən.ən/ · root 5 · `T AH P AH K ER N K AH N AH N` · fold 3 / 200 peers · U 1.911 / 91.500 · B 1.230 / 84.500 · T -3.289 / 0.000 | `bicailancifege` /bɪ.keɪˈlæn.sɪ.fɛdʒ/ · root 5 · `B IH K EY L AE N S IH F EH JH` · fold 0 / 210 peers · U 1.549 / 4.762 · B 1.037 / 2.381 · T -3.338 / 0.000 | -82.119 | -0.193200 (different held-out models, folds 3 → 0) | Position 1 · `T AH` 104/45888 → `B IH` 286/45888 | Different winning attempts (before 0, after 4) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `b` · retry count changed · aspiration events differ |
| 101601885/1150 | `divifratitivaism` /ˈdaɪˌvaɪ.fræ.tʰə.tɪ.və.ɪz.əm/ · root 6 · `D AY V AY F R AE T AH T IH V AH IH Z AH M` · fold 1 / 5 peers · U 2.321 / 80.000 · B 1.382 / 80.000 · T -3.340 / 0.000 · rare `AH IH` | `haneckobasubloism` /ˈheɪ.nɪˌkʰʌ.bɑ.sə.bləʊ.əz.əm/ · root 6 · `HH EY N IH K AH B AA S AH B L OW AH Z AH M` · fold 2 / 1 peers · U 2.167 / 0.000 · B 1.145 / 0.000 · T -2.972 / 0.000 | -80.000 | -0.236662 (different held-out models, folds 1 → 2) | Position 1 · `D AY` 184/45888 → `HH EY` 54/45888 | Different winning attempts (before 3, after 5) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `h` · retry count changed · hiatus events differ · aspiration events differ |
| 3948943232/686 | `hicavitanaronist` /ˈhɪ.kɑ.vɪ.tʰən.æ.rən.ɪst/ · root 6 · `HH IH K AA V IH T AH N AE R AH N IH S T` · fold 4 / 9 peers · U 2.109 / 66.667 · B 1.296 / 77.778 · T -2.864 / 0.000 | `hegalockivowlasist` /hi:.gə.lʌ.kʰəˈvəʊ.ləs.ɪst/ · root 6 · `HH IY G AH L AH K AH V OW L AH S IH S T` · fold 4 / 9 peers · U 2.107 / 66.667 · B 1.142 / 0.000 · T -2.700 / 0.000 | -77.778 | -0.154447 | Position 1 · `HH IH` 136/45888 → `HH IY` 51/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `i:` · retry count changed · aspiration events differ |
