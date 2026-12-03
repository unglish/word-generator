# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `sound-first-development` | `ed4c820b9243caab43d50e8a82d077ea512f52c4` (clean) · source `7b6886f7778137289226f366f4ef06e9128606b6058c68b3398079fca25f7933` | `db0004f9d09dc7755481a83f459a02c0ef16b59dd2ee3e47212b549b8092bb56` | `sound-first` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `positional-development` | `3d9ead8be3504406fd53bdabe684a8aabf122224` (clean) · source `97baa37328f7de03087acb030da4acaaa229ce93365c40e4e4b355b17e5ec5b4` | `db0004f9d09dc7755481a83f459a02c0ef16b59dd2ee3e47212b549b8092bb56` | `sound-first` (declared) | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `451f4e5fab7285cc7f61f886391d6ac21ed042eb468e262790ea9e467a6c9862`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `4e16c41c26893d6fc3e61a350ed53000319fadccfe6647fa6a502306adbaa035`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 12330 | 12314 | 12322 | 12318/50000 | 0 | 0 | 2839 |
| Before root 1 | 10710 | 0 | 0 | 0 | 0/10710 | 0 | 0 | 0 |
| Before root 2 | 26554 | 0 | 0 | 0 | 0/26554 | 0 | 0 | 0 |
| Before root 3 | 8769 | 8396 | 8380 | 8390 | 8386/8769 | 0 | 0 | 1867 |
| Before root 4 | 2969 | 2938 | 2938 | 2936 | 2936/2969 | 0 | 0 | 540 |
| Before root 5+ | 998 | 996 | 996 | 996 | 996/998 | 0 | 0 | 432 |
| Seed 69212153 | 10000 | 2454 | 2452 | 2452 | 2451/10000 | 0 | 0 | 564 |
| Seed 101601885 | 10000 | 2416 | 2413 | 2415 | 2414/10000 | 0 | 0 | 573 |
| Seed 3921817393 | 10000 | 2536 | 2533 | 2532 | 2531/10000 | 0 | 0 | 574 |
| Seed 3948943232 | 10000 | 2468 | 2466 | 2467 | 2467/10000 | 0 | 0 | 556 |
| Seed 2089697863 | 10000 | 2456 | 2450 | 2456 | 2455/10000 | 0 | 0 | 572 |

Showing 20 of 12330 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/5 | `whilithmib` /ˈwɪ.ləð.məb/ | `whilismath` /ˈwɪ.ləz.məθ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `ð`, after `z` |
| 69212153/16 | `filkejont` /ˈfɪlˌkʰi:.dʒənt/ | `fingerilt` /ˈfɪn.dʒɛ.rɪlt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 3) · `engineDraws` (after), syllable 1, coda 1 before `l`, after `n` · retry count changed · aspiration events differ |
| 69212153/20 | `breadepir` /ˈbri:.di:.pɪr/ | `breadeperm` /ˈbri:.di:.pɚm/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, nucleus 1 before `ɪ`, after `ɚ` |
| 69212153/24 | `fireter` /ˈfɪ.ri:.tɪr/ | `finetic` /ˈfɪ.nɛ.tɪk/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `r`, after `n` |
| 69212153/40 | `asteewanes` /əˈsti:.weɪnz/ | `astaishals` /əˈsteɪ.ʃəlz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `i:`, after `eɪ` |
| 69212153/44 | `winsorshids` /ˈwɪn.sɚ.ʃədz/ | `winseshases` /ˈwɪn.sɪ.ʃəs.ɪz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ɚ`, after `ɛ` · aspiration events differ |
| 69212153/47 | `tantrufoxicine` /tʰɑn.trəˈfɑg.zɪ.saɪn/ | `gicspenyenalic` /ˈgɪk.spɛn.jəˌnɑ.lɪk/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 11, after 3) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `g` · retry count changed · aspiration events differ |
| 69212153/56 | `alownyam` /əˈləʊn.jəm/ | `allinchab` /əˈlɪnˌtʃæb/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `əʊ`, after `ɪ` |
| 69212153/60 | `imanwed` /ˈɪ.mənˌwɛd/ | `imaintal` /ˈɪ.meɪn.tʰəl/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `eɪ` · aspiration events differ |
| 69212153/63 | `catibals` /ˈkʰæ.tʰə.bəlz/ | `catiforts` /ˌkʰæˈtʰaɪ.fɚts/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `aɪ` · aspiration events differ |
| 69212153/68 | `admizive` /ˈæd.maɪ.zɪv/ | `abrewvat` /ˌæˈbru.vət/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, coda 1 before `d`, after absent · retry count changed |
| 69212153/72 | `papanof` /pʰəˈpʰɑˌnɔf/ | `papanid` /pʰəˈpʰɑˌnɪd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, nucleus 1 before `ɔ`, after `ɪ` |
| 69212153/74 | `kerehaloer` /kʰɪ.rəˌhɑˈləʊ.ɚ/ | `kerecaishaer` /ˌkʰɛ.rəˈkʰeɪ.ʃə.ɚ/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, onset 1 before `h`, after `k` · hiatus events differ · aspiration events differ |
| 69212153/81 | `slixapwods` /slɪgˈzɑp.wədz/ | `slixentams` /slɪgˈzɛn.tʰəmz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ɑ`, after `ɛ` · aspiration events differ |
| 69212153/82 | `derantean` /ˈdɛ.rənˌtʰi:n/ | `deransord` /ˈdɛ.rən.sɚd/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 3, onset 1 before `t`, after `s` · aspiration events differ |
| 69212153/83 | `tihotememab` /tʰɪˈhəʊt.mi:.məb/ | `tichaitrenif` /tʰəˈkʰeɪ.tri:.nɪf/ | spelling, IPA, projected phones | Same winning attempt 1 · `engineDraws` (after), syllable 2, onset 1 before `h`, after `k` · aspiration events differ |
| 69212153/84 | `retetherjeats` /ˌrɪ.tɪˈðɚ.dʒɪts/ | `retezzajishes` /ˌrɪ.tɪˈzæ.dʒɪʃ.əz/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `ð`, after `z` · aspiration events differ |
| 69212153/85 | `silimperbaths` /ˈsɪ.ləm.pɚ.bæθs/ | `silindiberps` /ˈsɪ.lɪnˌdɪ.bɚps/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, coda 1 before `m`, after `n` · aspiration events differ |
| 69212153/86 | `licowverledness` /ˈlɪ.kəʊ.vɚ.lɪd.nəs/ | `liluvilineness` /ˈlɪ.lu.və.laɪn.nəs/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `k`, after `l` · aspiration events differ |
| 69212153/92 | `ashishaseporsed` /ˈæˌʃɪ.ʃə.ʃi:.pɚzd/ | `azovezorcemed` /ˈæʒ.əˌvɛʒ.ɚ.si:md/ | spelling, IPA, projected phones | Same winning attempt 0 · `engineDraws` (after), syllable 1, coda 1 before absent, after `ʒ` · aspiration events differ |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 281175 adjacent tokens and after had 281162. Repeats count at every position within a word.

