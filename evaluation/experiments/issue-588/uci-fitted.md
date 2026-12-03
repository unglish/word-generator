# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `fitted-development` | `8a354d0f9e486063c353f65c3b909479bc1dbc5e` (clean) · source `931151a60cd73147d3ee5c225d51d43f7d2f247321e246c3aabd498797a7a365` | `92539b52e8faf50d54a3f4ecb6e69c4885b5ffcd062de4767742de2c1a5856bb` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `positional-development` | `3d9ead8be3504406fd53bdabe684a8aabf122224` (clean) · source `97baa37328f7de03087acb030da4acaaa229ce93365c40e4e4b355b17e5ec5b4` | `db0004f9d09dc7755481a83f459a02c0ef16b59dd2ee3e47212b549b8092bb56` | `sound-first` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `451f4e5fab7285cc7f61f886391d6ac21ed042eb468e262790ea9e467a6c9862`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `4e16c41c26893d6fc3e61a350ed53000319fadccfe6647fa6a502306adbaa035`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 39121 | 39118 | 39120 | 39120/50000 | 0 | 0 | 20484 |
| Before root 1 | 10710 | 0 | 0 | 0 | 0/10710 | 0 | 0 | 0 |
| Before root 2 | 26554 | 26386 | 26383 | 26385 | 26385/26554 | 0 | 0 | 12978 |
| Before root 3 | 8769 | 8768 | 8768 | 8768 | 8768/8769 | 0 | 0 | 4737 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 1928 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 841 |
| Seed 69212153 | 10000 | 7847 | 7846 | 7847 | 7847/10000 | 0 | 0 | 4129 |
| Seed 101601885 | 10000 | 7772 | 7772 | 7772 | 7772/10000 | 0 | 0 | 4073 |
| Seed 3921817393 | 10000 | 7810 | 7809 | 7810 | 7810/10000 | 0 | 0 | 4056 |
| Seed 3948943232 | 10000 | 7874 | 7874 | 7874 | 7874/10000 | 0 | 0 | 4147 |
| Seed 2089697863 | 10000 | 7818 | 7817 | 7817 | 7817/10000 | 0 | 0 | 4079 |

