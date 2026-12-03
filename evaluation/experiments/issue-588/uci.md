# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `fitted-development` | `8a354d0f9e486063c353f65c3b909479bc1dbc5e` (clean) · source `931151a60cd73147d3ee5c225d51d43f7d2f247321e246c3aabd498797a7a365` | `92539b52e8faf50d54a3f4ecb6e69c4885b5ffcd062de4767742de2c1a5856bb` | `joint-rime-onset` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `sound-first-development` | `ed4c820b9243caab43d50e8a82d077ea512f52c4` (clean) · source `7b6886f7778137289226f366f4ef06e9128606b6058c68b3398079fca25f7933` | `db0004f9d09dc7755481a83f459a02c0ef16b59dd2ee3e47212b549b8092bb56` | `sound-first` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `451f4e5fab7285cc7f61f886391d6ac21ed042eb468e262790ea9e467a6c9862`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `4e16c41c26893d6fc3e61a350ed53000319fadccfe6647fa6a502306adbaa035`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 39121 | 39118 | 39120 | 39120/50000 | 0 | 0 | 20481 |
| Before root 1 | 10710 | 0 | 0 | 0 | 0/10710 | 0 | 0 | 0 |
| Before root 2 | 26554 | 26386 | 26383 | 26385 | 26385/26554 | 0 | 0 | 12978 |
| Before root 3 | 8769 | 8768 | 8768 | 8768 | 8768/8769 | 0 | 0 | 4720 |
| Before root 4 | 2969 | 2969 | 2969 | 2969 | 2969/2969 | 0 | 0 | 1936 |
| Before root 5+ | 998 | 998 | 998 | 998 | 998/998 | 0 | 0 | 847 |
| Seed 69212153 | 10000 | 7847 | 7846 | 7847 | 7847/10000 | 0 | 0 | 4136 |
| Seed 101601885 | 10000 | 7772 | 7772 | 7772 | 7772/10000 | 0 | 0 | 4074 |
| Seed 3921817393 | 10000 | 7810 | 7809 | 7810 | 7810/10000 | 0 | 0 | 4081 |
| Seed 3948943232 | 10000 | 7874 | 7874 | 7874 | 7874/10000 | 0 | 0 | 4135 |
| Seed 2089697863 | 10000 | 7818 | 7817 | 7817 | 7817/10000 | 0 | 0 | 4055 |