909 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `SH AH` | 2073 | 2280 | +207 | 73.726 | 81.092 |
| `R IY` | 2368 | 2541 | +173 | 84.218 | 90.375 |
| `T IH` | 2891 | 3037 | +146 | 102.819 | 108.016 |
| `T R` | 2290 | 2431 | +141 | 81.444 | 86.463 |
| `S T` | 5684 | 5815 | +131 | 202.152 | 206.820 |
| `Z AH` | 745 | 636 | -109 | 26.496 | 22.620 |
| `T IY` | 1196 | 1109 | -87 | 42.536 | 39.443 |
| `IY K` | 768 | 686 | -82 | 27.314 | 24.399 |
| `AH P` | 761 | 683 | -78 | 27.065 | 24.292 |
| `AO R` | 1582 | 1505 | -77 | 56.264 | 53.528 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 2 | 49.897 | 40.707 | 8015/49998 | 50000 | 0 | 2 | 50.941 | 41.659 | 7456/49998 | 1.044 | 0.953 | -1.118 |
| 1 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | 10710 | 0 | 0 | 56.455 | 56.553 | 544/10710 | 0.000 | 0.000 | 0.000 |
| 2 | 26554 | 0 | 0 | 52.464 | 42.339 | 3661/26554 | 26554 | 0 | 0 | 52.464 | 42.339 | 3661/26554 | 0.000 | 0.000 | 0.000 |
| 3 | 8769 | 0 | 0 | 41.250 | 27.038 | 2163/8769 | 8769 | 0 | 0 | 45.941 | 31.149 | 1837/8769 | 4.691 | 4.111 | -3.718 |
| 4 | 2969 | 0 | 0 | 31.500 | 17.143 | 1145/2969 | 2969 | 0 | 0 | 32.912 | 20.539 | 993/2969 | 1.412 | 3.396 | -5.120 |
| 5+ | 998 | 0 | 2 | 24.082 | 9.632 | 502/996 | 998 | 0 | 2 | 28.772 | 14.933 | 421/996 | 4.689 | 5.301 | -8.133 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 21.185 | 17487/49998 (34.98%) | 1312/50000 (2.62%) | 3538/50000 (7.08%) | 2006/50000 (4.01%) | 0.93% to 1.35% (mean 1.11%) per seed | 1.26% to 1.67% (mean 1.41%) per seed |
| Pooled | after | 21.990 | 16942/49998 (33.89%) | 1299/50000 (2.60%) | 3540/50000 (7.08%) | 2007/50000 (4.01%) | 0.93% to 1.36% (mean 1.12%) per seed | 1.26% to 1.67% (mean 1.41%) per seed |
| Seed 69212153 | before | 21.204 | 3506/10000 (35.06%) | 254/10000 (2.54%) | 717/10000 (7.17%) | 398/10000 (3.98%) | 135/10000 (1.35%) | 167/10000 (1.67%) |
| Seed 69212153 | after | 22.013 | 3377/10000 (33.77%) | 269/10000 (2.69%) | 717/10000 (7.17%) | 398/10000 (3.98%) | 136/10000 (1.36%) | 167/10000 (1.67%) |
| Seed 101601885 | before | 20.780 | 3543/10000 (35.43%) | 282/10000 (2.82%) | 688/10000 (6.88%) | 379/10000 (3.79%) | 102/10000 (1.02%) | 139/10000 (1.39%) |
| Seed 101601885 | after | 21.991 | 3404/9999 (34.04%) | 267/10000 (2.67%) | 690/10000 (6.90%) | 379/10000 (3.79%) | 102/10000 (1.02%) | 140/10000 (1.40%) |
| Seed 3921817393 | before | 21.105 | 3523/10000 (35.23%) | 266/10000 (2.66%) | 699/10000 (6.99%) | 428/10000 (4.28%) | 109/10000 (1.09%) | 126/10000 (1.26%) |
| Seed 3921817393 | after | 22.014 | 3417/10000 (34.17%) | 254/10000 (2.54%) | 699/10000 (6.99%) | 428/10000 (4.28%) | 109/10000 (1.09%) | 126/10000 (1.26%) |
| Seed 3948943232 | before | 21.730 | 3423/9999 (34.23%) | 245/10000 (2.45%) | 714/10000 (7.14%) | 413/10000 (4.13%) | 116/10000 (1.16%) | 140/10000 (1.40%) |
| Seed 3948943232 | after | 22.081 | 3353/10000 (33.53%) | 242/10000 (2.42%) | 714/10000 (7.14%) | 413/10000 (4.13%) | 118/10000 (1.18%) | 139/10000 (1.39%) |
| Seed 2089697863 | before | 21.063 | 3492/9999 (34.92%) | 265/10000 (2.65%) | 720/10000 (7.20%) | 388/10000 (3.88%) | 93/10000 (0.93%) | 131/10000 (1.31%) |
| Seed 2089697863 | after | 21.868 | 3391/9999 (33.91%) | 267/10000 (2.67%) | 720/10000 (7.20%) | 389/10000 (3.89%) | 93/10000 (0.93%) | 131/10000 (1.31%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 20.780 to 21.730 (mean 21.176) | 21.868 to 22.081 (mean 21.993) | 0.351 to 1.211 (mean 0.817) | 0.805 |
| T < 10 | 34.23% to 35.43% (mean 34.98%) | 33.53% to 34.17% (mean 33.89%) | -1.39 to -0.70 (mean -1.09) | -1.09 |
| Rare pair | 2.45% to 2.82% (mean 2.62%) | 2.42% to 2.69% (mean 2.60%) | -0.15 to +0.15 (mean -0.03) | -0.03 |
| Dictionary pronunciation | 6.88% to 7.20% (mean 7.08%) | 6.90% to 7.20% (mean 7.08%) | 0.00 to +0.02 (mean +0.00) | +0.00 |
| Dictionary spelling | 3.79% to 4.28% (mean 4.01%) | 3.79% to 4.28% (mean 4.01%) | 0.00 to +0.01 (mean +0.00) | +0.00 |
| Duplicate spelling | 0.93% to 1.35% (mean 1.11%) | 0.93% to 1.36% (mean 1.12%) | 0.00 to +0.02 (mean +0.01) | — |
| Duplicate IPA | 1.26% to 1.67% (mean 1.41%) | 1.26% to 1.67% (mean 1.41%) | -0.01 to +0.01 (mean 0.00) | — |

184 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `AH IH` | 1 | 170 | 189 |
| before | `L L` | 3 | 85 | 90 |
| before | `AH ER` | 0 | 83 | 76 |
| before | `AH AH` | 0 | 68 | 81 |
| before | `UH N` | 4 | 55 | 62 |
| before | `AA IH` | 0 | 35 | 28 |
| before | `EH HH` | 0 | 25 | 20 |
| before | `IH IH` | 0 | 24 | 25 |
| before | `NG AH` | 4 | 24 | 31 |
| before | `AH EY` | 1 | 21 | 19 |
| after | `AH IH` | 1 | 170 | 189 |
| after | `L L` | 3 | 85 | 90 |
| after | `AH AH` | 0 | 68 | 81 |
| after | `AH ER` | 0 | 83 | 76 |
| after | `UH N` | 4 | 55 | 62 |
| after | `NG AH` | 4 | 24 | 31 |
| after | `AA IH` | 0 | 35 | 28 |
| after | `IH IH` | 0 | 24 | 25 |
| after | `AE HH` | 0 | 17 | 20 |
| after | `EH HH` | 0 | 25 | 20 |

## Paired seeds

| Seed | Median paired difference U | Matched U pairs | Median paired difference B | Matched B pairs |
| --- | ---: | ---: | ---: | ---: |
| 69212153 | 0.000 | 10000 | 0.000 | 10000 |
| 101601885 | 0.000 | 9999 | 0.000 | 9999 |
| 3921817393 | 0.000 | 10000 | 0.000 | 10000 |
| 3948943232 | 0.000 | 9999 | 0.000 | 9999 |
| 2089697863 | 0.000 | 9999 | 0.000 | 9999 |

| Root syllables | Range Δ U median | Range Δ B median | Range Δ B tail (pp) |
| --- | ---: | ---: | ---: |
| All | 0.534 to 1.513 (5 seeds) | 0.707 to 1.156 (5 seeds) | -1.290 to -0.900 (5 seeds) |
| 1 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 2 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 3 | 2.114 to 7.589 (5 seeds) | 2.909 to 5.908 (5 seeds) | -6.062 to -1.060 (5 seeds) |
| 4 | -1.267 to 4.451 (5 seeds) | 0.973 to 6.687 (5 seeds) | -11.582 to -1.010 (5 seeds) |
| 5+ | 2.866 to 10.309 (5 seeds) | 3.847 to 5.078 (5 seeds) | -9.872 to -5.638 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 50.000 | 40.672 | 1585/10000 | 10000 | 0 | 0 | 51.513 | 41.828 | 1495/10000 | 1.513 | 1.156 | -0.900 |
| 1 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | 2120 | 0 | 0 | 57.294 | 56.946 | 102/2120 | 0.000 | 0.000 | 0.000 |
| 2 | 5337 | 0 | 0 | 52.617 | 42.338 | 738/5337 | 5337 | 0 | 0 | 52.617 | 42.338 | 738/5337 | 0.000 | 0.000 | 0.000 |
| 3 | 1729 | 0 | 0 | 42.427 | 27.011 | 420/1729 | 1729 | 0 | 0 | 47.400 | 31.149 | 373/1729 | 4.973 | 4.138 | -2.718 |
| 4 | 616 | 0 | 0 | 32.565 | 17.856 | 220/616 | 616 | 0 | 0 | 35.677 | 22.737 | 191/616 | 3.112 | 4.880 | -4.708 |
| 5+ | 198 | 0 | 0 | 21.464 | 8.653 | 105/198 | 198 | 0 | 0 | 26.305 | 12.500 | 91/198 | 4.841 | 3.847 | -7.071 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 48.689 | 40.408 | 1664/10000 | 10000 | 0 | 1 | 50.032 | 41.508 | 1535/9999 | 1.343 | 1.101 | -1.288 |
| 1 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | 2195 | 0 | 0 | 54.510 | 56.234 | 113/2195 | 0.000 | 0.000 | 0.000 |
| 2 | 5298 | 0 | 0 | 51.810 | 42.046 | 764/5298 | 5298 | 0 | 0 | 51.810 | 42.046 | 764/5298 | 0.000 | 0.000 | 0.000 |
| 3 | 1724 | 0 | 0 | 38.325 | 26.039 | 470/1724 | 1724 | 0 | 0 | 45.913 | 31.947 | 376/1724 | 7.589 | 5.908 | -5.452 |
| 4 | 578 | 0 | 0 | 33.691 | 18.106 | 215/578 | 578 | 0 | 0 | 32.424 | 20.807 | 192/578 | -1.267 | 2.701 | -3.979 |
| 5+ | 205 | 0 | 0 | 24.747 | 10.230 | 102/205 | 205 | 0 | 1 | 28.772 | 14.982 | 90/204 | 4.025 | 4.752 | -5.638 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 50.227 | 40.454 | 1632/10000 | 10000 | 0 | 0 | 50.860 | 41.425 | 1524/10000 | 0.633 | 0.971 | -1.080 |
| 1 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | 2145 | 0 | 0 | 56.848 | 56.395 | 133/2145 | 0.000 | 0.000 | 0.000 |
| 2 | 5241 | 0 | 0 | 53.000 | 42.012 | 712/5241 | 5241 | 0 | 0 | 53.000 | 42.012 | 712/5241 | 0.000 | 0.000 | 0.000 |
| 3 | 1792 | 0 | 0 | 42.893 | 27.857 | 415/1792 | 1792 | 0 | 0 | 45.007 | 30.766 | 396/1792 | 2.114 | 2.909 | -1.060 |
| 4 | 613 | 0 | 0 | 31.609 | 13.636 | 269/613 | 613 | 0 | 0 | 32.443 | 20.324 | 198/613 | 0.834 | 6.687 | -11.582 |
| 5+ | 209 | 0 | 0 | 19.500 | 10.695 | 103/209 | 209 | 0 | 0 | 29.809 | 14.894 | 85/209 | 10.309 | 4.198 | -8.612 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 51.325 | 41.149 | 1551/9999 | 10000 | 0 | 0 | 51.859 | 41.856 | 1448/10000 | 0.534 | 0.707 | -1.032 |
| 1 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | 2096 | 0 | 0 | 57.873 | 57.971 | 103/2096 | 0.000 | 0.000 | 0.000 |
| 2 | 5359 | 0 | 0 | 53.613 | 42.515 | 718/5359 | 5359 | 0 | 0 | 53.613 | 42.515 | 718/5359 | 0.000 | 0.000 | 0.000 |
| 3 | 1759 | 0 | 0 | 43.641 | 28.456 | 402/1759 | 1759 | 0 | 0 | 46.799 | 31.496 | 343/1759 | 3.158 | 3.040 | -3.354 |
| 4 | 568 | 0 | 0 | 30.507 | 18.148 | 215/568 | 568 | 0 | 0 | 34.958 | 20.504 | 192/568 | 4.451 | 2.355 | -4.049 |
| 5+ | 218 | 0 | 1 | 25.134 | 9.422 | 113/217 | 218 | 0 | 0 | 28.000 | 14.500 | 92/218 | 2.866 | 5.078 | -9.872 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 1 | 49.385 | 40.843 | 1583/9999 | 10000 | 0 | 1 | 50.350 | 41.646 | 1454/9999 | 0.964 | 0.803 | -1.290 |
| 1 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | 2154 | 0 | 0 | 56.208 | 55.912 | 93/2154 | 0.000 | 0.000 | 0.000 |
| 2 | 5319 | 0 | 0 | 51.603 | 43.078 | 729/5319 | 5319 | 0 | 0 | 51.603 | 43.078 | 729/5319 | 0.000 | 0.000 | 0.000 |
| 3 | 1765 | 0 | 0 | 38.817 | 25.952 | 456/1765 | 1765 | 0 | 0 | 45.219 | 30.371 | 349/1765 | 6.402 | 4.420 | -6.062 |
| 4 | 594 | 0 | 0 | 28.775 | 18.653 | 226/594 | 594 | 0 | 0 | 29.517 | 19.625 | 220/594 | 0.741 | 0.973 | -1.010 |
| 5+ | 168 | 0 | 1 | 24.332 | 11.765 | 79/167 | 168 | 0 | 1 | 29.897 | 16.287 | 63/167 | 5.565 | 4.523 | -9.581 |

## First four paired draws per seed

Each pronunciation shows spelling, IPA, realized root syllables, projected phones, fold, peer count, each metric’s raw score / percentile (U, B and the trigram T), any rare pairs and any match with a dictionary pronunciation or spelling.

| Seed/draw | Before | After | Δ B percentile |
| --- | --- | --- | ---: |
| 69212153/0 | `fiegrant` /ˈfaɪ.grənt/ · root 2 · `F AY G R AH N T` · fold 4 / 1471 peers · U 1.432 / 72.604 · B 1.061 / 78.042 · T -2.715 / 13.868 | `fiegrant` /ˈfaɪ.grənt/ · root 2 · `F AY G R AH N T` · fold 4 / 1471 peers · U 1.432 / 72.604 · B 1.061 / 78.042 · T -2.715 / 13.868 | 0.000 |
| 69212153/1 | `ereats` /ˈɛ.ri:ts/ · root 2 · `EH R IY T S` · fold 1 / 1389 peers · U 1.273 / 64.579 · B 1.020 / 51.764 · T -2.085 / 80.778 | `ereats` /ˈɛ.ri:ts/ · root 2 · `EH R IY T S` · fold 1 / 1389 peers · U 1.273 / 64.579 · B 1.020 / 51.764 · T -2.085 / 80.778 | 0.000 |
| 69212153/2 | `repame` /ˈri:ˌpʰeɪm/ · root 2 · `R IY P EY M` · fold 2 / 1396 peers · U 1.191 / 14.327 · B 1.027 / 64.327 · T -2.464 / 38.968 | `repame` /ˈri:ˌpʰeɪm/ · root 2 · `R IY P EY M` · fold 2 / 1396 peers · U 1.191 / 14.327 · B 1.027 / 64.327 · T -2.464 / 38.968 | 0.000 |
| 69212153/3 | `vasiaing` /ˈvæʒ.ə.ɪŋ/ · root 2 · `V AE ZH AH IH NG` · fold 0 / 1543 peers · U 1.305 / 44.070 · B 1.034 / 54.569 · T -3.282 / 4.537 · rare `AH IH` | `vasiaing` /ˈvæʒ.ə.ɪŋ/ · root 2 · `V AE ZH AH IH NG` · fold 0 / 1543 peers · U 1.305 / 44.070 · B 1.034 / 54.569 · T -3.282 / 4.537 · rare `AH IH` | 0.000 |
| 101601885/0 | `insquocked` /ˌɪnˈskwɑkt/ · root 1 · `IH N S K W AA K T` · fold 0 / 1228 peers · U 1.416 / 35.423 · B 1.061 / 56.596 · T -2.312 / 38.844 | `insquocked` /ˌɪnˈskwɑkt/ · root 1 · `IH N S K W AA K T` · fold 0 / 1228 peers · U 1.416 / 35.423 · B 1.061 / 56.596 · T -2.312 / 38.844 | 0.000 |
| 101601885/1 | `gurjies` /ˈgɚ.dʒaɪz/ · root 2 · `G ER JH AY Z` · fold 0 / 1430 peers · U 1.122 / 0.979 · B 1.003 / 0.699 · T -2.996 / 10.909 | `gurjies` /ˈgɚ.dʒaɪz/ · root 2 · `G ER JH AY Z` · fold 0 / 1430 peers · U 1.122 / 0.979 · B 1.003 / 0.699 · T -2.996 / 10.909 | 0.000 |
| 101601885/2 | `afidehaylit` /əˈfaɪ.di:ˌheɪ.lət/ · root 5 · `AH F AY D IY HH EY L AH T` · fold 2 / 578 peers · U 1.464 / 10.554 · B 1.029 / 2.941 · T -2.625 / 7.266 | `affidihaiten` /əˌfɪ.dəˈheɪ.tʰən/ · root 5 · `AH F IH D AH HH EY T AH N` · fold 4 / 556 peers · U 1.620 / 55.396 · B 1.137 / 75.719 · T -2.903 / 1.799 | 72.778 |
| 101601885/3 | `mintranded` /ˈmɪn.tʰrənd.ɪd/ · root 2 · `M IH N T R AH N D IH D` · fold 2 / 578 peers · U 1.748 / 94.983 · B 1.131 / 70.934 · T -1.922 / 75.260 | `mintranded` /ˈmɪn.tʰrənd.ɪd/ · root 2 · `M IH N T R AH N D IH D` · fold 2 / 578 peers · U 1.748 / 94.983 · B 1.131 / 70.934 · T -1.922 / 75.260 | 0.000 |
| 3921817393/0 | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | `chip` /tʃɪp/ · root 1 · `CH IH P` · fold 3 / 431 peers · U 1.156 / 63.457 · B 1.008 / 74.594 · T -2.909 / 39.559 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/1 | `prehurthemest` /ˌpʰri:.hɚˈði:m.ɪst/ · root 2 · `P R IY HH ER DH IY M IH S T` · fold 0 / 353 peers · U 1.564 / 14.448 · B 1.057 / 7.649 · T -2.639 / 3.683 | `prehurthemest` /ˌpʰri:.hɚˈði:m.ɪst/ · root 2 · `P R IY HH ER DH IY M IH S T` · fold 0 / 353 peers · U 1.564 / 14.448 · B 1.057 / 7.649 · T -2.639 / 3.683 | 0.000 |
| 3921817393/2 | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | `flick` /flɪk/ · root 1 · `F L IH K` · fold 1 / 998 peers · U 1.172 / 33.317 · B 1.015 / 66.683 · T -2.194 / 80.711 · dictionary pronunciation · dictionary spelling | 0.000 |
| 3921817393/3 | `rowncist` /ˈraʊnˌsaɪst/ · root 2 · `R AW N S AY S T` · fold 1 / 1429 peers · U 1.398 / 57.873 · B 1.038 / 43.947 · T -2.642 / 16.935 | `rowncist` /ˈraʊnˌsaɪst/ · root 2 · `R AW N S AY S T` · fold 1 / 1429 peers · U 1.398 / 57.873 · B 1.038 / 43.947 · T -2.642 / 16.935 | 0.000 |
| 3948943232/0 | `bisheedive` /bəˈʃi:d.ɪv/ · root 2 · `B AH SH IY D IH V` · fold 1 / 1429 peers · U 1.308 / 20.224 · B 1.018 / 10.987 · T -3.740 / 0.280 | `bisheedive` /bəˈʃi:d.ɪv/ · root 2 · `B AH SH IY D IH V` · fold 1 / 1429 peers · U 1.308 / 20.224 · B 1.018 / 10.987 · T -3.740 / 0.280 | 0.000 |
| 3948943232/1 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | `crid` /kʰrɪd/ · root 1 · `K R IH D` · fold 3 / 1005 peers · U 1.257 / 87.761 · B 1.021 / 83.483 · T -2.024 / 90.945 | 0.000 |
| 3948943232/2 | `brattimes` /ˈbræ.tʰə.mɪs/ · root 3 · `B R AE T AH M IH S` · fold 1 / 1121 peers · U 1.558 / 88.849 · B 1.055 / 48.439 · T -2.327 / 35.772 | `brattiman` /ˈbræ.tʰə.mən/ · root 3 · `B R AE T AH M AH N` · fold 0 / 1228 peers · U 1.601 / 96.580 · B 1.111 / 97.557 · T -2.003 / 77.443 | 49.118 |
| 3948943232/3 | `dizifiebidit` /ˈdɪ.zə.fi:.baɪ.dɪt/ · root 5 · `D IH Z AH F IY B AY D IH T` · fold 3 / 329 peers · U 1.617 / 24.316 · B 1.055 / 7.903 · T -3.243 / 0.608 | `divegaibebof` /ˈdɪ.və.geɪ.bi:.bəf/ · root 5 · `D IH V AH G EY B IY B AH F` · fold 4 / 374 peers · U 1.547 / 13.369 · B 1.058 / 9.358 · T -2.890 / 1.337 | 1.456 |
| 2089697863/0 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | `momed` /məʊmd/ · root 1 · `M OW M D` · fold 3 / 1005 peers · U 1.174 / 32.338 · B 1.006 / 23.184 · T -2.833 / 23.184 | 0.000 |
| 2089697863/1 | `gerascrinding` /ˈgɛ.rə.skraɪnd.ɪŋ/ · root 3 · `G EH R AH S K R AY N D IH NG` · fold 0 / 210 peers · U 1.699 / 28.571 · B 1.092 / 20.476 · T -2.180 / 30.000 | `balistrosting` /bɑ.ləˈstrʌst.ɪŋ/ · root 3 · `B AA L AH S T R AH S T IH NG` · fold 4 / 193 peers · U 1.897 / 94.301 · B 1.172 / 65.285 · T -1.697 / 95.337 | 44.809 |
| 2089697863/2 | `destroling` /di:ˈstrəʊl.ɪŋ/ · root 2 · `D IY S T R OW L IH NG` · fold 0 / 880 peers · U 1.522 / 47.841 · B 1.100 / 75.000 · T -2.215 / 43.295 | `destroling` /di:ˈstrəʊl.ɪŋ/ · root 2 · `D IY S T R OW L IH NG` · fold 0 / 880 peers · U 1.522 / 47.841 · B 1.100 / 75.000 · T -2.215 / 43.295 | 0.000 |
| 2089697863/3 | `ramaiter` /ˈreɪˌmeɪt.ɚ/ · root 2 · `R EY M EY T ER` · fold 0 / 1543 peers · U 1.262 / 22.489 · B 1.016 / 18.017 · T -2.702 / 18.665 | `ramaiter` /ˈreɪˌmeɪt.ɚ/ · root 2 · `R EY M EY T ER` · fold 0 / 1543 peers · U 1.262 / 22.489 · B 1.016 / 18.017 · T -2.702 / 18.665 | 0.000 |

## Biggest percentile changes

Ranked by the unrounded pair-percentile change within each before-root group. A change in phone count or fold can change the comparison group. The first changed pair shows counts at that absolute position in the same full dictionary for both words. JSON includes every changed position, the original held-out contributions and both selected attempts’ traces. Use a random-draw replay to establish what caused an event to change.

### Before root 1

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.

### Before root 2

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.

### Before root 3

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/6271 | `ebricsplords` /ɛˈbrɪk.splərdz/ · root 3 · `EH B R IH K S P L AH R D Z` · fold 4 / 193 peers · U 1.628 / 11.399 · B 1.026 / 0.000 · T -2.846 / 1.036 | `instroltants` /ˈɪnˌstrʌl.tənts/ · root 3 · `IH N S T R AH L T AH N T S` · fold 2 / 214 peers · U 2.040 / 99.533 · B 1.294 / 99.533 · T -1.879 / 71.963 | 99.533 | 0.268593 (different held-out models, folds 4 → 2) | Position 1 · `EH B` 5/45888 → `IH N` 1425/45888 | Different winning attempts (before 3, after 4) · `engineDraws` (after), syllable 1, nucleus 1 before `ɛ`, after `ɪ` · retry count changed · aspiration events differ |
| 2089697863/301 | `isroyza` /əsˈrɔɪ.zə/ · root 3 · `AH S R OY Z AH` · fold 2 / 1504 peers · U 1.288 / 31.516 · B 1.006 / 1.330 · T -4.416 / 0.066 | `intersha` /ˈɪn.tɚ.ʃə/ · root 3 · `IH N T ER SH AH` · fold 4 / 1540 peers · U 1.379 / 80.130 · B 1.068 / 97.403 · T -2.737 / 16.364 | 96.073 | 0.062399 (different held-out models, folds 2 → 4) | Position 1 · `AH S` 151/45888 → `IH N` 1425/45888 | Different winning attempts (before 3, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `aɪ`, after `ɪ` · retry count changed · aspiration events differ |
| 69212153/6018 | `ijanase` /ˈɪ.dʒə.neɪs/ · root 3 · `IH JH AH N EY S` · fold 4 / 1540 peers · U 1.233 / 12.468 · B 1.009 / 5.260 · T -3.061 / 6.429 | `inneral` /ˈɪˌnɛ.rəl/ · root 3 · `IH N EH R AH L` · fold 0 / 1543 peers · U 1.372 / 77.835 · B 1.080 / 99.222 · T -1.915 / 89.825 | 93.963 | 0.070827 (different held-out models, folds 4 → 0) | Position 1 · `IH JH` 6/45888 → `IH N` 1425/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 2, onset 1 before `dʒ`, after `n` · retry count changed |
| 3948943232/6918 | `ivowscrict` /ɪˈvəʊˌskrɪkt/ · root 3 · `IH V OW S K R IH K T` · fold 0 / 880 peers · U 1.417 / 10.568 · B 1.029 / 4.205 · T -2.609 / 9.091 | `invistant` /ˈɪn.vɪ.stənt/ · root 3 · `IH N V IH S T AH N T` · fold 2 / 870 peers · U 1.650 / 93.563 · B 1.153 / 98.046 · T -1.954 / 77.356 | 93.841 | 0.124204 (different held-out models, folds 0 → 2) | Position 1 · `IH V` 52/45888 → `IH N` 1425/45888 | Different winning attempts (before 0, after 1) · `engineDraws` (after), syllable 1, coda 1 before absent, after `n` · retry count changed |
| 101601885/3219 | `unrecansord` /ˌʌnˈrɜ.kɑn.sɚd/ · root 3 · `AH N R ER K AA N S ER D` · fold 3 / 607 peers · U 1.516 / 17.792 · B 1.036 / 3.789 · T -3.218 / 0.824 | `unreculshan` /ˌʌnˈrɜ.kəl.ʃən/ · root 3 · `AH N R ER K AH L SH AH N` · fold 4 / 556 peers · U 1.709 / 87.410 · B 1.183 / 95.683 · T -2.982 / 1.619 | 91.894 | 0.146612 (different held-out models, folds 3 → 4) | Position 5 · `K AA` 48/31674 → `K AH` 194/31674 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ɑ`, after `ʌ` |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/1302 | `retemunon` /ˌrɪ.tʰɪˈmʌ.nən/ · root 3 · `R IH T IH M AH N AH N` · fold 2 / 870 peers · U 1.716 / 98.851 · B 1.153 / 98.046 · T -2.303 / 31.264 | `retemieperd` /ˌrɪ.tʰɛˈmi:.pʰɚd/ · root 3 · `R IH T EH M IY P ER D` · fold 3 / 889 peers · U 1.416 / 11.924 · B 1.028 / 3.487 · T -2.795 / 3.712 | -94.559 | -0.124938 (different held-out models, folds 2 → 3) | Position 3 · `T IH` 308/43486 → `T EH` 95/43486 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `i:` · aspiration events differ |
| 3921817393/2114 | `howgralan` /ˈhəʊ.grə.lən/ · root 3 · `HH OW G R AH L AH N` · fold 4 / 1188 peers · U 1.496 / 70.286 · B 1.112 / 97.054 · T -2.445 / 24.327 | `howglireen` /ˈhəʊ.glaɪ.ri:n/ · root 3 · `HH OW G L AY R IY N` · fold 0 / 1228 peers · U 1.291 / 3.583 · B 1.017 / 3.013 · T -3.341 / 1.059 | -94.041 | -0.094856 (different held-out models, folds 4 → 0) | Position 3 · `G R` 88/43486 → `G L` 34/43486 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 2 before `r`, after `l` |
| 101601885/1665 | `blodalon` /ˈblɔ.də.lən/ · root 3 · `B L AO D AH L AH N` · fold 1 / 1121 peers · U 1.535 / 85.370 · B 1.113 / 97.324 · T -2.483 / 22.123 | `blodired` /ˈblɔ.dəˌrɛd/ · root 3 · `B L AO D AH R EH D` · fold 2 / 1236 peers · U 1.383 / 23.544 · B 1.019 / 3.883 · T -3.289 / 1.294 | -93.440 | -0.094084 (different held-out models, folds 1 → 2) | Position 5 · `AH L` 1067/31674 → `AH R` 6/31674 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `ɪ` |
| 3948943232/4453 | `odralan` /ˈɑ.drə.lən/ · root 3 · `AA D R AH L AH N` · fold 3 / 1430 peers · U 1.459 / 83.217 · B 1.093 / 98.392 · T -2.691 / 15.664 | `odrusive` /ˈɑ.dru.sɪv/ · root 3 · `AA D R UW S IH V` · fold 2 / 1367 peers · U 1.244 / 4.462 · B 1.015 / 5.048 · T -2.641 / 17.776 | -93.344 | -0.078643 (different held-out models, folds 3 → 2) | Position 3 · `R AH` 500/43486 → `R UW` 50/43486 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `u` |
| 69212153/887 | `likestant` /ˈlɪˌkʰi:.stənt/ · root 3 · `L IH K IY S T AH N T` · fold 4 / 906 peers · U 1.675 / 95.143 · B 1.130 / 92.274 · T -2.496 / 15.784 | `thibridord` /θaɪ.brəˈdɑrd/ · root 3 · `TH AY B R AH D AA R D` · fold 1 / 846 peers · U 1.353 / 3.310 · B 1.024 / 2.955 · T -2.918 / 2.955 | -89.319 | -0.106530 (different held-out models, folds 4 → 1) | Position 1 · `L IH` 221/45888 → `TH AY` 4/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `θ` · retry count changed · aspiration events differ |

### Before root 4

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/4614 | `lancetowpap` /læn.sɛˈtəʊ.pʰəp/ · root 4 · `L AE N S EH T OW P AH P` · fold 3 / 607 peers · U 1.500 / 14.333 · B 1.036 / 3.624 · T -2.752 / 3.789 | `lansitayshan` /lən.səˈteɪ.ʃən/ · root 4 · `L AH N S AH T EY SH AH N` · fold 2 / 578 peers · U 1.743 / 94.464 · B 1.192 / 97.405 · T -1.946 / 72.318 | 93.780 | 0.156520 (different held-out models, folds 3 → 2) | Position 1 · `L AE` 186/45888 → `L AH` 117/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ɛ`, after `ə` · aspiration events differ |
| 3921817393/7965 | `nolershiteak` /ˈnɑ.lɚˌʃɪ.ti:k/ · root 4 · `N AA L ER SH IH T IY K` · fold 4 / 906 peers · U 1.467 / 26.380 · B 1.028 / 3.642 · T -2.874 / 2.539 | `nolezaishan` /ˌnɑ.ləˈzeɪ.ʃən/ · root 4 · `N AA L AH Z EY SH AH N` · fold 0 / 880 peers · U 1.571 / 70.682 · B 1.132 / 93.295 · T -1.680 / 96.136 | 89.653 | 0.104159 (different held-out models, folds 4 → 0) | Position 3 · `L ER` 143/43486 → `L AH` 497/43486 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ɚ`, after `ə` · aspiration events differ |
| 2089697863/4224 | `jezovemerk` /dʒɛˈzʌ.vi:.mɚk/ · root 4 · `JH EH Z AH V IY M ER K` · fold 1 / 846 peers · U 1.350 / 2.837 · B 1.012 / 0.591 · T -3.995 / 0.000 | `jevirvilan` /dʒɛˈvɚ.və.lən/ · root 4 · `JH EH V ER V AH L AH N` · fold 3 / 889 peers · U 1.557 / 61.305 · B 1.124 / 89.314 · T -2.672 / 6.524 | 88.723 | 0.112165 (different held-out models, folds 1 → 3) | Position 2 · `EH Z` 70/45573 → `EH V` 114/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `z`, after `v` |
| 69212153/5499 | `ichumowzeat` /ɪ.tʃuˈməʊ.zi:t/ · root 4 · `IH CH UW M OW Z IY T` · fold 2 / 1236 peers · U 1.319 / 7.605 · B 1.007 / 0.000 · T -4.264 / 0.081 | `itekiting` /ə.ti:.kʰəˈtɪŋ/ · root 4 · `AH T IY K AH T IH NG` · fold 4 / 1188 peers · U 1.470 / 60.354 · B 1.091 / 88.636 · T -2.208 / 48.990 | 88.636 | 0.083782 (different held-out models, folds 2 → 4) | Position 1 · `IH CH` 4/45888 → `AH T` 78/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `tʃ`, after `t` · aspiration events differ |
| 69212153/3020 | `ezizisat` /ˈɛ.zɪ.zaɪ.sət/ · root 4 · `EH Z IH Z AY S AH T` · fold 2 / 1236 peers · U 1.377 / 21.359 · B 1.023 / 6.472 · T -3.599 / 0.566 | `eshuretiting` /ˈɛ.ʃɚ.tə.tɪŋ/ · root 4 · `EH SH ER T AH T IH NG` · fold 0 / 1228 peers · U 1.454 / 52.117 · B 1.096 / 92.671 · T -2.440 / 25.489 | 86.199 | 0.073056 (different held-out models, folds 2 → 0) | Position 1 · `EH Z` 0/45888 → `EH SH` 4/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `z`, after `ʃ` · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 69212153/5559 | `mownowshanan` /ˈməʊ.nəʊ.ʃə.nən/ · root 4 · `M OW N OW SH AH N AH N` · fold 3 / 889 peers · U 1.586 / 71.991 · B 1.133 / 92.801 · T -2.449 / 16.535 | `mowpeshepad` /ˈməʊ.pʰi:ˌʃi:.pəd/ · root 4 · `M OW P IY SH IY P AH D` · fold 1 / 846 peers · U 1.381 / 6.147 · B 1.014 / 0.709 · T -2.928 / 2.837 | -92.092 | -0.118497 (different held-out models, folds 3 → 1) | Position 2 · `OW N` 85/45573 → `OW P` 49/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `n`, after `p` · aspiration events differ |
| 3948943232/2763 | `ignerbanan` /ɪgˈnɚ.bə.nən/ · root 4 · `IH G N ER B AH N AH N` · fold 0 / 880 peers · U 1.625 / 88.295 · B 1.133 / 93.977 · T -3.131 / 1.591 | `oferprofime` /ˈʌ.fɚ.prə.faɪm/ · root 4 · `AH F ER P R AH F AY M` · fold 2 / 870 peers · U 1.302 / 0.920 · B 1.022 / 1.954 · T -3.305 / 0.690 | -92.023 | -0.111132 (different held-out models, folds 0 → 2) | Position 1 · `IH G` 126/45888 → `AH F` 79/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `ʌ` · retry count changed · aspiration events differ |
| 3948943232/1963 | `opaicanont` /əʊˈpʰeɪ.kə.nənt/ · root 4 · `OW P EY K AH N AH N T` · fold 2 / 870 peers · U 1.571 / 71.034 · B 1.133 / 92.644 · T -2.787 / 4.598 | `opajesorst` /ˈəʊ.pə.dʒɛ.sɚst/ · root 4 · `OW P AH JH EH S ER S T` · fold 3 / 889 peers · U 1.381 / 5.962 · B 1.026 / 3.037 · T -2.923 / 2.700 | -89.607 | -0.107549 (different held-out models, folds 2 → 3) | Position 2 · `P EY` 31/45573 → `P AH` 83/45573 | Same winning attempt 1 · `engineDraws` (after), syllable 2, nucleus 1 before `eɪ`, after `ə` · aspiration events differ |
| 101601885/1028 | `hasinayshaned` /ˈhɑ.səˌneɪ.ʃənd/ · root 4 · `HH AA S AH N EY SH AH N D` · fold 4 / 556 peers · U 1.683 / 79.137 · B 1.168 / 91.007 · T -1.863 / 82.374 | `hapurnorpened` /ˈhɑ.pɚ.nɚ.pi:nd/ · root 4 · `HH AA P ER N ER P IY N D` · fold 2 / 578 peers · U 1.502 / 16.263 · B 1.028 / 2.422 · T -3.395 / 0.519 | -88.585 | -0.139990 (different held-out models, folds 4 → 2) | Position 2 · `AA S` 94/45573 → `AA P` 129/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `s`, after `p` · aspiration events differ |
| 3948943232/2620 | `wickideashen` /ˈwɪ.kə.deɪ.ʃən/ · root 4 · `W IH K AH D EY SH AH N` · fold 1 / 846 peers · U 1.607 / 82.270 · B 1.136 / 94.208 · T -2.101 / 58.274 | `wicodewern` /ˈwɪ.kə.di:.wɚn/ · root 4 · `W IH K AH D IY W ER N` · fold 0 / 880 peers · U 1.507 / 41.023 · B 1.033 / 6.136 · T -3.444 / 0.114 | -88.072 | -0.103513 (different held-out models, folds 1 → 0) | Position 5 · `D EY` 24/31674 → `D IY` 51/31674 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `ʌ` |

### Before root 5+

#### Higher pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 2089697863/9167 | `ikelirrizeed` /ˌɪ.kʰə.lɪˈrɪ.zi:d/ · root 5 · `IH K AH L IH R IH Z IY D` · fold 0 / 546 peers · U 1.549 / 26.740 · B 1.036 / 3.297 · T -2.702 / 2.198 | `ilunenayshan` /ˌɪ.lu.nəˈneɪ.ʃən/ · root 5 · `IH L UW N AH N EY SH AH N` · fold 0 / 546 peers · U 1.639 / 62.271 · B 1.184 / 95.238 · T -2.079 / 51.099 | 91.941 | 0.148223 | Position 1 · `IH K` 244/45888 → `IH L` 142/45888 | Same winning attempt 2 · `engineDraws` (after), syllable 2, onset 1 before `k`, after `l` · aspiration events differ |
| 2089697863/8565 | `itiffiraetacs` /ɪ.tʰɪˌfɪˈreɪ.təks/ · root 5 · `IH T IH F IH R EY T AH K S` · fold 0 / 353 peers · U 1.621 / 24.929 · B 1.057 / 7.649 · T -2.855 / 1.133 | `isofonaysans` /əˌsʌ.fəˈneɪ.ʃənz/ · root 5 · `AH S AH F AH N EY SH AH N Z` · fold 2 / 347 peers · U 1.673 / 44.380 · B 1.211 / 93.948 · T -1.928 / 70.029 | 86.299 | 0.153185 (different held-out models, folds 0 → 2) | Position 1 · `IH T` 14/45888 → `AH S` 151/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, onset 1 before `t`, after `s` · aspiration events differ |
| 2089697863/446 | `remittistevaring` /ˈrɛ.məˌtʰɪ.sti:.vɑr.ɪŋ/ · root 5 · `R EH M AH T IH S T IY V AA R IH NG` · fold 3 / 46 peers · U 1.765 / 13.043 · B 1.098 / 4.348 · T -2.619 / 2.174 | `dicinceninating` /ˌdɪˈsɪn.sɪ.nə.neɪt.ɪŋ/ · root 5 · `D IH S IH N S IH N AH N EY T IH NG` · fold 2 / 31 peers · U 2.053 / 96.774 · B 1.271 / 87.097 · T -1.907 / 80.645 | 82.749 | 0.172517 (different held-out models, folds 3 → 2) | Position 1 · `R EH` 400/45888 → `D IH` 1369/45888 | Different winning attempts (before 2, after 3) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `d` · retry count changed · aspiration events differ |
| 2089697863/895 | `esatizaffeas` /i:.səˌtʰɪ.zəˈfɛs/ · root 5 · `IY S AH T IH Z AH F EH S` · fold 4 / 556 peers · U 1.469 / 9.892 · B 1.029 / 1.259 · T -3.196 / 0.360 | `ecivitican` /ˌi:ˈsaɪ.və.tɪ.kʰən/ · root 5 · `IY S AY V AH T IH K AH N` · fold 4 / 556 peers · U 1.579 / 40.108 · B 1.151 / 83.993 · T -2.898 / 1.799 | 82.734 | 0.121390 | Position 2 · `S AH` 47/45573 → `S AY` 11/45573 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ə`, after `aɪ` · aspiration events differ |
| 3921817393/2885 | `babiculeheme` /ˈbæ.baɪ.ku.li:.hi:m/ · root 5 · `B AE B AY K UW L IY HH IY M` · fold 0 / 353 peers · U 1.387 / 0.850 · B 1.024 / 0.000 · T -3.163 / 0.283 | `diritittital` /ˈdɪ.rɪ.təˌtʰɪ.tʰəl/ · root 5 · `D IH R IH T AH T IH T AH L` · fold 1 / 376 peers · U 2.002 / 100.000 · B 1.182 / 81.383 · T -2.447 / 9.309 | 81.383 | 0.158001 (different held-out models, folds 0 → 1) | Position 1 · `B AE` 313/45888 → `D IH` 1369/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `d` · retry count changed · aspiration events differ |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 3948943232/2084 | `hacsegrunitan` /ˈhæk.sɪ.grə.nə.tən/ · root 5 · `HH AE K S IH G R AH N AH T AH N` · fold 1 / 100 peers · U 2.013 / 97.000 · B 1.269 / 86.000 · T -2.456 / 3.000 | `hacrabciritute` /ˈhæ.krəb.sɪ.rə.tut/ · root 5 · `HH AE K R AH B S IH R AH T UW T` · fold 2 / 100 peers · U 1.825 / 55.000 · B 1.063 / 3.000 · T -2.731 / 1.000 | -83.000 | -0.206116 (different held-out models, folds 1 → 2) | Position 3 · `K S` 369/43486 → `K R` 176/43486 | Same winning attempt 4 · `engineDraws` (after), syllable 1, coda 1 before `k`, after absent · aspiration events differ |
| 2089697863/9976 | `cannidormolan` /ˈkʰæˌnɪ.dɚ.mə.lən/ · root 5 · `K AE N IH D ER M AH L AH N` · fold 3 / 329 peers · U 1.815 / 92.401 · B 1.182 / 76.596 · T -2.812 / 2.128 | `cervezocaikil` /ˈsɚ.vɪ.zəˌkʰeɪ.kʰɪl/ · root 5 · `S ER V IH Z AH K EY K IH L` · fold 1 / 376 peers · U 1.640 / 34.574 · B 1.025 / 0.532 · T -2.590 / 3.723 | -76.064 | -0.157299 (different held-out models, folds 3 → 1) | Position 1 · `K AE` 411/45888 → `S ER` 197/45888 | Different winning attempts (before 0, after 2) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `s` · retry count changed · aspiration events differ |
| 69212153/7317 | `geginagoronal` /gɛ.gə.nə.gɔˈrʌ.nəl/ · root 6 · `G EH G AH N AH G AO R AH N AH L` · fold 1 / 100 peers · U 1.902 / 76.000 · B 1.258 / 80.000 · T -2.667 / 2.000 | `junujenetejife` /ˈdʒu.nəˌdʒɛ.nə.ti:.dʒɪv/ · root 6 · `JH UW N AH JH EH N AH T IY JH IH V` · fold 1 / 100 peers · U 1.714 / 14.000 · B 1.073 / 4.000 · T -3.012 / 0.000 | -76.000 | -0.184685 | Position 1 · `G EH` 36/45888 → `JH UW` 35/45888 | Different winning attempts (before 3, after 5) · `engineDraws` (after), syllable 1, onset 1 before `g`, after `dʒ` · retry count changed · aspiration events differ |
| 3948943232/3576 | `inidatehal` /ˈɪ.nə.də.tʰɪ.həl/ · root 5 · `IH N AH D AH T IH HH AH L` · fold 0 / 546 peers · U 1.705 / 84.432 · B 1.137 / 74.725 · T -3.381 / 0.733 | `ownehapimat` /ˈəʊˌnɛ.hə.pɪ.mət/ · root 5 · `OW N EH HH AH P IH M AH T` · fold 3 / 607 peers · U 1.568 / 34.267 · B 1.031 / 2.306 · T -4.166 / 0.000 · rare `EH HH` | -72.419 | -0.106285 (different held-out models, folds 0 → 3) | Position 1 · `IH N` 1425/45888 → `OW N` 10/45888 | Different winning attempts (before 3, after 1) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `əʊ` · hiatus events differ · aspiration events differ |
| 2089697863/8961 | `itoryulaybants` /ˈaɪ.tɚ.juˌleɪ.bənts/ · root 5 · `AY T ER Y UW L EY B AH N T S` · fold 4 / 193 peers · U 1.610 / 7.254 · B 1.188 / 72.021 · T -2.931 / 0.518 | `itucaydebords` /ɪ.təˈkʰeɪ.di:.bɔrdz/ · root 5 · `IH T AH K EY D IY B AO R D Z` · fold 2 / 214 peers · U 1.463 / 0.000 · B 1.013 / 0.000 · T -2.418 / 6.542 | -72.021 | -0.175053 (different held-out models, folds 4 → 2) | Position 1 · `AY T` 11/45888 → `IH T` 14/45888 | Same winning attempt 0 · `engineDraws` (after), syllable 2, nucleus 1 before `ɚ`, after `ə` · aspiration events differ |