Showing 20 of 39121 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `mantald` /ˈmæn.təld/ | `fiegrant` /ˈfaɪ.grənt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `f` · retry count changed · aspiration events differ |
| 69212153/1 | `iteems` /əˈtʰi:mz/ | `ereats` /ˈɛ.ri:ts/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɛ` · retry count changed · aspiration events differ |
| 69212153/2 | `kitife` /ˈkʰaɪ.tʰɪv/ | `repame` /ˈri:ˌpʰeɪm/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `r` · retry count changed · aspiration events differ |
| 69212153/3 | `bunaying` /ˈbʌ.neɪ.ɪŋ/ | `vasiaing` /ˈvæʒ.ə.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `v` · retry count changed · hiatus events differ |
| 69212153/4 | `hanlim` /ˈhɑnˌlɪm/ | `hardeech` /ˈhɑrˌdi:tʃ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `n`, after `r` |
| 69212153/5 | `whishospid` /ˈwɪ.ʃɔ.spəd/ | `whilismath` /ˈwɪ.ləz.məθ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `ʃ`, after `l` |
| 69212153/6 | `tieney` /ˈtʰaɪˌneɪ/ | `tieta` /ˈtʰaɪ.tə/ | spelling, IPA, projected phones | Same winning attempt 4 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `t` · aspiration events differ |
| 69212153/7 | `ithrast` /ˈɪ.θrəst/ | `icreans` /ˈɪ.kʰri:nz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `θ`, after `k` · aspiration events differ |
| 69212153/12 | `trihas` /ˈtʰrɪ.hɑz/ | `grilues` /ˈgrɪ.luz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `g` · retry count changed · aspiration events differ |
| 69212153/13 | `unnustraning` /ˌʌnˈnʌ.strən.ɪŋ/ | `unhaxterring` /ˌʌnˈhækˌstɛr.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `h` · retry count changed |
| 69212153/15 | `caspoin` /ˈkʰɑ.spɔɪn/ | `casmap` /ˈkʰɑz.məp/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before absent, after `z` |
| 69212153/16 | `finselange` /ˈfɪn.sɪ.ləndʒ/ | `fingerilt` /ˈfɪn.dʒɛ.rɪlt/ | spelling, IPA, projected phones | Same winning attempt 3 · `engineDraws` (after), syllable 2, onset 1 before `s`, after `dʒ` |
| 69212153/17 | `stroldols` /ˈstrʌl.dɔlz/ | `spridrans` /ˈspraɪ.drənz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 2 before `t`, after `p` · retry count changed |
| 69212153/18 | `coumlist` /ˈkʰaʊmˌlɪst/ | `cowntamp` /ˈkʰaʊnˌtʰæmp/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `m`, after `n` · aspiration events differ |
| 69212153/20 | `breanerden` /ˈbri:.nɚ.dən/ | `breadeperm` /ˈbri:.di:.pɚm/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `d` · aspiration events differ |
| 69212153/22 | `ceefshaing` /ˈsi:f.ʃə.ɪŋ/ | `pundowing` /ˈpʰʌnˌdaʊ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · hiatus events differ · aspiration events differ |
| 69212153/23 | `dadeses` /ˈdɑˌdi:z.ɪz/ | `vedeeves` /ˈvɛ.di:vz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `v` · retry count changed · aspiration events differ |
| 69212153/24 | `fickivic` /ˈfɪ.kə.vɪk/ | `finetic` /ˈfɪ.nɛ.tɪk/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `k`, after absent · boundary events differ · aspiration events differ |
| 69212153/25 | `docave` /ˈdɑ.kəv/ | `salling` /səˈlɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `s` · retry count changed · aspiration events differ |
| 69212153/26 | `nafstaying` /nəfˈsteɪ.ɪŋ/ | `pimpraing` /ˈpʰɪm.prə.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `p` · retry count changed · hiatus events differ · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 281309 adjacent tokens and after had 281162. Repeats count at every position within a word.

1009 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `R IY` | 1947 | 2541 | +594 | 69.212 | 90.375 |
| `R AH` | 2264 | 2842 | +578 | 80.481 | 101.081 |
| `S T` | 5333 | 5815 | +482 | 189.578 | 206.820 |
| `P R` | 1609 | 2052 | +443 | 57.197 | 72.983 |
| `T R` | 2004 | 2431 | +427 | 71.238 | 86.463 |
| `N D` | 2639 | 2188 | -451 | 93.811 | 77.820 |
| `IH NG` | 5639 | 5314 | -325 | 200.456 | 189.001 |
| `ER ZH` | 348 | 41 | -307 | 12.371 | 1.458 |
| `D AH` | 1610 | 1363 | -247 | 57.232 | 48.477 |
| `NG AH` | 266 | 31 | -235 | 9.456 | 1.103 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 4 | 49.569 | 40.359 | 7931/49996 | 50000 | 0 | 2 | 50.941 | 41.659 | 7456/49998 | 1.372 | 1.301 | -0.951 |
| 1 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | 0.000 | 0.000 | 0.000 |
| 2 | 26554 | 0 | 0 | 50.680 | 40.767 | 3785/26554 | 26554 | 0 | 0 | 52.464 | 42.339 | 3661/26554 | 1.783 | 1.573 | -0.467 |
| 3 | 8769 | 0 | 0 | 43.622 | 29.882 | 2006/8769 | 8769 | 0 | 0 | 45.941 | 31.149 | 1837/8769 | 2.319 | 1.267 | -1.927 |
| 4 | 2969 | 0 | 0 | 32.846 | 17.628 | 1114/2969 | 2969 | 0 | 0 | 32.912 | 20.539 | 993/2969 | 0.067 | 2.911 | -4.075 |
| 5+ | 998 | 0 | 4 | 25.000 | 10.893 | 482/994 | 998 | 0 | 2 | 28.772 | 14.933 | 421/996 | 3.772 | 4.041 | -6.222 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 15.461 | 20991/49996 (41.99%) | 2141/50000 (4.28%) | 3364/50000 (6.73%) | 1967/50000 (3.93%) | 0.98% to 1.45% (mean 1.18%) per seed | 1.31% to 1.72% (mean 1.43%) per seed |
| Pooled | after | 21.990 | 16942/49998 (33.89%) | 1299/50000 (2.60%) | 3540/50000 (7.08%) | 2007/50000 (4.01%) | 0.93% to 1.36% (mean 1.12%) per seed | 1.26% to 1.67% (mean 1.41%) per seed |
| Seed 69212153 | before | 15.000 | 4247/9999 (42.47%) | 414/10000 (4.14%) | 679/10000 (6.79%) | 395/10000 (3.95%) | 145/10000 (1.45%) | 172/10000 (1.72%) |
| Seed 69212153 | after | 22.013 | 3377/10000 (33.77%) | 269/10000 (2.69%) | 717/10000 (7.17%) | 398/10000 (3.98%) | 136/10000 (1.36%) | 167/10000 (1.67%) |
| Seed 101601885 | before | 15.100 | 4232/9998 (42.33%) | 450/10000 (4.50%) | 666/10000 (6.66%) | 371/10000 (3.71%) | 114/10000 (1.14%) | 135/10000 (1.35%) |
| Seed 101601885 | after | 21.991 | 3404/9999 (34.04%) | 267/10000 (2.67%) | 690/10000 (6.90%) | 379/10000 (3.79%) | 102/10000 (1.02%) | 140/10000 (1.40%) |
| Seed 3921817393 | before | 15.976 | 4135/10000 (41.35%) | 424/10000 (4.24%) | 688/10000 (6.88%) | 414/10000 (4.14%) | 111/10000 (1.11%) | 141/10000 (1.41%) |
| Seed 3921817393 | after | 22.014 | 3417/10000 (34.17%) | 254/10000 (2.54%) | 699/10000 (6.99%) | 428/10000 (4.28%) | 109/10000 (1.09%) | 126/10000 (1.26%) |
| Seed 3948943232 | before | 15.495 | 4183/10000 (41.83%) | 429/10000 (4.29%) | 664/10000 (6.64%) | 403/10000 (4.03%) | 120/10000 (1.20%) | 131/10000 (1.31%) |
| Seed 3948943232 | after | 22.081 | 3353/10000 (33.53%) | 242/10000 (2.42%) | 714/10000 (7.14%) | 413/10000 (4.13%) | 118/10000 (1.18%) | 139/10000 (1.39%) |
| Seed 2089697863 | before | 15.682 | 4194/9999 (41.94%) | 424/10000 (4.24%) | 667/10000 (6.67%) | 384/10000 (3.84%) | 98/10000 (0.98%) | 134/10000 (1.34%) |
| Seed 2089697863 | after | 21.868 | 3391/9999 (33.91%) | 267/10000 (2.67%) | 720/10000 (7.20%) | 389/10000 (3.89%) | 93/10000 (0.93%) | 131/10000 (1.31%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 15.000 to 15.976 (mean 15.451) | 21.868 to 22.081 (mean 21.993) | 6.038 to 7.013 (mean 6.543) | 6.529 |
| T < 10 | 41.35% to 42.47% (mean 41.99%) | 33.53% to 34.17% (mean 33.89%) | -8.70 to -7.18 (mean -8.10) | -8.10 |
| Rare pair | 4.14% to 4.50% (mean 4.28%) | 2.42% to 2.69% (mean 2.60%) | -1.87 to -1.45 (mean -1.68) | -1.68 |
| Dictionary pronunciation | 6.64% to 6.88% (mean 6.73%) | 6.90% to 7.20% (mean 7.08%) | +0.11 to +0.53 (mean +0.35) | +0.35 |
| Dictionary spelling | 3.71% to 4.14% (mean 3.93%) | 3.79% to 4.28% (mean 4.01%) | +0.03 to +0.14 (mean +0.08) | +0.08 |
| Duplicate spelling | 0.98% to 1.45% (mean 1.18%) | 0.93% to 1.36% (mean 1.12%) | -0.12 to -0.02 (mean -0.06) | — |
| Duplicate IPA | 1.31% to 1.72% (mean 1.43%) | 1.26% to 1.67% (mean 1.41%) | -0.15 to +0.08 (mean -0.02) | — |

205 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `NG AH` | 4 | 266 | 31 |
| before | `AH IH` | 1 | 201 | 189 |
| before | `ZH M` | 1 | 146 | 2 |
| before | `L L` | 3 | 89 | 90 |
| before | `NG EY` | 1 | 73 | 2 |
| before | `NG IY` | 3 | 72 | 3 |
| before | `UH N` | 4 | 71 | 62 |
| before | `AH ER` | 0 | 61 | 76 |
| before | `ZH IY` | 4 | 56 | 4 |
| before | `ZH EY` | 0 | 54 | 0 |
| after | `AH IH` | 1 | 201 | 189 |
| after | `L L` | 3 | 89 | 90 |
| after | `AH AH` | 0 | 19 | 81 |
| after | `AH ER` | 0 | 61 | 76 |
| after | `UH N` | 4 | 71 | 62 |
| after | `NG AH` | 4 | 266 | 31 |
| after | `AA IH` | 0 | 29 | 28 |
| after | `IH IH` | 0 | 33 | 25 |
| after | `AE HH` | 0 | 3 | 20 |
| after | `EH HH` | 0 | 50 | 20 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 0.000 | 9999 | 0.000 | 9999 |
| 101601885 | 0.000 | 9998 | 0.000 | 9998 |
| 3921817393 | 0.000 | 10000 | 0.000 | 10000 |
| 3948943232 | 0.000 | 10000 | 0.000 | 10000 |
| 2089697863 | 0.000 | 9999 | 0.000 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 0.965 to 1.859 (5 seeds) | 0.715 to 1.964 (5 seeds) | -1.450 to -0.492 (5 seeds) |
| 1 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 2 | 0.759 to 2.931 (5 seeds) | 1.034 to 2.309 (5 seeds) | -0.959 to 0.132 (5 seeds) |
| 3 | -0.464 to 4.900 (5 seeds) | -1.094 to 3.191 (5 seeds) | -3.411 to -0.167 (5 seeds) |
| 4 | -3.318 to 1.531 (5 seeds) | 0.813 to 5.248 (5 seeds) | -9.625 to 0.337 (5 seeds) |
| 5+ | -0.362 to 6.533 (5 seeds) | 1.862 to 5.383 (5 seeds) | -10.778 to -1.756 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 49.734 | 40.543 | 1585/9999 | 10000 | 0 | 0 | 51.513 | 41.828 | 1495/10000 | 1.779 | 1.285 | -0.902 |
| 1 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | 0.000 | 0.000 | 0.000 |
| 2 | 5337 | 0 | 0 | 51.049 | 41.304 | 784/5337 | 5337 | 0 | 0 | 52.617 | 42.338 | 738/5337 | 1.568 | 1.034 | -0.862 |
| 3 | 1729 | 0 | 0 | 42.500 | 29.630 | 393/1729 | 1729 | 0 | 0 | 47.400 | 31.149 | 373/1729 | 4.900 | 1.520 | -1.157 |
| 4 | 616 | 0 | 0 | 35.077 | 19.197 | 212/616 | 616 | 0 | 0 | 35.677 | 22.737 | 191/616 | 0.601 | 3.540 | -3.409 |
| 5+ | 198 | 0 | 1 | 25.000 | 10.638 | 94/197 | 198 | 0 | 0 | 26.305 | 12.500 | 91/198 | 1.305 | 1.862 | -1.756 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 49.067 | 39.984 | 1584/9998 | 10000 | 0 | 1 | 50.032 | 41.508 | 1535/9999 | 0.965 | 1.525 | -0.492 |
| 1 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | 0.000 | 0.000 | 0.000 |
| 2 | 5298 | 0 | 0 | 51.050 | 40.316 | 757/5298 | 5298 | 0 | 0 | 51.810 | 42.046 | 764/5298 | 0.759 | 1.730 | 0.132 |
| 3 | 1724 | 0 | 0 | 41.849 | 28.756 | 412/1724 | 1724 | 0 | 0 | 45.913 | 31.947 | 376/1724 | 4.064 | 3.191 | -2.088 |
| 4 | 578 | 0 | 0 | 30.894 | 19.994 | 204/578 | 578 | 0 | 0 | 32.424 | 20.807 | 192/578 | 1.531 | 0.813 | -2.076 |
| 5+ | 205 | 0 | 2 | 24.924 | 11.854 | 98/203 | 205 | 0 | 1 | 28.772 | 14.982 | 90/204 | 3.848 | 3.128 | -4.158 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 49.797 | 40.710 | 1598/10000 | 10000 | 0 | 0 | 50.860 | 41.425 | 1524/10000 | 1.062 | 0.715 | -0.740 |
| 1 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | 0.000 | 0.000 | 0.000 |
| 2 | 5241 | 0 | 0 | 50.890 | 40.789 | 706/5241 | 5241 | 0 | 0 | 53.000 | 42.012 | 712/5241 | 2.110 | 1.224 | 0.114 |
| 3 | 1792 | 0 | 0 | 45.472 | 31.860 | 399/1792 | 1792 | 0 | 0 | 45.007 | 30.766 | 396/1792 | -0.464 | -1.094 | -0.167 |
| 4 | 613 | 0 | 0 | 32.011 | 15.076 | 257/613 | 613 | 0 | 0 | 32.443 | 20.324 | 198/613 | 0.432 | 5.248 | -9.625 |
| 5+ | 209 | 0 | 0 | 27.540 | 11.170 | 103/209 | 209 | 0 | 0 | 29.809 | 14.894 | 85/209 | 2.269 | 3.723 | -8.612 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 50.000 | 39.892 | 1593/10000 | 10000 | 0 | 0 | 51.859 | 41.856 | 1448/10000 | 1.859 | 1.964 | -1.450 |
| 1 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | 0.000 | 0.000 | 0.000 |
| 2 | 5359 | 0 | 0 | 50.681 | 40.605 | 758/5359 | 5359 | 0 | 0 | 53.613 | 42.515 | 718/5359 | 2.931 | 1.910 | -0.746 |
| 3 | 1759 | 0 | 0 | 43.750 | 29.072 | 403/1759 | 1759 | 0 | 0 | 46.799 | 31.496 | 343/1759 | 3.049 | 2.424 | -3.411 |
| 4 | 568 | 0 | 0 | 35.323 | 15.712 | 223/568 | 568 | 0 | 0 | 34.958 | 20.504 | 192/568 | -0.365 | 4.791 | -5.458 |
| 5+ | 218 | 0 | 0 | 21.467 | 10.826 | 106/218 | 218 | 0 | 0 | 28.000 | 14.500 | 92/218 | 6.533 | 3.674 | -6.422 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 49.259 | 40.749 | 1571/9999 | 10000 | 0 | 1 | 50.350 | 41.646 | 1454/9999 | 1.091 | 0.897 | -1.170 |
| 1 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | 0.000 | 0.000 | 0.000 |
| 2 | 5319 | 0 | 0 | 50.035 | 40.769 | 780/5319 | 5319 | 0 | 0 | 51.603 | 43.078 | 729/5319 | 1.568 | 2.309 | -0.959 |
| 3 | 1765 | 0 | 0 | 43.982 | 29.993 | 399/1765 | 1765 | 0 | 0 | 45.219 | 30.371 | 349/1765 | 1.237 | 0.379 | -2.833 |
| 4 | 594 | 0 | 0 | 32.835 | 18.492 | 218/594 | 594 | 0 | 0 | 29.517 | 19.625 | 220/594 | -3.318 | 1.133 | 0.337 |
| 5+ | 168 | 0 | 1 | 30.259 | 10.904 | 81/167 | 168 | 0 | 1 | 29.897 | 16.287 | 63/167 | -0.362 | 5.383 | -10.778 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `mantald` /ˈmæn.təld/ · root 2 · `M AE N T AH L D` · fold 4 / 1471 peers · U 1.522 / 95.921 · B 1.086 / 96.873 · T -1.908 / 89.123 | `fiegrant` /ˈfaɪ.grənt/ · root 2 · `F AY G R AH N T` · fold 4 / 1471 peers · U 1.432 / 72.604 · B 1.061 / 78.042 · T -2.715 / 13.868 | -18.831 |
| 69212153/1 | `iteems` /əˈtʰi:mz/ · root 2 · `AH T IY M Z` · fold 2 / 1396 peers · U 1.166 / 6.877 · B 1.006 / 4.011 · T -2.461 / 39.183 | `ereats` /ˈɛ.ri:ts/ · root 2 · `EH R IY T S` · fold 1 / 1389 peers · U 1.273 / 64.579 · B 1.020 / 51.764 · T -2.085 / 80.778 | 47.752 |
| 69212153/2 | `kitife` /ˈkʰaɪ.tʰɪv/ · root 2 · `K AY T IH V` · fold 4 / 1376 peers · U 1.268 / 61.628 · B 1.013 / 26.599 · T -2.617 / 28.779 | `repame` /ˈri:ˌpʰeɪm/ · root 2 · `R IY P EY M` · fold 2 / 1396 peers · U 1.191 / 14.327 · B 1.027 / 64.327 · T -2.464 / 38.968 | 37.728 |
| 69212153/3 | `bunaying` /ˈbʌ.neɪ.ɪŋ/ · root 2 · `B AH N EY IH NG` · fold 0 / 1543 peers · U 1.344 / 66.623 · B 1.057 / 90.408 · T -2.858 / 12.443 | `vasiaing` /ˈvæʒ.ə.ɪŋ/ · root 2 · `V AE ZH AH IH NG` · fold 0 / 1543 peers · U 1.305 / 44.070 · B 1.034 / 54.569 · T -3.282 / 4.537 · rare `AH IH` | -35.839 |
| 101601885/0 | `insquocked` /ˌɪnˈskwɑkt/ · root 1 · `IH N S K W AA K T` · fold 0 / 1228 peers · U 1.416 / 35.423 · B 1.061 / 56.596 · T -2.312 / 38.844 | `insquocked` /ˌɪnˈskwɑkt/ · root 1 · `IH N S K W AA K T` · fold 0 / 1228 peers · U 1.416 / 35.423 · B 1.061 / 56.596 · T -2.312 / 38.844 | 0.000 |
| 101601885/1 | `gurnors` /ˈgɚ.nɚz/ · root 2 · `G ER N ER Z` · fold 1 / 1389 peers · U 1.255 / 51.188 · B 1.016 / 38.661 · T -2.537 / 32.541 | `gurjies` /ˈgɚ.dʒaɪz/ · root 2 · `G ER JH AY Z` · fold 0 / 1430 peers · U 1.122 / 0.979 · B 1.003 / 0.699 · T -2.996 / 10.909 | -37.962 |
| 101601885/2 | `eleturhornat` /ˈɛ.lə.tʰɚ.hɚ.nət/ · root 5 · `EH L AH T ER HH ER N AH T` · fold 1 / 571 peers · U 1.609 / 50.963 · B 1.051 / 12.609 · T -2.810 / 2.977 | `affidihaiten` /əˌfɪ.dəˈheɪ.tʰən/ · root 5 · `AH F IH D AH HH EY T AH N` · fold 4 / 556 peers · U 1.620 / 55.396 · B 1.137 / 75.719 · T -2.903 / 1.799 | 63.110 |
| 101601885/3 | `cowscranted` /ˈkʰəʊ.skrənt.ɪd/ · root 2 · `K OW S K R AH N T IH D` · fold 1 / 571 peers · U 1.717 / 89.492 · B 1.149 / 81.611 · T -2.036 / 60.245 | `mintranded` /ˈmɪn.tʰrənd.ɪd/ · root 2 · `M IH N T R AH N D IH D` · fold 2 / 578 peers · U 1.748 / 94.983 · B 1.131 / 70.934 · T -1.922 / 75.260 | -10.677 |
| 3921817393/0 | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/1 | `prebocatest` /ˌpʰri:ˈbɑ.keɪt.ɪst/ · root 2 · `P R IY B AA K EY T IH S T` · fold 3 / 329 peers · U 1.662 / 39.514 · B 1.125 / 45.897 · T -2.290 / 19.757 | `prehurthemest` /ˌpʰri:.hɚˈði:m.ɪst/ · root 2 · `P R IY HH ER DH IY M IH S T` · fold 0 / 353 peers · U 1.564 / 14.448 · B 1.057 / 7.649 · T -2.639 / 3.683 | -38.248 |
| 3921817393/2 | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/3 | `rownlist` /ˈraʊnˌlɪst/ · root 2 · `R AW N L IH S T` · fold 1 / 1429 peers · U 1.438 / 75.997 · B 1.039 / 46.256 · T -2.477 / 27.152 | `rowncist` /ˈraʊnˌsaɪst/ · root 2 · `R AW N S AY S T` · fold 1 / 1429 peers · U 1.398 / 57.873 · B 1.038 / 43.947 · T -2.642 / 16.935 | -2.309 |
| 3948943232/0 | `bashipive` /ˌbæˈʃɪp.ɪv/ · root 2 · `B AE SH IH P IH V` · fold 2 / 1367 peers · U 1.306 / 18.727 · B 1.019 / 12.729 · T -2.527 / 25.165 | `bisheedive` /bəˈʃi:d.ɪv/ · root 2 · `B AH SH IY D IH V` · fold 1 / 1429 peers · U 1.308 / 20.224 · B 1.018 / 10.987 · T -3.740 / 0.280 | -1.742 |
| 3948943232/1 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | 0.000 |
| 3948943232/2 | `snurcormic` /ˈsnɚ.kʰɚ.mɪk/ · root 3 · `S N ER K ER M IH K` · fold 1 / 1121 peers · U 1.431 / 42.551 · B 1.029 / 12.310 · T -3.388 / 0.446 | `brattiman` /ˈbræ.tʰə.mən/ · root 3 · `B R AE T AH M AH N` · fold 0 / 1228 peers · U 1.601 / 96.580 · B 1.111 / 97.557 · T -2.003 / 77.443 | 85.247 |
| 3948943232/3 | `pilotichorfig` /pʰɪ.lə.tʰəˈtʃɚ.fɪg/ · root 5 · `P IH L AH T AH CH ER F IH G` · fold 4 / 374 peers · U 1.671 / 43.048 · B 1.053 / 7.487 · T -3.083 / 0.535 | `divegaibebof` /ˈdɪ.və.geɪ.bi:.bəf/ · root 5 · `D IH V AH G EY B IY B AH F` · fold 4 / 374 peers · U 1.547 / 13.369 · B 1.058 / 9.358 · T -2.890 / 1.337 | 1.872 |
| 2089697863/0 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | 0.000 |
| 2089697863/1 | `cabricmonting` /ˈkʰæ.brək.mənt.ɪŋ/ · root 3 · `K AE B R AH K M AH N T IH NG` · fold 3 / 200 peers · U 1.838 / 76.500 · B 1.223 / 81.000 · T -2.435 / 7.500 | `balistrosting` /bɑ.ləˈstrʌst.ɪŋ/ · root 3 · `B AA L AH S T R AH S T IH NG` · fold 4 / 193 peers · U 1.897 / 94.301 · B 1.172 / 65.285 · T -1.697 / 95.337 | -15.715 |
| 2089697863/2 | `pidstoning` /ˈpʰɪd.stəʊn.ɪŋ/ · root 2 · `P IH D S T OW N IH NG` · fold 2 / 870 peers · U 1.559 / 66.092 · B 1.079 / 53.448 · T -2.520 / 13.333 | `destroling` /di:ˈstrəʊl.ɪŋ/ · root 2 · `D IY S T R OW L IH NG` · fold 0 / 880 peers · U 1.522 / 47.841 · B 1.100 / 75.000 · T -2.215 / 43.295 | 21.552 |
| 2089697863/3 | `rasheller` /ˈreɪˌʃɛl.ɚ/ · root 2 · `R EY SH EH L ER` · fold 0 / 1543 peers · U 1.228 / 10.434 · B 1.010 / 6.870 · T -3.169 / 5.703 | `ramaiter` /ˈreɪˌmeɪt.ɚ/ · root 2 · `R EY M EY T ER` · fold 0 / 1543 peers · U 1.262 / 22.489 · B 1.016 / 18.017 · T -2.702 / 18.665 | 11.147 |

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
| 3921817393/2636 | `itchos` /ˈɪtʃ.həʊz/ · root 2 · `IH CH HH OW Z` · fold 0 / 1430 peers · U 1.117 / 0.839 · B 1.002 / 0.070 · T -3.525 / 3.147 | `intors` /ˈɪn.tʰɚz/ · root 2 · `IH N T ER Z` · fold 1 / 1389 peers · U 1.293 / 73.578 · B 1.066 / 99.640 · T -1.469 / 100.000 | 99.570 | 0.064515 (different held-out models, folds 0 → 1) | Position 1 · `IH CH` 4/45888 → `IH N` 1425/45888 | Different winning attempts (before 6, after 3) · `engineDraws` (after), syllable 1, coda 1 before `tʃ`, after `n` · retry count changed · aspiration events differ |
| 101601885/5277 | `cabeher` /ˈkʰeɪb.hɚ/ · root 2 · `K EY B HH ER` · fold 3 / 1392 peers · U 1.205 / 20.833 · B 1.003 / 0.790 · T -4.483 / 0.287 | `thista` /ˈθɪ.stə/ · root 2 · `TH IH S T AH` · fold 3 / 1392 peers · U 1.398 / 97.989 · B 1.064 / 99.784 · T -2.898 / 13.218 | 98.994 | 0.061013 | Position 1 · `K EY` 64/45888 → `TH IH` 36/45888 | Different winning attempts (before 1, after 2) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `θ` · retry count changed · aspiration events differ |
| 2089697863/6918 | `acshoys` /ækˈʃɔɪz/ · root 2 · `AE K SH OY Z` · fold 2 / 1396 peers · U 1.106 / 0.645 · B 1.003 / 0.860 · T -3.490 / 2.149 · rare `SH OY` | `intors` /ˈɪn.tʰɚz/ · root 2 · `IH N T ER Z` · fold 1 / 1389 peers · U 1.293 / 73.578 · B 1.066 / 99.640 · T -1.469 / 100.000 | 98.780 | 0.062967 (different held-out models, folds 2 → 1) | Position 1 · `AE K` 139/45888 → `IH N` 1425/45888 | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed · aspiration events differ |
| 3948943232/9356 | `orschall` /ɔrsˈtʃæl/ · root 2 · `AO R S CH AE L` · fold 3 / 1578 peers · U 1.263 / 23.257 · B 1.005 / 1.331 · T -3.690 / 0.570 | `intren` /ˈɪn.trən/ · root 2 · `IH N T R AH N` · fold 2 / 1504 peers · U 1.424 / 92.354 · B 1.094 / 99.934 · T -1.771 / 97.074 | 98.603 | 0.089122 (different held-out models, folds 3 → 2) | Position 1 · `AO R` 132/45888 → `IH N` 1425/45888 | Different winning attempts (before 5, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɔ`, after `ɪ` · retry count changed · aspiration events differ |
| 69212153/7023 | `lageech` /ˈleɪˌgi:tʃ/ · root 2 · `L EY G IY CH` · fold 4 / 1376 peers · U 1.125 / 1.453 · B 1.003 / 1.526 · T -4.071 / 0.945 | `disas` /ˈdɪ.səz/ · root 2 · `D IH S AH Z` · fold 1 / 1389 peers · U 1.415 / 99.280 · B 1.069 / 99.784 · T -1.679 / 99.496 | 98.258 | 0.065211 (different held-out models, folds 4 → 1) | Position 1 · `L EY` 78/45888 → `D IH` 1369/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `d` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7266 | `inting` /ənˈtʰɪŋ/ · root 2 · `AH N T IH NG` · fold 3 / 1392 peers · U 1.271 / 63.937 · B 1.062 / 99.641 · T -1.551 / 99.928 | `onchede` /ˌɔnˈtʃi:d/ · root 2 · `AO N CH IY D` · fold 2 / 1396 peers · U 1.161 / 6.160 · B 1.003 / 0.501 · T -3.692 / 1.504 | -99.139 | -0.058867 (different held-out models, folds 3 → 2) | Position 1 · `AH N` 885/45888 → `AO N` 6/45888 | Different winning attempts (before 1, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɔ` · retry count changed · aspiration events differ |
| 3948943232/503 | `intay` /ˈɪnˌtʰeɪ/ · root 2 · `IH N T EY` · fold 2 / 976 peers · U 1.206 / 60.861 · B 1.045 / 99.590 · T -2.595 / 41.803 | `easway` /ˈi:zˌweɪ/ · root 2 · `IY Z W EY` · fold 4 / 920 peers · U 1.024 / 0.000 · B 1.001 / 0.761 · T -3.540 / 3.370 | -98.829 | -0.043929 (different held-out models, folds 2 → 4) | Position 1 · `IH N` 1425/45888 → `IY Z` 11/45888 | Different winning attempts (before 8, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `i:` · retry count changed · aspiration events differ |
| 3948943232/4743 | `intian` /ˈɪn.ʃən/ · root 2 · `IH N SH AH N` · fold 4 / 1376 peers · U 1.322 / 85.756 · B 1.068 / 99.855 · T -1.727 / 98.983 | `iguyud` /ˈɪg.jʊd/ · root 2 · `IH G Y UH D` · fold 4 / 1376 peers · U 1.106 / 0.581 · B 1.003 / 1.308 · T -3.436 / 3.488 | -98.547 | -0.065022 | Position 1 · `IH N` 1425/45888 → `IH G` 126/45888 | Same winning attempt 2 · `engineDraws` (after), syllable 1, coda 1 before `n`, after `g` |
| 3948943232/8993 | `ining` /ˈɪ.nɪŋ/ · root 2 · `IH N IH NG` · fold 1 / 998 peers · U 1.165 / 28.607 · B 1.037 / 98.246 · T -1.569 / 99.950 · dictionary pronunciation | `oiboid` /ˈɔɪ.bɔɪd/ · root 2 · `OY B OY D` · fold 3 / 1005 peers · U 1.056 / 0.398 · B 1.000 / 0.000 · T -4.361 / 0.896 | -98.246 | -0.036709 (different held-out models, folds 1 → 3) | Position 1 · `IH N` 1425/45888 → `OY B` 0/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɔɪ` · retry count changed |
| 2089697863/5892 | `cunninged` /ˈkʰʌˌnɪŋd/ · root 2 · `K AH N IH NG D` · fold 0 / 1543 peers · U 1.401 / 86.714 · B 1.071 / 98.185 · T -2.469 / 34.219 | `louchofed` /ˈlaʊˌtʃəʊft/ · root 2 · `L AW CH OW F T` · fold 0 / 1543 peers · U 1.164 / 1.555 · B 1.001 / 0.000 · T -3.811 / 0.907 | -98.185 | -0.069505 | Position 1 · `K AH` 1021/45888 → `L AW` 17/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `l` · retry count changed · aspiration events differ |

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/7671 | `wishemern` /ˈwɪ.ʃi:.mɚn/ · root 3 · `W IH SH IY M ER N` · fold 2 / 1367 peers · U 1.307 / 19.312 · B 1.009 / 1.683 · T -3.949 / 0.146 | `punnalan` /ˈpʰʌ.nə.lən/ · root 3 · `P AH N AH L AH N` · fold 4 / 1471 peers · U 1.614 / 99.796 · B 1.115 / 99.864 · T -2.265 / 48.199 | 98.182 | 0.106139 (different held-out models, folds 2 → 4) | Position 1 · `W IH` 233/45888 → `P AH` 239/45888 | Different winning attempts (before 6, after 0) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `p` · retry count changed · aspiration events differ |
| 3948943232/8923 | `adeempete` /əˈdi:m.pʰi:t/ · root 3 · `AH D IY M P IY T` · fold 3 / 1430 peers · U 1.259 / 7.273 · B 1.011 / 3.217 · T -3.419 / 1.748 | `indomen` /ˈɪn.də.mən/ · root 3 · `IH N D AH M AH N` · fold 2 / 1367 peers · U 1.495 / 93.563 · B 1.104 / 99.927 · T -1.859 / 94.001 | 96.710 | 0.092393 (different held-out models, folds 3 → 2) | Position 1 · `AH D` 96/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed · aspiration events differ |
| 69212153/6002 | `isibrell` /ˈɪ.səˌbrɛl/ · root 3 · `IH S AH B R EH L` · fold 4 / 1471 peers · U 1.245 / 4.555 · B 1.009 / 1.020 · T -2.960 / 6.526 | `innictian` /ˈɪˌnɪk.ʃən/ · root 3 · `IH N IH K SH AH N` · fold 4 / 1471 peers · U 1.400 / 59.007 · B 1.088 / 97.349 · T -1.758 / 96.805 | 96.329 | 0.079513 | Position 1 · `IH S` 26/45888 → `IH N` 1425/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `s`, after `n` |
| 101601885/7673 | `reberacreas` /ˌrɪˌbɛˈrɑ.kri:s/ · root 3 · `R IH B EH R AA K R IY S` · fold 4 / 556 peers · U 1.462 / 7.914 · B 1.033 / 2.158 · T -2.886 / 1.799 | `resundernan` /ˌrɪˈsʌn.dɚ.nən/ · root 3 · `R IH S AH N D ER N AH N` · fold 1 / 571 peers · U 1.846 / 99.475 · B 1.197 / 98.424 · T -2.259 / 29.247 | 96.266 | 0.163678 (different held-out models, folds 4 → 1) | Position 2 · `IH B` 85/45573 → `IH S` 1080/45573 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed · aspiration events differ |
| 2089697863/1685 | `doutody` /ˈdaʊˌtʰɔ.di:/ · root 3 · `D AW T AO D IY` · fold 4 / 1540 peers · U 1.221 / 10.195 · B 1.005 / 0.779 · T -4.087 / 0.195 | `rinnonure` /ˈrɪ.nə.nɚ/ · root 3 · `R IH N AH N ER` · fold 0 / 1543 peers · U 1.484 / 99.287 · B 1.066 / 96.630 · T -2.645 / 21.841 | 95.851 | 0.060884 (different held-out models, folds 4 → 0) | Position 1 · `D AW` 74/45888 → `R IH` 635/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `r` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/5212 | `canterman` /kʰənˈtʰɚ.mən/ · root 3 · `K AH N T ER M AH N` · fold 2 / 1236 peers · U 1.613 / 97.896 · B 1.131 / 99.595 · T -1.727 / 96.602 | `bijorsporn` /bəˈdʒɚ.spɚn/ · root 3 · `B AH JH ER S P ER N` · fold 1 / 1121 peers · U 1.404 / 30.330 · B 1.017 / 2.230 · T -3.753 / 0.089 | -97.365 | -0.114065 (different held-out models, folds 2 → 1) | Position 1 · `K AH` 1021/45888 → `B AH` 240/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `b` · retry count changed · aspiration events differ |
| 2089697863/9868 | `inaishon` /ˈɪˌneɪ.ʃən/ · root 3 · `IH N EY SH AH N` · fold 4 / 1540 peers · U 1.339 / 63.052 · B 1.069 / 97.727 · T -1.569 / 99.805 | `iffurehas` /ˌɪˈfɚ.həz/ · root 3 · `IH F ER HH AH Z` · fold 2 / 1504 peers · U 1.259 / 19.282 · B 1.007 / 1.995 · T -3.654 / 0.997 | -95.733 | -0.062545 (different held-out models, folds 4 → 2) | Position 1 · `IH N` 1425/45888 → `IH F` 21/45888 | Different winning attempts (before 9, after 1) · `engineDraws` (after), syllable 2, onset 1 before `n`, after `f` · hiatus events differ |
| 2089697863/1651 | `inaytial` /ɪˈneɪ.ʃəl/ · root 3 · `IH N EY SH AH L` · fold 3 / 1578 peers · U 1.328 / 57.541 · B 1.069 / 97.212 · T -1.888 / 91.762 | `izeamive` /ɪˈzɛ.mɪv/ · root 3 · `IH Z EH M IH V` · fold 3 / 1578 peers · U 1.186 / 3.676 · B 1.006 / 1.901 · T -3.952 / 0.317 | -95.311 | -0.062975 | Position 1 · `IH N` 1425/45888 → `IH Z` 3/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `z` |
| 69212153/1390 | `inizal` /ɪˈnɪ.zəl/ · root 3 · `IH N IH Z AH L` · fold 0 / 1543 peers · U 1.363 / 74.336 · B 1.071 / 98.185 · T -1.974 / 85.807 | `oteanerk` /əʊˈtʰeɪ.nɚk/ · root 3 · `OW T EY N ER K` · fold 0 / 1543 peers · U 1.188 / 3.500 · B 1.007 / 3.046 · T -3.572 / 1.879 | -95.139 | -0.064054 | Position 1 · `IH N` 1425/45888 → `OW T` 4/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · retry count changed · aspiration events differ |
| 101601885/6635 | `castifin` /ˈkʰæ.stə.fən/ · root 3 · `K AE S T AH F AH N` · fold 3 / 1203 peers · U 1.644 / 98.836 · B 1.116 / 98.587 · T -2.016 / 75.312 | `camefred` /ˈkʰæ.mi:ˌfrɛd/ · root 3 · `K AE M IY F R EH D` · fold 1 / 1121 peers · U 1.356 / 13.916 · B 1.019 / 3.657 · T -2.738 / 9.991 | -94.929 | -0.096736 (different held-out models, folds 3 → 1) | Position 2 · `AE S` 272/45573 → `AE M` 228/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `s`, after `m` |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/9037 | `urtorsaibip` /ɚ.tɔrˈseɪ.bɪp/ · root 4 · `ER T AO R S EY B IH P` · fold 0 / 880 peers · U 1.269 / 0.455 · B 1.011 / 0.227 · T -4.399 / 0.000 | `intorjishan` /ɪn.tɚˈdʒɪ.ʃən/ · root 4 · `IH N T ER JH IH SH AH N` · fold 0 / 880 peers · U 1.573 / 71.364 · B 1.164 / 99.432 · T -2.081 / 60.568 | 99.205 | 0.153499 | Position 1 · `ER T` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɚ`, after `ɪ` · retry count changed · boundary events differ · aspiration events differ |
| 2089697863/4395 | `omoleyetrith` /ˈʌ.məʊl.jə.trɪθ/ · root 4 · `AH M OW L Y AH T R IH TH` · fold 1 / 571 peers · U 1.450 / 7.356 · B 1.029 / 1.751 · T -3.115 / 1.051 | `intrellunal` /ən.tʰrəˈlʌ.nəl/ · root 4 · `AH N T R AH L AH N AH L` · fold 2 / 578 peers · U 1.796 / 99.135 · B 1.208 / 98.962 · T -2.070 / 52.941 | 97.211 | 0.178200 (different held-out models, folds 1 → 2) | Position 1 · `AH M` 71/45888 → `AH N` 885/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed · aspiration events differ |
| 3921817393/5656 | `unailsimerl` /ˈuˌneɪl.sɪ.mɚl/ · root 4 · `UW N EY L S IH M ER L` · fold 2 / 870 peers · U 1.369 / 5.517 · B 1.011 / 0.230 · T -4.359 / 0.000 | `unedicanan` /ˈunˌdɪ.kə.nən/ · root 4 · `UW N D IH K AH N AH N` · fold 0 / 880 peers · U 1.597 / 79.659 · B 1.144 / 97.273 · T -3.052 / 1.932 | 97.043 | 0.133811 (different held-out models, folds 2 → 0) | Position 2 · `N EY` 20/45573 → `N D` 388/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before absent, after `n` · boundary events differ · aspiration events differ |
| 3948943232/7778 | `valermajir` /ˈveɪ.lɚ.mə.dʒɪr/ · root 4 · `V EY L ER M AH JH IH R` · fold 4 / 906 peers · U 1.416 / 12.362 · B 1.023 / 1.545 · T -3.419 / 0.221 | `vashallishan` /ˈveɪ.ʃəˌlɪ.ʃən/ · root 4 · `V EY SH AH L IH SH AH N` · fold 2 / 870 peers · U 1.542 / 59.195 · B 1.142 / 95.862 · T -1.962 / 76.322 | 94.317 | 0.118861 (different held-out models, folds 4 → 2) | Position 2 · `EY L` 155/45573 → `EY SH` 17/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `l`, after `ʃ` |
| 2089697863/7341 | `atchermigro` /ˈæ.tʃɚ.mə.grəʊ/ · root 4 · `AE CH ER M AH G R OW` · fold 0 / 1228 peers · U 1.233 / 0.814 · B 1.013 / 1.384 · T -3.780 / 0.244 | `intursulor` /ˈɪn.tɚ.sə.lɚ/ · root 4 · `IH N T ER S AH L ER` · fold 4 / 1188 peers · U 1.513 / 76.936 · B 1.102 / 94.444 · T -2.126 / 57.744 | 93.060 | 0.088979 (different held-out models, folds 0 → 4) | Position 1 · `AE CH` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/2854 | `sulolizan` /ˈsʌ.lə.lɪ.zən/ · root 4 · `S AH L AH L IH Z AH N` · fold 4 / 906 peers · U 1.800 / 99.890 · B 1.157 / 98.124 · T -2.473 / 16.777 | `ponorkifide` /ˈpʰəʊ.nɚ.kə.faɪd/ · root 4 · `P OW N ER K AH F AY D` · fold 4 / 906 peers · U 1.468 / 26.600 · B 1.022 / 1.325 · T -2.693 / 6.402 | -96.799 | -0.134717 | Position 1 · `S AH` 528/45888 → `P OW` 110/45888 | Different winning attempts (before 7, after 1) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · aspiration events differ |
| 101601885/2314 | `ilointantant` /əˈlɔɪn.tən.tʰənt/ · root 4 · `AH L OY N T AH N T AH N T` · fold 2 / 347 peers · U 1.838 / 96.830 · B 1.217 / 96.254 · T -2.393 / 11.527 | `urpriswifild` /ˈɚ.pʰrɪʒ.wə.faɪld/ · root 4 · `ER P R IH ZH W AH F AY L D` · fold 0 / 353 peers · U 1.418 / 1.416 · B 1.016 / 0.000 · T -3.002 / 0.567 | -96.254 | -0.201366 (different held-out models, folds 2 → 0) | Position 1 · `AH L` 103/45888 → `ER P` 0/45888 | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɚ` · retry count changed · aspiration events differ |
| 2089697863/7247 | `iniluman` /ˈɪ.nɪˌlʌ.mən/ · root 4 · `IH N IH L AH M AH N` · fold 3 / 1203 peers · U 1.534 / 85.619 · B 1.117 / 98.670 · T -2.224 / 46.633 | `ilacaihac` /ˈɪ.ləˌkeɪ.hək/ · root 4 · `IH L AH K EY HH AH K` · fold 1 / 1121 peers · U 1.359 / 15.254 · B 1.019 / 3.925 · T -3.477 / 0.268 · rare `EY HH` | -94.745 | -0.097398 (different held-out models, folds 3 → 1) | Position 1 · `IH N` 1425/45888 → `IH L` 142/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `l` · hiatus events differ · aspiration events differ |
| 101601885/7260 | `ileluntian` /ˈɪ.li:.lən.ʃən/ · root 4 · `IH L IY L AH N SH AH N` · fold 4 / 906 peers · U 1.591 / 77.042 · B 1.149 / 97.130 · T -3.075 / 0.993 | `icurjorprat` /ˈɪ.kɚ.dʒɚ.prət/ · root 4 · `IH K ER JH ER P R AH T` · fold 4 / 906 peers · U 1.438 / 17.550 · B 1.026 / 2.649 · T -3.127 / 0.773 | -94.481 | -0.123324 | Position 1 · `IH L` 142/45888 → `IH K` 244/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `l`, after `k` · aspiration events differ |
| 3948943232/8058 | `dintinbozanting` /ˈdɪn.tʰənˌbəʊʒ.ənt.ɪŋ/ · root 4 · `D IH N T AH N B OW ZH AH N T IH NG` · fold 1 / 34 peers · U 1.976 / 61.765 · B 1.298 / 100.000 · T -2.311 / 14.706 | `dindecogranding` /ˈdɪnˌdɛ.kʰə.grænd.ɪŋ/ · root 4 · `D IH N D EH K AH G R AE N D IH NG` · fold 4 / 43 peers · U 1.748 / 13.953 · B 1.116 / 6.977 · T -2.216 / 23.256 | -93.023 | -0.182363 (different held-out models, folds 1 → 4) | Position 3 · `N T` 628/43486 → `N D` 673/43486 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `t`, after `d` · boundary events differ · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/8367 | `flininorladreaning` /ˈflɪ.nə.nɔr.lɑ.dri:n.ɪŋ/ · root 5 · `F L IH N AH N AO R L AA D R IY N IH NG` · fold 2 / 5 peers · U 1.850 / 0.000 · B 1.137 / 0.000 · T -2.926 / 0.000 | `prectagnilicaning` /ˌpʰrɛkˈtæg.nə.lɪ.kən.ɪŋ/ · root 5 · `P R EH K T AE G N AH L IH K AH N IH NG` · fold 2 / 5 peers · U 2.055 / 40.000 · B 1.333 / 100.000 · T -1.990 / 80.000 | 100.000 | 0.195770 | Position 1 · `F L` 354/45888 → `P R` 1002/45888 | Different winning attempts (before 0, after 10) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `p` · retry count changed · aspiration events differ |
| 101601885/6302 | `itatimminfel` /ə.tʰæ.tʰəˈmɪn.fɪl/ · root 5 · `AH T AE T AH M IH N F IH L` · fold 2 / 347 peers · U 1.661 / 40.346 · B 1.038 / 1.153 · T -2.636 / 2.305 | `ondurconinal` /ˈʌn.dɚˌkʰʌ.nə.nəl/ · root 5 · `AH N D ER K AH N AH N AH L` · fold 1 / 376 peers · U 1.867 / 95.745 · B 1.239 / 97.872 · T -2.123 / 36.436 | 96.720 | 0.201021 (different held-out models, folds 2 → 1) | Position 1 · `AH T` 78/45888 → `AH N` 885/45888 | Different winning attempts (before 6, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 2089697863/8565 | `iledivifimes` /əˌli:.dəˈvɪ.faɪmz/ · root 5 · `AH L IY D AH V IH F AY M Z` · fold 2 / 347 peers · U 1.484 / 3.170 · B 1.022 / 0.000 · T -3.527 / 0.000 | `isofonaysans` /əˌsʌ.fəˈneɪ.ʃənz/ · root 5 · `AH S AH F AH N EY SH AH N Z` · fold 2 / 347 peers · U 1.673 / 44.380 · B 1.211 / 93.948 · T -1.928 / 70.029 | 93.948 | 0.188568 | Position 1 · `AH L` 103/45888 → `AH S` 151/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `l`, after `s` |
| 101601885/2219 | `mitecofequate` /ˈmɪ.tʰɪ.kə.fi:.kʰweɪt/ · root 5 · `M IH T IH K AH F IY K W EY T` · fold 2 / 214 peers · U 1.619 / 8.879 · B 1.055 / 5.140 · T -2.572 / 4.206 | `rerennestolin` /ˈrɛ.rəˌnɛ.stə.lən/ · root 5 · `R EH R AH N EH S T AH L AH N` · fold 4 / 193 peers · U 2.031 / 100.000 · B 1.268 / 97.927 · T -2.271 / 23.316 | 92.787 | 0.212779 (different held-out models, folds 2 → 4) | Position 1 · `M IH` 453/45888 → `R EH` 400/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `r` · retry count changed · aspiration events differ |
| 3948943232/9674 | `keshannivivap` /ˈkʰɛs.hæˌnɪ.vaɪ.vəp/ · root 5 · `K EH S HH AE N IH V AY V AH P` · fold 0 / 210 peers · U 1.568 / 5.714 · B 1.027 / 0.952 · T -3.773 / 0.000 | `kensittititan` /ˈkʰɛn.səˌtʰɪ.tʰɪ.tʰən/ · root 5 · `K EH N S AH T IH T IH T AH N` · fold 4 / 193 peers · U 2.130 / 100.000 · B 1.240 / 91.710 · T -2.655 / 2.073 | 90.757 | 0.212148 (different held-out models, folds 0 → 4) | Position 2 · `EH S` 264/45573 → `EH N` 486/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `s`, after `n` · boundary events differ · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/566 | `bisabolandan` /ˈbɪ.sæ.bʌ.lən.dən/ · root 5 · `B IH S AE B AH L AH N D AH N` · fold 0 / 210 peers · U 1.937 / 94.286 · B 1.257 / 96.667 · T -2.490 / 7.619 | `palewansewas` /ˈpʰeɪ.li:ˌwɑn.si:.wəz/ · root 5 · `P EY L IY W AA N S IY W AH Z` · fold 4 / 193 peers · U 1.661 / 18.135 · B 1.032 / 0.000 · T -2.913 / 0.518 | -96.667 | -0.224800 (different held-out models, folds 0 → 4) | Position 1 · `B IH` 286/45888 → `P EY` 129/45888 | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `p` · retry count changed · aspiration events differ |
| 101601885/2012 | `dingintintermans` /ˈdɪŋ.gənˌtʰɪn.tɚ.mənz/ · root 5 · `D IH NG G AH N T IH N T ER M AH N Z` · fold 1 / 14 peers · U 2.138 / 100.000 · B 1.320 / 92.857 · T -1.915 / 64.286 | `palartevustrofs` /ˌpʰɑˈlɑr.ti:.və.strəfs/ · root 5 · `P AA L AA R T IY V AH S T R AH F S` · fold 0 / 8 peers · U 1.900 / 12.500 · B 1.065 / 0.000 · T -2.403 / 0.000 | -92.857 | -0.255229 (different held-out models, folds 1 → 0) | Position 1 · `D IH` 1369/45888 → `P AA` 284/45888 | Different winning attempts (before 10, after 8) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `p` · retry count changed · boundary events differ · aspiration events differ |
| 3921817393/5572 | `erelileasha` /ˈɛ.rə.lə.leɪ.ʃə/ · root 5 · `EH R AH L AH L EY SH AH` · fold 1 / 846 peers · U 1.561 / 67.612 · B 1.115 / 85.343 · T -2.915 / 2.955 | `anahoricho` /ˈæ.nə.hɔ.rə.tʃəʊ/ · root 5 · `AE N AH HH AO R AH CH OW` · fold 2 / 870 peers · U 1.301 / 0.920 · B 1.024 / 2.874 · T -3.402 / 0.690 | -82.469 | -0.091757 (different held-out models, folds 1 → 2) | Position 1 · `EH R` 108/45888 → `AE N` 241/45888 | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `æ` · hiatus events differ |
| 3948943232/1862 | `adevingoshan` /ˈeɪ.di:ˌvɪŋ.ɑ.ʃən/ · root 5 · `EY D IY V IH NG AA SH AH N` · fold 3 / 607 peers · U 1.404 / 1.977 · B 1.158 / 85.173 · T -3.336 / 0.659 · rare `NG AA` | `illitaineehes` /əˌlɪˈteɪ.ni:.həs/ · root 5 · `AH L IH T EY N IY HH AH S` · fold 3 / 607 peers · U 1.552 / 27.348 · B 1.039 / 4.613 · T -2.728 / 4.448 | -80.560 | -0.119279 | Position 1 · `EY D` 7/45888 → `AH L` 103/45888 | Different winning attempts (before 9, after 2) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed · aspiration events differ |
| 3921817393/6130 | `ishirruneman` /ˈɪ.ʃɪˌrʌ.ni:.mən/ · root 5 · `IH SH IH R AH N IY M AH N` · fold 1 / 571 peers · U 1.605 / 49.037 · B 1.146 / 80.560 · T -2.796 / 3.327 | `ituesiponip` /ˈɪˌtʰu.sə.pɑ.nɪp/ · root 5 · `IH T UW S AH P AA N IH P` · fold 0 / 546 peers · U 1.468 / 8.242 · B 1.024 / 0.733 · T -3.057 / 1.282 | -79.828 | -0.122415 (different held-out models, folds 1 → 0) | Position 1 · `IH SH` 7/45888 → `IH T` 14/45888 | Different winning attempts (before 12, after 0) · `engineDraws` (after), syllable 2, onset 1 before `ʃ`, after `t` · retry count changed · aspiration events differ |