Showing 20 of 39121 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/0 | `mantald` /ˈmæn.təld/ | `fiegrant` /ˈfaɪ.grənt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `m`, after `f` · retry count changed · aspiration events differ |
| 69212153/1 | `iteems` /əˈtʰi:mz/ | `ereats` /ˈɛ.ri:ts/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ɛ` · retry count changed · aspiration events differ |
| 69212153/2 | `kitife` /ˈkʰaɪ.tʰɪv/ | `repame` /ˈri:ˌpʰeɪm/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `r` · retry count changed · aspiration events differ |
| 69212153/3 | `bunaying` /ˈbʌ.neɪ.ɪŋ/ | `vasiaing` /ˈvæʒ.ə.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `v` · retry count changed · hiatus events differ |
| 69212153/4 | `hanlim` /ˈhɑnˌlɪm/ | `hardeech` /ˈhɑrˌdi:tʃ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `n`, after `r` |
| 69212153/5 | `whishospid` /ˈwɪ.ʃɔ.spəd/ | `whilithmib` /ˈwɪ.ləð.məb/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `ʃ`, after `l` |
| 69212153/6 | `tieney` /ˈtʰaɪˌneɪ/ | `tieta` /ˈtʰaɪ.tə/ | spelling, IPA, projected phones | Same winning attempt 4 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `t` · aspiration events differ |
| 69212153/7 | `ithrast` /ˈɪ.θrəst/ | `icreans` /ˈɪ.kʰri:nz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `θ`, after `k` · aspiration events differ |
| 69212153/12 | `trihas` /ˈtʰrɪ.hɑz/ | `grilues` /ˈgrɪ.luz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 5, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `g` · retry count changed · aspiration events differ |
| 69212153/13 | `unnustraning` /ˌʌnˈnʌ.strən.ɪŋ/ | `unhaxterring` /ˌʌnˈhækˌstɛr.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `h` · retry count changed |
| 69212153/15 | `caspoin` /ˈkʰɑ.spɔɪn/ | `casmap` /ˈkʰɑz.məp/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before absent, after `z` |
| 69212153/16 | `finselange` /ˈfɪn.sɪ.ləndʒ/ | `filkejont` /ˈfɪlˌkʰi:.dʒənt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, coda 1 before `n`, after `l` · retry count changed · aspiration events differ |
| 69212153/17 | `stroldols` /ˈstrʌl.dɔlz/ | `spridrans` /ˈspraɪ.drənz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 2 before `t`, after `p` · retry count changed |
| 69212153/18 | `coumlist` /ˈkʰaʊmˌlɪst/ | `cowntamp` /ˈkʰaʊnˌtʰæmp/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `m`, after `n` · aspiration events differ |
| 69212153/20 | `breanerden` /ˈbri:.nɚ.dən/ | `breadepir` /ˈbri:.di:.pɪr/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `d` · aspiration events differ |
| 69212153/22 | `ceefshaing` /ˈsi:f.ʃə.ɪŋ/ | `pundowing` /ˈpʰʌnˌdaʊ.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `p` · retry count changed · hiatus events differ · aspiration events differ |
| 69212153/23 | `dadeses` /ˈdɑˌdi:z.ɪz/ | `vedeeves` /ˈvɛ.di:vz/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `v` · retry count changed · aspiration events differ |
| 69212153/24 | `fickivic` /ˈfɪ.kə.vɪk/ | `fireter` /ˈfɪ.ri:.tɪr/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `k`, after absent · boundary events differ · aspiration events differ |
| 69212153/25 | `docave` /ˈdɑ.kəv/ | `salling` /səˈlɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `s` · retry count changed · aspiration events differ |
| 69212153/26 | `nafstaying` /nəfˈsteɪ.ɪŋ/ | `pimpraing` /ˈpʰɪm.prə.ɪŋ/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `n`, after `p` · retry count changed · hiatus events differ · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 281309 adjacent tokens and after had 281175. Repeats count at every position within a word.

1013 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `R AH` | 2264 | 2873 | +609 | 80.481 | 102.178 |
| `P R` | 1609 | 2033 | +424 | 57.197 | 72.304 |
| `R IY` | 1947 | 2368 | +421 | 69.212 | 84.218 |
| `S T` | 5333 | 5684 | +351 | 189.578 | 202.152 |
| `K R` | 925 | 1247 | +322 | 32.882 | 44.350 |
| `N D` | 2639 | 2198 | -441 | 93.811 | 78.172 |
| `SH AH` | 2508 | 2073 | -435 | 89.155 | 73.726 |
| `IH NG` | 5639 | 5290 | -349 | 200.456 | 188.139 |
| `ER ZH` | 348 | 31 | -317 | 12.371 | 1.103 |
| `NG AH` | 266 | 24 | -242 | 9.456 | 0.854 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 4 | 49.569 | 40.359 | 7931/49996 | 50000 | 0 | 2 | 49.897 | 40.707 | 8015/49998 | 0.328 | 0.348 | 0.167 |
| 1 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | 0.000 | 0.000 | 0.000 |
| 2 | 26554 | 0 | 0 | 50.680 | 40.767 | 3785/26554 | 26554 | 0 | 0 | 52.464 | 42.339 | 3661/26554 | 1.783 | 1.573 | -0.467 |
| 3 | 8769 | 0 | 0 | 43.622 | 29.882 | 2006/8769 | 8769 | 0 | 0 | 41.250 | 27.038 | 2163/8769 | -2.372 | -2.844 | 1.790 |
| 4 | 2969 | 0 | 0 | 32.846 | 17.628 | 1114/2969 | 2969 | 0 | 0 | 31.500 | 17.143 | 1145/2969 | -1.346 | -0.485 | 1.044 |
| 5+ | 998 | 0 | 4 | 25.000 | 10.893 | 482/994 | 998 | 0 | 2 | 24.082 | 9.632 | 502/996 | -0.918 | -1.260 | 1.911 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 15.461 | 20991/49996 (41.99%) | 2141/50000 (4.28%) | 3364/50000 (6.73%) | 1967/50000 (3.93%) | 0.98% to 1.45% (mean 1.18%) per seed | 1.31% to 1.72% (mean 1.43%) per seed |
| Pooled | after | 21.185 | 17487/49998 (34.98%) | 1312/50000 (2.62%) | 3538/50000 (7.08%) | 2006/50000 (4.01%) | 0.93% to 1.35% (mean 1.11%) per seed | 1.26% to 1.67% (mean 1.41%) per seed |
| Seed 69212153 | before | 15.000 | 4247/9999 (42.47%) | 414/10000 (4.14%) | 679/10000 (6.79%) | 395/10000 (3.95%) | 145/10000 (1.45%) | 172/10000 (1.72%) |
| Seed 69212153 | after | 21.204 | 3506/10000 (35.06%) | 254/10000 (2.54%) | 717/10000 (7.17%) | 398/10000 (3.98%) | 135/10000 (1.35%) | 167/10000 (1.67%) |
| Seed 101601885 | before | 15.100 | 4232/9998 (42.33%) | 450/10000 (4.50%) | 666/10000 (6.66%) | 371/10000 (3.71%) | 114/10000 (1.14%) | 135/10000 (1.35%) |
| Seed 101601885 | after | 20.780 | 3543/10000 (35.43%) | 282/10000 (2.82%) | 688/10000 (6.88%) | 379/10000 (3.79%) | 102/10000 (1.02%) | 139/10000 (1.39%) |
| Seed 3921817393 | before | 15.976 | 4135/10000 (41.35%) | 424/10000 (4.24%) | 688/10000 (6.88%) | 414/10000 (4.14%) | 111/10000 (1.11%) | 141/10000 (1.41%) |
| Seed 3921817393 | after | 21.105 | 3523/10000 (35.23%) | 266/10000 (2.66%) | 699/10000 (6.99%) | 428/10000 (4.28%) | 109/10000 (1.09%) | 126/10000 (1.26%) |
| Seed 3948943232 | before | 15.495 | 4183/10000 (41.83%) | 429/10000 (4.29%) | 664/10000 (6.64%) | 403/10000 (4.03%) | 120/10000 (1.20%) | 131/10000 (1.31%) |
| Seed 3948943232 | after | 21.730 | 3423/9999 (34.23%) | 245/10000 (2.45%) | 714/10000 (7.14%) | 413/10000 (4.13%) | 116/10000 (1.16%) | 140/10000 (1.40%) |
| Seed 2089697863 | before | 15.682 | 4194/9999 (41.94%) | 424/10000 (4.24%) | 667/10000 (6.67%) | 384/10000 (3.84%) | 98/10000 (0.98%) | 134/10000 (1.34%) |
| Seed 2089697863 | after | 21.063 | 3492/9999 (34.92%) | 265/10000 (2.65%) | 720/10000 (7.20%) | 388/10000 (3.88%) | 93/10000 (0.93%) | 131/10000 (1.31%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 15.000 to 15.976 (mean 15.451) | 20.780 to 21.730 (mean 21.176) | 5.129 to 6.235 (mean 5.726) | 5.723 |
| T < 10 | 41.35% to 42.47% (mean 41.99%) | 34.23% to 35.43% (mean 34.98%) | -7.60 to -6.12 (mean -7.01) | -7.01 |
| Rare pair | 4.14% to 4.50% (mean 4.28%) | 2.45% to 2.82% (mean 2.62%) | -1.84 to -1.58 (mean -1.66) | -1.66 |
| Dictionary pronunciation | 6.64% to 6.88% (mean 6.73%) | 6.88% to 7.20% (mean 7.08%) | +0.11 to +0.53 (mean +0.35) | +0.35 |
| Dictionary spelling | 3.71% to 4.14% (mean 3.93%) | 3.79% to 4.28% (mean 4.01%) | +0.03 to +0.14 (mean +0.08) | +0.08 |
| Duplicate spelling | 0.98% to 1.45% (mean 1.18%) | 0.93% to 1.35% (mean 1.11%) | -0.12 to -0.02 (mean -0.07) | — |
| Duplicate IPA | 1.31% to 1.72% (mean 1.43%) | 1.26% to 1.67% (mean 1.41%) | -0.15 to +0.09 (mean -0.02) | — |

209 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `NG AH` | 4 | 266 | 24 |
| before | `AH IH` | 1 | 201 | 170 |
| before | `ZH M` | 1 | 146 | 4 |
| before | `L L` | 3 | 89 | 85 |
| before | `NG EY` | 1 | 73 | 2 |
| before | `NG IY` | 3 | 72 | 4 |
| before | `UH N` | 4 | 71 | 55 |
| before | `AH ER` | 0 | 61 | 83 |
| before | `ZH IY` | 4 | 56 | 4 |
| before | `ZH EY` | 0 | 54 | 2 |
| after | `AH IH` | 1 | 201 | 170 |
| after | `L L` | 3 | 89 | 85 |
| after | `AH ER` | 0 | 61 | 83 |
| after | `AH AH` | 0 | 19 | 68 |
| after | `UH N` | 4 | 71 | 55 |
| after | `AA IH` | 0 | 29 | 35 |
| after | `EH HH` | 0 | 50 | 25 |
| after | `IH IH` | 0 | 33 | 24 |
| after | `NG AH` | 4 | 266 | 24 |
| after | `AH EY` | 1 | 0 | 21 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 0.000 | 9999 | 0.000 | 9999 |
| 101601885 | 0.000 | 9998 | 0.000 | 9998 |
| 3921817393 | 0.000 | 10000 | 0.000 | 10000 |
| 3948943232 | 0.000 | 9999 | 0.000 | 9999 |
| 2089697863 | 0.000 | 9999 | 0.000 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | -0.378 to 1.325 (5 seeds) | -0.257 to 1.257 (5 seeds) | -0.418 to 0.797 (5 seeds) |
| 1 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 2 | 0.759 to 2.931 (5 seeds) | 1.034 to 2.309 (5 seeds) | -0.959 to 0.132 (5 seeds) |
| 3 | -5.165 to -0.073 (5 seeds) | -4.041 to -0.615 (5 seeds) | -0.057 to 3.364 (5 seeds) |
| 4 | -4.816 to 2.797 (5 seeds) | -1.888 to 2.436 (5 seeds) | -1.408 to 1.958 (5 seeds) |
| 5+ | -8.040 to 3.667 (5 seeds) | -1.985 to 0.860 (5 seeds) | -1.198 to 5.315 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 49.734 | 40.543 | 1585/9999 | 10000 | 0 | 0 | 50.000 | 40.672 | 1585/10000 | 0.266 | 0.129 | -0.002 |
| 1 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | 0.000 | 0.000 | 0.000 |
| 2 | 5337 | 0 | 0 | 51.049 | 41.304 | 784/5337 | 5337 | 0 | 0 | 52.617 | 42.338 | 738/5337 | 1.568 | 1.034 | -0.862 |
| 3 | 1729 | 0 | 0 | 42.500 | 29.630 | 393/1729 | 1729 | 0 | 0 | 42.427 | 27.011 | 420/1729 | -0.073 | -2.618 | 1.562 |
| 4 | 616 | 0 | 0 | 35.077 | 19.197 | 212/616 | 616 | 0 | 0 | 32.565 | 17.856 | 220/616 | -2.512 | -1.341 | 1.299 |
| 5+ | 198 | 0 | 1 | 25.000 | 10.638 | 94/197 | 198 | 0 | 0 | 21.464 | 8.653 | 105/198 | -3.536 | -1.985 | 5.315 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 49.067 | 39.984 | 1584/9998 | 10000 | 0 | 0 | 48.689 | 40.408 | 1664/10000 | -0.378 | 0.424 | 0.797 |
| 1 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | 0.000 | 0.000 | 0.000 |
| 2 | 5298 | 0 | 0 | 51.050 | 40.316 | 757/5298 | 5298 | 0 | 0 | 51.810 | 42.046 | 764/5298 | 0.759 | 1.730 | 0.132 |
| 3 | 1724 | 0 | 0 | 41.849 | 28.756 | 412/1724 | 1724 | 0 | 0 | 38.325 | 26.039 | 470/1724 | -3.524 | -2.717 | 3.364 |
| 4 | 578 | 0 | 0 | 30.894 | 19.994 | 204/578 | 578 | 0 | 0 | 33.691 | 18.106 | 215/578 | 2.797 | -1.888 | 1.903 |
| 5+ | 205 | 0 | 2 | 24.924 | 11.854 | 98/203 | 205 | 0 | 0 | 24.747 | 10.230 | 102/205 | -0.177 | -1.624 | 1.480 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 49.797 | 40.710 | 1598/10000 | 10000 | 0 | 0 | 50.227 | 40.454 | 1632/10000 | 0.430 | -0.257 | 0.340 |
| 1 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | 0.000 | 0.000 | 0.000 |
| 2 | 5241 | 0 | 0 | 50.890 | 40.789 | 706/5241 | 5241 | 0 | 0 | 53.000 | 42.012 | 712/5241 | 2.110 | 1.224 | 0.114 |
| 3 | 1792 | 0 | 0 | 45.472 | 31.860 | 399/1792 | 1792 | 0 | 0 | 42.893 | 27.857 | 415/1792 | -2.578 | -4.003 | 0.893 |
| 4 | 613 | 0 | 0 | 32.011 | 15.076 | 257/613 | 613 | 0 | 0 | 31.609 | 13.636 | 269/613 | -0.402 | -1.439 | 1.958 |
| 5+ | 209 | 0 | 0 | 27.540 | 11.170 | 103/209 | 209 | 0 | 0 | 19.500 | 10.695 | 103/209 | -8.040 | -0.475 | 0.000 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 50.000 | 39.892 | 1593/10000 | 10000 | 0 | 1 | 51.325 | 41.149 | 1551/9999 | 1.325 | 1.257 | -0.418 |
| 1 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | 0.000 | 0.000 | 0.000 |
| 2 | 5359 | 0 | 0 | 50.681 | 40.605 | 758/5359 | 5359 | 0 | 0 | 53.613 | 42.515 | 718/5359 | 2.931 | 1.910 | -0.746 |
| 3 | 1759 | 0 | 0 | 43.750 | 29.072 | 403/1759 | 1759 | 0 | 0 | 43.641 | 28.456 | 402/1759 | -0.109 | -0.615 | -0.057 |
| 4 | 568 | 0 | 0 | 35.323 | 15.712 | 223/568 | 568 | 0 | 0 | 30.507 | 18.148 | 215/568 | -4.816 | 2.436 | -1.408 |
| 5+ | 218 | 0 | 0 | 21.467 | 10.826 | 106/218 | 218 | 0 | 1 | 25.134 | 9.422 | 113/217 | 3.667 | -1.403 | 3.450 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 49.259 | 40.749 | 1571/9999 | 10000 | 0 | 1 | 49.385 | 40.843 | 1583/9999 | 0.127 | 0.094 | 0.120 |
| 1 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | 0.000 | 0.000 | 0.000 |
| 2 | 5319 | 0 | 0 | 50.035 | 40.769 | 780/5319 | 5319 | 0 | 0 | 51.603 | 43.078 | 729/5319 | 1.568 | 2.309 | -0.959 |
| 3 | 1765 | 0 | 0 | 43.982 | 29.993 | 399/1765 | 1765 | 0 | 0 | 38.817 | 25.952 | 456/1765 | -5.165 | -4.041 | 3.229 |
| 4 | 594 | 0 | 0 | 32.835 | 18.492 | 218/594 | 594 | 0 | 0 | 28.775 | 18.653 | 226/594 | -4.059 | 0.160 | 1.347 |
| 5+ | 168 | 0 | 1 | 30.259 | 10.904 | 81/167 | 168 | 0 | 1 | 24.332 | 11.765 | 79/167 | -5.928 | 0.860 | -1.198 |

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
| 101601885/2 | `eleturhornat` /ˈɛ.lə.tʰɚ.hɚ.nət/ · root 5 · `EH L AH T ER HH ER N AH T` · fold 1 / 571 peers · U 1.609 / 50.963 · B 1.051 / 12.609 · T -2.810 / 2.977 | `afidehaylit` /əˈfaɪ.di:ˌheɪ.lət/ · root 5 · `AH F AY D IY HH EY L AH T` · fold 2 / 578 peers · U 1.464 / 10.554 · B 1.029 / 2.941 · T -2.625 / 7.266 | -9.668 |
| 101601885/3 | `cowscranted` /ˈkʰəʊ.skrənt.ɪd/ · root 2 · `K OW S K R AH N T IH D` · fold 1 / 571 peers · U 1.717 / 89.492 · B 1.149 / 81.611 · T -2.036 / 60.245 | `mintranded` /ˈmɪn.tʰrənd.ɪd/ · root 2 · `M IH N T R AH N D IH D` · fold 2 / 578 peers · U 1.748 / 94.983 · B 1.131 / 70.934 · T -1.922 / 75.260 | -10.677 |
| 3921817393/0 | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/1 | `prebocatest` /ˌpʰri:ˈbɑ.keɪt.ɪst/ · root 2 · `P R IY B AA K EY T IH S T` · fold 3 / 329 peers · U 1.662 / 39.514 · B 1.125 / 45.897 · T -2.290 / 19.757 | `prehurthemest` /ˌpʰri:.hɚˈði:m.ɪst/ · root 2 · `P R IY HH ER DH IY M IH S T` · fold 0 / 353 peers · U 1.564 / 14.448 · B 1.057 / 7.649 · T -2.639 / 3.683 | -38.248 |
| 3921817393/2 | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/3 | `rownlist` /ˈraʊnˌlɪst/ · root 2 · `R AW N L IH S T` · fold 1 / 1429 peers · U 1.438 / 75.997 · B 1.039 / 46.256 · T -2.477 / 27.152 | `rowncist` /ˈraʊnˌsaɪst/ · root 2 · `R AW N S AY S T` · fold 1 / 1429 peers · U 1.398 / 57.873 · B 1.038 / 43.947 · T -2.642 / 16.935 | -2.309 |
| 3948943232/0 | `bashipive` /ˌbæˈʃɪp.ɪv/ · root 2 · `B AE SH IH P IH V` · fold 2 / 1367 peers · U 1.306 / 18.727 · B 1.019 / 12.729 · T -2.527 / 25.165 | `bisheedive` /bəˈʃi:d.ɪv/ · root 2 · `B AH SH IY D IH V` · fold 1 / 1429 peers · U 1.308 / 20.224 · B 1.018 / 10.987 · T -3.740 / 0.280 | -1.742 |
| 3948943232/1 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | 0.000 |
| 3948943232/2 | `snurcormic` /ˈsnɚ.kʰɚ.mɪk/ · root 3 · `S N ER K ER M IH K` · fold 1 / 1121 peers · U 1.431 / 42.551 · B 1.029 / 12.310 · T -3.388 / 0.446 | `brattimes` /ˈbræ.tʰə.mɪs/ · root 3 · `B R AE T AH M IH S` · fold 1 / 1121 peers · U 1.558 / 88.849 · B 1.055 / 48.439 · T -2.327 / 35.772 | 36.128 |
| 3948943232/3 | `pilotichorfig` /pʰɪ.lə.tʰəˈtʃɚ.fɪg/ · root 5 · `P IH L AH T AH CH ER F IH G` · fold 4 / 374 peers · U 1.671 / 43.048 · B 1.053 / 7.487 · T -3.083 / 0.535 | `dizifiebidit` /ˈdɪ.zə.fi:.baɪ.dɪt/ · root 5 · `D IH Z AH F IY B AY D IH T` · fold 3 / 329 peers · U 1.617 / 24.316 · B 1.055 / 7.903 · T -3.243 / 0.608 | 0.416 |
| 2089697863/0 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | 0.000 |
| 2089697863/1 | `cabricmonting` /ˈkʰæ.brək.mənt.ɪŋ/ · root 3 · `K AE B R AH K M AH N T IH NG` · fold 3 / 200 peers · U 1.838 / 76.500 · B 1.223 / 81.000 · T -2.435 / 7.500 | `gerascrinding` /ˈgɛ.rə.skraɪnd.ɪŋ/ · root 3 · `G EH R AH S K R AY N D IH NG` · fold 0 / 210 peers · U 1.699 / 28.571 · B 1.092 / 20.476 · T -2.180 / 30.000 | -60.524 |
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
| 101601885/7673 | `reberacreas` /ˌrɪˌbɛˈrɑ.kri:s/ · root 3 · `R IH B EH R AA K R IY S` · fold 4 / 556 peers · U 1.462 / 7.914 · B 1.033 / 2.158 · T -2.886 / 1.799 | `resundernan` /ˌrɪˈsʌn.dɚ.nən/ · root 3 · `R IH S AH N D ER N AH N` · fold 1 / 571 peers · U 1.846 / 99.475 · B 1.197 / 98.424 · T -2.259 / 29.247 | 96.266 | 0.163678 (different held-out models, folds 4 → 1) | Position 2 · `IH B` 85/45573 → `IH S` 1080/45573 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `s` · retry count changed · aspiration events differ |
| 3948943232/2383 | `shoutibmon` /ˈʃaʊ.tʰəbˌmɔn/ · root 3 · `SH AW T AH B M AO N` · fold 0 / 1228 peers · U 1.339 / 11.726 · B 1.019 / 3.909 · T -3.717 / 0.244 | `sanninsan` /ˈsæ.nən.sən/ · root 3 · `S AE N AH N S AH N` · fold 2 / 1236 peers · U 1.705 / 99.919 · B 1.123 / 99.272 · T -2.202 / 48.706 | 95.363 | 0.103984 (different held-out models, folds 0 → 2) | Position 1 · `SH AW` 8/45888 → `S AE` 187/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, onset 1 before `ʃ`, after `s` · retry count changed · aspiration events differ |
| 3948943232/4453 | `ordevip` /ˈɑr.di:.vɪp/ · root 3 · `AA R D IY V IH P` · fold 2 / 1367 peers · U 1.277 / 9.802 · B 1.012 / 3.146 · T -2.900 / 7.096 | `odralan` /ˈɑ.drə.lən/ · root 3 · `AA D R AH L AH N` · fold 3 / 1430 peers · U 1.459 / 83.217 · B 1.093 / 98.392 · T -2.691 / 15.664 | 95.246 | 0.080815 (different held-out models, folds 2 → 3) | Position 1 · `AA R` 164/45888 → `AA D` 23/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `r`, after absent |
| 101601885/1665 | `bloriewame` /ˈblɔ.ri:ˌweɪm/ · root 3 · `B L AO R IY W EY M` · fold 3 / 1203 peers · U 1.250 / 0.831 · B 1.020 / 2.909 · T -2.990 / 2.660 | `blodalon` /ˈblɔ.də.lən/ · root 3 · `B L AO D AH L AH N` · fold 1 / 1121 peers · U 1.535 / 85.370 · B 1.113 / 97.324 · T -2.483 / 22.123 | 94.414 | 0.093699 (different held-out models, folds 3 → 1) | Position 3 · `AO R` 257/43486 → `AO D` 32/43486 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `r`, after `d` |
| 3948943232/5296 | `hirowfout` /hɪˈrəʊ.faʊt/ · root 3 · `HH IH R OW F AW T` · fold 4 / 1471 peers · U 1.346 / 34.534 · B 1.011 / 2.311 · T -3.136 / 3.943 | `dicelat` /dɪˈsɜ.lət/ · root 3 · `D IH S ER L AH T` · fold 1 / 1429 peers · U 1.598 / 99.790 · B 1.083 / 96.081 · T -2.710 / 13.926 | 93.770 | 0.072082 (different held-out models, folds 4 → 1) | Position 1 · `HH IH` 136/45888 → `D IH` 1369/45888 | Different winning attempts (before 6, after 1) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/5212 | `canterman` /kʰənˈtʰɚ.mən/ · root 3 · `K AH N T ER M AH N` · fold 2 / 1236 peers · U 1.613 / 97.896 · B 1.131 / 99.595 · T -1.727 / 96.602 | `bijorspet` /bəˈdʒɚˌspɛt/ · root 3 · `B AH JH ER S P EH T` · fold 3 / 1203 peers · U 1.407 / 32.170 · B 1.016 / 1.330 · T -3.467 / 0.582 | -98.265 | -0.114781 (different held-out models, folds 2 → 3) | Position 1 · `K AH` 1021/45888 → `B AH` 240/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `b` · retry count changed · aspiration events differ |
| 3921817393/3209 | `innimals` /ɪˈnɪ.məlz/ · root 3 · `IH N IH M AH L Z` · fold 0 / 1435 peers · U 1.436 / 73.868 · B 1.087 / 97.770 · T -2.039 / 77.561 | `ovowcaps` /ˈɔ.vəʊˌkʰɑps/ · root 3 · `AO V OW K AA P S` · fold 1 / 1429 peers · U 1.173 / 0.280 · B 1.006 / 0.350 · T -3.258 / 2.239 · rare `AO V` | -97.420 | -0.081597 (different held-out models, folds 0 → 1) | Position 1 · `IH N` 1425/45888 → `AO V` 0/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ə` · retry count changed · aspiration events differ |
| 2089697863/1651 | `inaytial` /ɪˈneɪ.ʃəl/ · root 3 · `IH N EY SH AH L` · fold 3 / 1578 peers · U 1.328 / 57.541 · B 1.069 / 97.212 · T -1.888 / 91.762 | `itiefeas` /ɪˈʃɜ.fi:z/ · root 3 · `IH SH ER F IY Z` · fold 1 / 1541 peers · U 1.187 / 2.661 · B 1.005 / 0.519 · T -3.678 / 0.519 | -96.693 | -0.064277 (different held-out models, folds 3 → 1) | Position 1 · `IH N` 1425/45888 → `IH SH` 7/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `ʃ` |
| 2089697863/9868 | `inaishon` /ˈɪˌneɪ.ʃən/ · root 3 · `IH N EY SH AH N` · fold 4 / 1540 peers · U 1.339 / 63.052 · B 1.069 / 97.727 · T -1.569 / 99.805 | `ahaineet` /ˈæ.heɪ.ni:t/ · root 3 · `AE HH EY N IY T` · fold 2 / 1504 peers · U 1.203 / 5.186 · B 1.005 / 1.130 · T -4.482 / 0.066 · rare `AE HH` | -96.597 | -0.063808 (different held-out models, folds 4 → 2) | Position 1 · `IH N` 1425/45888 → `AE HH` 0/45888 | Different winning attempts (before 9, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · hiatus events differ |
| 3921817393/5502 | `rintinsiant` /rɪnˈtʰɪn.ʃənt/ · root 3 · `R IH N T IH N SH AH N T` · fold 1 / 571 peers · U 1.823 / 99.124 · B 1.186 / 97.198 · T -2.133 / 46.585 | `batloonlind` /bətˈlunˌlaɪnd/ · root 3 · `B AH T L UW N L AY N D` · fold 4 / 556 peers · U 1.544 / 27.878 · B 1.026 / 0.899 · T -2.799 / 2.698 | -96.299 | -0.159489 (different held-out models, folds 1 → 4) | Position 1 · `R IH` 635/45888 → `B AH` 240/45888 | Different winning attempts (before 3, after 5) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `b` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3921817393/5656 | `unailsimerl` /ˈuˌneɪl.sɪ.mɚl/ · root 4 · `UW N EY L S IH M ER L` · fold 2 / 870 peers · U 1.369 / 5.517 · B 1.011 / 0.230 · T -4.359 / 0.000 | `umepelanan` /ˈumˌpɛ.lə.nən/ · root 4 · `UW M P EH L AH N AH N` · fold 3 / 889 peers · U 1.539 / 53.993 · B 1.140 / 95.388 · T -3.626 / 0.337 | 95.158 | 0.129521 (different held-out models, folds 2 → 3) | Position 1 · `UW N` 0/45888 → `UW M` 1/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before absent, after `m` · boundary events differ · aspiration events differ |
| 69212153/8311 | `plidijowhur` /pʰlaɪ.dəˈdʒəʊ.hʊr/ · root 4 · `P L AY D AH JH OW HH UH R` · fold 4 / 556 peers · U 1.325 / 0.180 · B 1.019 / 0.360 · T -3.607 / 0.000 | `pralesaishan` /pʰrəˈli:.seɪ.ʃən/ · root 4 · `P R AH L IY S EY SH AH N` · fold 4 / 556 peers · U 1.631 / 58.993 · B 1.180 / 95.324 · T -2.043 / 56.475 | 94.964 | 0.161090 | Position 1 · `P L` 265/45888 → `P R` 1002/45888 | Different winning attempts (before 4, after 1) · `engineDraws` (after), syllable 1, onset 2 before `l`, after `r` · retry count changed · aspiration events differ |
| 3921817393/3349 | `owlowmitag` /ˈəʊ.ləʊˌmɪ.tʰæg/ · root 4 · `OW L OW M IH T AE G` · fold 2 / 1236 peers · U 1.266 / 1.780 · B 1.011 / 0.566 · T -3.492 / 0.728 | `irretisen` /ˈɪˌrɛ.tə.sən/ · root 4 · `IH R EH T AH S AH N` · fold 2 / 1236 peers · U 1.624 / 98.463 · B 1.101 / 94.013 · T -2.548 / 17.476 | 93.447 | 0.089152 | Position 1 · `OW L` 15/45888 → `IH R` 102/45888 | Different winning attempts (before 6, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɪ` · retry count changed · aspiration events differ |
| 2089697863/7341 | `atchermigro` /ˈæ.tʃɚ.mə.grəʊ/ · root 4 · `AE CH ER M AH G R OW` · fold 0 / 1228 peers · U 1.233 / 0.814 · B 1.013 / 1.384 · T -3.780 / 0.244 | `interulor` /ˈɪn.tɪ.rə.lɚ/ · root 4 · `IH N T IH R AH L ER` · fold 2 / 1236 peers · U 1.506 / 76.618 · B 1.100 / 93.770 · T -2.237 / 45.146 | 92.386 | 0.086460 (different held-out models, folds 0 → 2) | Position 1 · `AE CH` 0/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɪ` · retry count changed · aspiration events differ |
| 3921817393/7639 | `lacsaiderjif` /ˈlækˌseɪ.dɚ.dʒɪf/ · root 4 · `L AE K S EY D ER JH IH F` · fold 2 / 578 peers · U 1.419 / 4.671 · B 1.030 / 3.287 · T -3.661 / 0.000 | `landigaishon` /ˈlæn.dəˌgeɪ.ʃən/ · root 4 · `L AE N D AH G EY SH AH N` · fold 4 / 556 peers · U 1.643 / 64.388 · B 1.178 / 95.144 · T -1.807 / 87.050 | 91.857 | 0.147673 (different held-out models, folds 2 → 4) | Position 2 · `AE K` 336/45573 → `AE N` 557/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `k`, after `n` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/7126 | `eckilinshan` /ˈɛk.sɪ.lən.ʃən/ · root 4 · `EH K S IH L AH N SH AH N` · fold 3 / 607 peers · U 1.700 / 85.502 · B 1.199 / 99.176 · T -2.149 / 38.221 | `enyumefurat` /ˈɛn.jum.fʊ.rɑt/ · root 4 · `EH N Y UW M F UH R AA T` · fold 2 / 578 peers · U 1.271 / 0.173 · B 1.011 / 0.000 · T -3.232 / 0.692 | -99.176 | -0.188182 (different held-out models, folds 3 → 2) | Position 1 · `EH K` 234/45888 → `EH N` 316/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `k`, after `n` |
| 3948943232/8058 | `dintinbozanting` /ˈdɪn.tʰənˌbəʊʒ.ənt.ɪŋ/ · root 4 · `D IH N T AH N B OW ZH AH N T IH NG` · fold 1 / 34 peers · U 1.976 / 61.765 · B 1.298 / 100.000 · T -2.311 / 14.706 | `wultremirielding` /ˈwʌl.trəˌmɪ.ri:ld.ɪŋ/ · root 4 · `W AH L T R AH M IH R IY L D IH NG` · fold 3 / 46 peers · U 1.794 / 17.391 · B 1.066 / 2.174 · T -2.547 / 4.348 | -97.826 | -0.232610 (different held-out models, folds 1 → 3) | Position 1 · `D IH` 1369/45888 → `W AH` 25/45888 | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `w` · retry count changed · boundary events differ · aspiration events differ |
| 69212153/8666 | `elenelen` /ˈɛ.lɛ.nə.lən/ · root 4 · `EH L EH N AH L AH N` · fold 3 / 1203 peers · U 1.512 / 78.470 · B 1.112 / 97.922 · T -2.795 / 6.484 | `aeshebbapard` /ˈeɪ.ʃəˌbæ.pʰɚd/ · root 4 · `EY SH AH B AE P ER D` · fold 1 / 1121 peers · U 1.184 / 0.268 · B 1.010 / 0.357 · T -3.608 / 0.178 | -97.565 | -0.102680 (different held-out models, folds 3 → 1) | Position 1 · `EH L` 53/45888 → `EY SH` 0/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `eɪ` · retry count changed · aspiration events differ |
| 3948943232/7078 | `ecknenushon` /ˈɛk.nəˌnu.ʃən/ · root 4 · `EH K N AH N UW SH AH N` · fold 2 / 870 peers · U 1.570 / 70.805 · B 1.141 / 95.517 · T -2.445 / 19.080 | `enfotorfap` /ˈɛn.fɔ.tɚ.fəp/ · root 4 · `EH N F AO T ER F AH P` · fold 2 / 870 peers · U 1.363 / 4.483 · B 1.023 / 2.414 · T -3.591 / 0.345 | -93.103 | -0.117979 | Position 1 · `EH K` 234/45888 → `EH N` 316/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before `k`, after `n` · aspiration events differ |
| 2089697863/8733 | `orilayshan` /ˈɔ.rəˌleɪ.ʃən/ · root 4 · `AO R AH L EY SH AH N` · fold 3 / 1203 peers · U 1.411 / 32.835 · B 1.097 / 93.766 · T -1.925 / 83.957 | `otorjicail` /ˈɔ.tʰɚ.dʒə.keɪl/ · root 4 · `AO T ER JH AH K EY L` · fold 1 / 1121 peers · U 1.300 / 3.747 · B 1.015 / 1.338 · T -2.731 / 10.348 | -92.427 | -0.082286 (different held-out models, folds 3 → 1) | Position 1 · `AO R` 132/45888 → `AO T` 45/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `r`, after `t` · aspiration events differ |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/4856 | `tancemersorcacat` /ˈtʰæn.si:.mɚʒ.ɚˌkæ.kət/ · root 6 · `T AE N S IY M ER ZH ER K AE K AH T` · fold 4 / 43 peers · U 1.645 / 2.326 · B 1.059 / 2.326 · T -3.419 / 0.000 | `bagunsitilevan` /ˈbeɪ.gənˌsɪ.tʰəˌli:.vən/ · root 6 · `B EY G AH N S IH T AH L IY V AH N` · fold 2 / 31 peers · U 2.074 / 96.774 · B 1.279 / 90.323 · T -2.287 / 25.806 | 87.997 | 0.220186 (different held-out models, folds 4 → 2) | Position 1 · `T AE` 172/45888 → `B EY` 93/45888 | Different winning attempts (before 0, after 13) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `b` · retry count changed · boundary events differ · aspiration events differ |
| 3921817393/3022 | `pronaivajolirgs` /pʰrɑˈneɪ.və.dʒə.lɚgz/ · root 5 · `P R AA N EY V AH JH AH L ER G Z` · fold 1 / 100 peers · U 1.709 / 13.000 · B 1.090 / 9.000 · T -3.205 / 0.000 | `brajatepeasans` /ˈbræ.dʒəˌtʰi:.peɪ.ʃənz/ · root 5 · `B R AE JH AH T IY P EY SH AH N Z` · fold 1 / 100 peers · U 1.839 / 50.000 · B 1.275 / 88.000 · T -2.021 / 53.000 | 79.000 | 0.185193 | Position 1 · `P R` 1002/45888 → `B R` 389/45888 | Different winning attempts (before 4, after 3) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `b` · retry count changed · aspiration events differ |
| 101601885/5714 | `icilipeliens` /ˈaɪ.sɪˌlɪ.pɛ.li:nz/ · root 5 · `AY S IH L IH P EH L IY N Z` · fold 3 / 329 peers · U 1.468 / 2.736 · B 1.063 / 11.854 · T -2.667 / 3.951 | `izihalinant` /ˈaɪ.zɪˌhɑ.lə.nənt/ · root 5 · `AY Z IH HH AA L AH N AH N T` · fold 4 / 374 peers · U 1.650 / 36.364 · B 1.205 / 88.770 · T -3.248 / 0.000 | 76.916 | 0.141709 (different held-out models, folds 3 → 4) | Position 1 · `AY S` 32/45888 → `AY Z` 2/45888 | Same winning attempt 1 · `engineDraws` (after), syllable 2, onset 1 before `s`, after `z` · hiatus events differ · aspiration events differ |
| 101601885/6302 | `itatimminfel` /ə.tʰæ.tʰəˈmɪn.fɪl/ · root 5 · `AH T AE T AH M IH N F IH L` · fold 2 / 347 peers · U 1.661 / 40.346 · B 1.038 / 1.153 · T -2.636 / 2.305 | `oncekimening` /ˈʌnˌsi:.kə.mə.nɪŋ/ · root 5 · `AH N S IY K AH M AH N IH NG` · fold 0 / 353 peers · U 1.734 / 69.688 · B 1.174 / 76.487 · T -1.897 / 74.504 | 75.335 | 0.136109 (different held-out models, folds 2 → 0) | Position 1 · `AH T` 78/45888 → `AH N` 885/45888 | Different winning attempts (before 6, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 69212153/7317 | `bamebisidezam` /ˈbɑ.mə.bɪ.saɪ.di:.zəm/ · root 6 · `B AA M AH B IH S AY D IY Z AH M` · fold 0 / 97 peers · U 1.784 / 36.082 · B 1.067 / 5.155 · T -2.566 / 4.124 | `geginagoronal` /gɛ.gə.nə.gɔˈrʌ.nəl/ · root 6 · `G EH G AH N AH G AO R AH N AH L` · fold 1 / 100 peers · U 1.902 / 76.000 · B 1.258 / 80.000 · T -2.667 / 2.000 | 74.845 | 0.191542 (different held-out models, folds 0 → 1) | Position 1 · `B AA` 192/45888 → `G EH` 36/45888 | Different winning attempts (before 18, after 3) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `g` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/5890 | `restetatorfasans` /ˈrɛˌsti:.tʰæ.tʰɚ.fə.sənz/ · root 6 · `R EH S T IY T AE T ER F AH S AH N Z` · fold 2 / 14 peers · U 2.108 / 92.857 · B 1.238 / 92.857 · T -2.472 / 0.000 | `noflaitinjuevams` /ˈnəʊ.fleɪˌtʰɪn.dʒəˌɛ.vəmz/ · root 6 · `N OW F L EY T IH N JH AH EH V AH M Z` · fold 4 / 16 peers · U 1.766 / 6.250 · B 1.071 / 0.000 · T -2.925 / 0.000 · rare `AH EH` | -92.857 | -0.167245 (different held-out models, folds 2 → 4) | Position 1 · `R EH` 400/45888 → `N OW` 76/45888 | Different winning attempts (before 19, after 3) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `n` · hiatus events differ · aspiration events differ |
| 2089697863/566 | `bisabolandan` /ˈbɪ.sæ.bʌ.lən.dən/ · root 5 · `B IH S AE B AH L AH N D AH N` · fold 0 / 210 peers · U 1.937 / 94.286 · B 1.257 / 96.667 · T -2.490 / 7.619 | `hafturseppanas` /hæf.tɚ.səˈpʰæ.nəz/ · root 5 · `HH AE F T ER S AH P AE N AH Z` · fold 0 / 210 peers · U 1.779 / 52.381 · B 1.043 / 3.810 · T -2.391 / 14.762 | -92.857 | -0.213732 | Position 1 · `B IH` 286/45888 → `HH AE` 222/45888 | Different winning attempts (before 2, after 8) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `h` · retry count changed · aspiration events differ |
| 69212153/5061 | `abbantorgronan` /əˈbæn.tʰɚ.grə.nən/ · root 5 · `AH B AE N T ER G R AH N AH N` · fold 4 / 193 peers · U 1.733 / 40.415 · B 1.240 / 91.710 · T -2.594 / 3.109 | `apetwijeethack` /ˈɑ.pʰi:ˌtʰwaɪ.dʒi:t.hək/ · root 5 · `AA P IY T W AY JH IY T HH AH K` · fold 1 / 200 peers · U 1.465 / 2.000 · B 1.008 / 0.000 · T -4.055 / 0.000 | -91.710 | -0.231252 (different held-out models, folds 4 → 1) | Position 1 · `AH B` 191/45888 → `AA P` 65/45888 | Different winning attempts (before 6, after 3) · `engineDraws` (after), syllable 1, nucleus 1 before `ə`, after `ɑ` · retry count changed · aspiration events differ |
| 101601885/4785 | `istortilalan` /ˈɪ.stɚ.tə.lə.lən/ · root 5 · `IH S T ER T AH L AH L AH N` · fold 3 / 329 peers · U 1.852 / 97.568 · B 1.213 / 90.881 · T -2.923 / 1.520 | `astapenacine` /ˌæˈstæ.pʰi:.nə.saɪn/ · root 5 · `AE S T AE P IY N AH S AY N` · fold 2 / 347 peers · U 1.540 / 9.222 · B 1.037 / 1.153 · T -2.642 / 2.017 | -89.729 | -0.176141 (different held-out models, folds 3 → 2) | Position 1 · `IH S` 26/45888 → `AE S` 62/45888 | Different winning attempts (before 5, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `æ` · retry count changed · aspiration events differ |
| 3948943232/3268 | `tanenesenans` /ˈtʰɑ.nəˌni:.ʃə.nənz/ · root 5 · `T AA N AH N IY SH AH N AH N Z` · fold 0 / 210 peers · U 1.998 / 100.000 · B 1.304 / 100.000 · T -2.690 / 2.857 | `sumoletowlets` /ˌsu.mə.lɛˈtʰəʊ.lɛts/ · root 5 · `S UW M AH L EH T OW L EH T S` · fold 3 / 200 peers · U 1.739 / 40.500 · B 1.082 / 14.000 · T -2.768 / 0.500 | -86.000 | -0.221691 (different held-out models, folds 0 → 3) | Position 1 · `T AA` 92/45888 → `S UW` 124/45888 | Different winning attempts (before 2, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `s` · retry count changed · aspiration events differ |
