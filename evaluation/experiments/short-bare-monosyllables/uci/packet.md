# Surface positional UCI comparison

Paired lexicon-default / development with 10000 draws per seed.

| Capture | Generator revision and source | Config | Root engine | Capture environment |
| --- | --- | --- | --- | --- |
| Before `merge-base-ccc985d33eb3` | `ccc985d33eb3ee98d24eea393367990213a2cdef` (clean) · source `f1ef4bb97a1aeec8644048d02c0b89ce7114f415689d0290a850a16c1eaaeeb1` | `5cba811803a52bb23b172acee1821f0fe5e56da213f1325579afe4a39b50e429` | unverified | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |
| After `short-mono-80` | `ccc985d33eb3ee98d24eea393367990213a2cdef` (dirty) · source `5b6fb38a05fd33e10ae918213e38fe1e207b8fdf087336343b31074eda46a7ef` | `81286aeca4b1bd6f88c325eb6ce951c39f5c028ac43b4f2157059aecc5940c83` | unverified | v24.22.1 · darwin/arm64 · lock `167dd396d8368765b137e8759a39c089aefe97e3b0e154a9dff44748e1a24427` |

Capture protocol `3f8db814dbb94350e2dd189dca2be5f54b8849ac609e2d0f58d21a3198ead464`, reference `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`, scorer `da687b83ba8ee44e17a50ad79f8783e02ac1c8388bc458884b99b1e46ac1a06d`.

U and B are unigram and bigram. The medians use matched percentiles. The tail counts percentiles strictly below 10 among draws with peers. Deltas are after minus before. Root strata use the realized lexical-root length in each arm.

## Changes across paired draws

Spelling and emitted IPA are compared on every draw. Projected-phone differences use pairs with complete projections in both arms. A draw can change several fields.

| Sample | Draws | Any field | Spelling | IPA | Projected phones / comparable | Projection eligibility | Root syllables | Winning attempt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 494 | 494 | 490 | 490/50000 | 0 | 0 | 491 |
| Before root 1 | 10710 | 494 | 494 | 490 | 490/10710 | 0 | 0 | 491 |
| Before root 2 | 26554 | 0 | 0 | 0 | 0/26554 | 0 | 0 | 0 |
| Before root 3 | 8769 | 0 | 0 | 0 | 0/8769 | 0 | 0 | 0 |
| Before root 4 | 2969 | 0 | 0 | 0 | 0/2969 | 0 | 0 | 0 |
| Before root 5+ | 998 | 0 | 0 | 0 | 0/998 | 0 | 0 | 0 |
| Seed 69212153 | 10000 | 120 | 120 | 118 | 118/10000 | 0 | 0 | 118 |
| Seed 101601885 | 10000 | 85 | 85 | 85 | 85/10000 | 0 | 0 | 85 |
| Seed 3921817393 | 10000 | 99 | 99 | 98 | 98/10000 | 0 | 0 | 99 |
| Seed 3948943232 | 10000 | 113 | 113 | 113 | 113/10000 | 0 | 0 | 113 |
| Seed 2089697863 | 10000 | 77 | 77 | 76 | 76/10000 | 0 | 0 | 76 |

Showing 20 of 494 changed draws in protocol order. The JSON lists every changed draw and its row index.
Each trace describes its winning root attempt. When different attempts win, the observations below compare two independently generated attempts. Explaining why selection changed requires evidence from matching attempts.

| Seed/draw | Before | After | Changed fields | Winning attempts and trace observations |
| --- | --- | --- | --- | --- |
| 69212153/90 | `poat` /pəʊt/ | `teb` /tʰɛb/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `t` · retry count changed · aspiration events differ |
| 69212153/218 | `hug` /hʌg/ | `dim` /dɪm/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `h`, after `d` · retry count changed |
| 69212153/349 | `gaut` /gaʊt/ | `gag` /gæg/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `aʊ`, after `æ` · retry count changed |
| 69212153/686 | `lurk` /lɚk/ | `vam` /væm/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `v` · retry count changed |
| 69212153/721 | `ell` /ɛl/ | `en` /ɛn/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 2, after 1) · `engineDraws` (after), syllable 1, coda 1 before `l`, after `n` · retry count changed |
| 69212153/797 | `yutch` /jʊtʃ/ | `cab` /kʰæb/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `j`, after `k` · retry count changed · aspiration events differ |
| 69212153/845 | `rawn` /rɔn/ | `hog` /hɑg/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `r`, after `h` · retry count changed |
| 69212153/1069 | `dair` /dɛr/ | `bod` /bɑd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `b` · retry count changed |
| 69212153/1121 | `lyph` /lɪf/ | `pit` /pʰɪt/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `l`, after `p` · retry count changed · aspiration events differ |
| 69212153/1183 | `feep` /fi:p/ | `yan` /jæn/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `f`, after `j` · retry count changed |
| 69212153/1293 | `seize` /si:z/ | `kin` /kʰi:n/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `k` · retry count changed · aspiration events differ |
| 69212153/1344 | `twee` /tʰwi:/ | `suy` /swi:/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `s` · retry count changed · aspiration events differ |
| 69212153/1347 | `guck` /gʌk/ | `mar` /mɑr/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `g`, after `m` · retry count changed |
| 69212153/1376 | `cell` /sɛl/ | `yak` /jæk/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `j` · retry count changed |
| 69212153/1414 | `kelle` /kʰɛl/ | `him` /hɪm/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `h` · retry count changed · aspiration events differ |
| 69212153/1425 | `toop` /tʰup/ | `lad` /læd/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `t`, after `l` · retry count changed · aspiration events differ |
| 69212153/1539 | `ode` /əʊd/ | `og` /ɑg/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `əʊ`, after `ɑ` · retry count changed |
| 69212153/1636 | `shaze` /ʃeɪz/ | `dog` /dɑg/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `ʃ`, after `d` · retry count changed |
| 69212153/1642 | `beak` /bi:k/ | `rel` /rɛl/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `b`, after `r` · retry count changed |
| 69212153/1664 | `dick` /dɪk/ | `bum` /bʌm/ | spelling, IPA, winning attempt, projected phones | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `d`, after `b` · retry count changed |

## Adjacent sound pairs in generated output

Across 50000 mutually projectable draws (0 excluded), before had 280994 adjacent tokens and after had 280994. Repeats count at every position within a word.

388 distinct pairs changed count. Up to five gains and five losses are shown. The JSON includes every observed pair and its share of each arm’s tokens.

| Sound pair | Before tokens | After tokens | Change in tokens | Before per 10,000 tokens | After per 10,000 tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| `IH P` | 659 | 674 | +15 | 23.452 | 23.986 |
| `AA R` | 1355 | 1368 | +13 | 48.222 | 48.684 |
| `AE G` | 273 | 285 | +12 | 9.716 | 10.143 |
| `K S` | 1706 | 1718 | +12 | 60.713 | 61.140 |
| `AE P` | 340 | 351 | +11 | 12.100 | 12.491 |
| `S IY` | 800 | 791 | -9 | 28.470 | 28.150 |
| `EY N` | 714 | 707 | -7 | 25.410 | 25.161 |
| `S IH` | 1966 | 1959 | -7 | 69.966 | 69.717 |
| `B OW` | 201 | 195 | -6 | 7.153 | 6.940 |
| `F EY` | 130 | 124 | -6 | 4.626 | 4.413 |

## Pooled

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 50000 | 0 | 2 | 47.980 | 43.948 | 6761/49998 | 50000 | 0 | 2 | 48.074 | 44.091 | 6744/49998 | 0.094 | 0.143 | -0.034 |
| 1 | 10710 | 0 | 0 | 51.026 | 54.282 | 686/10710 | 10710 | 0 | 0 | 51.582 | 55.001 | 669/10710 | 0.556 | 0.718 | -0.159 |
| 2 | 26554 | 0 | 0 | 49.932 | 44.597 | 3314/26554 | 26554 | 0 | 0 | 49.932 | 44.597 | 3314/26554 | 0.000 | 0.000 | 0.000 |
| 3 | 8769 | 0 | 0 | 44.367 | 36.710 | 1620/8769 | 8769 | 0 | 0 | 44.367 | 36.710 | 1620/8769 | 0.000 | 0.000 | 0.000 |
| 4 | 2969 | 0 | 0 | 33.273 | 27.698 | 780/2969 | 2969 | 0 | 0 | 33.273 | 27.698 | 780/2969 | 0.000 | 0.000 | 0.000 |
| 5+ | 998 | 0 | 2 | 29.426 | 21.000 | 361/996 | 998 | 0 | 2 | 29.426 | 21.000 | 361/996 | 0.000 | 0.000 | 0.000 |

## Guide metrics

Context for UCI, not thresholds. A UCI gain that comes with more dictionary words, duplicates or rare pairs needs a look at the words. T is the held-out phone trigram percentile (guide-metrics-v1, additive smoothing 0.1 over 40 outcomes). A rare pair is an adjacent pair found in at most 4 reference spellings' pronunciations; 488/45904 reference words (1.06%) contain one once their own vote is removed. Rare-pair, trigram and dictionary-pronunciation rates use projectable draws. Spelling and duplicate rates use every draw. Duplicates repeat an earlier draw of the same seed.

| Sample | Arm | T median | T < 10 | Rare pair | Dictionary pronunciation | Dictionary spelling | Duplicate spelling | Duplicate IPA |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pooled | before | 21.686 | 17187/49998 (34.38%) | 1048/50000 (2.10%) | 3552/50000 (7.10%) | 3153/50000 (6.31%) | 0.80% to 1.19% (mean 1.04%) per seed | 0.98% to 1.30% (mean 1.17%) per seed |
| Pooled | after | 21.743 | 17153/49998 (34.31%) | 1047/50000 (2.09%) | 3587/50000 (7.17%) | 3176/50000 (6.35%) | 0.80% to 1.19% (mean 1.03%) per seed | 0.92% to 1.31% (mean 1.14%) per seed |
| Seed 69212153 | before | 22.059 | 3377/10000 (33.77%) | 199/10000 (1.99%) | 714/10000 (7.14%) | 634/10000 (6.34%) | 119/10000 (1.19%) | 126/10000 (1.26%) |
| Seed 69212153 | after | 22.097 | 3366/10000 (33.66%) | 199/10000 (1.99%) | 731/10000 (7.31%) | 649/10000 (6.49%) | 119/10000 (1.19%) | 128/10000 (1.28%) |
| Seed 101601885 | before | 22.276 | 3380/10000 (33.80%) | 227/10000 (2.27%) | 722/10000 (7.22%) | 618/10000 (6.18%) | 95/10000 (0.95%) | 107/10000 (1.07%) |
| Seed 101601885 | after | 22.274 | 3381/10000 (33.81%) | 227/10000 (2.27%) | 726/10000 (7.26%) | 619/10000 (6.19%) | 93/10000 (0.93%) | 101/10000 (1.01%) |
| Seed 3921817393 | before | 21.651 | 3478/10000 (34.78%) | 224/10000 (2.24%) | 695/10000 (6.95%) | 641/10000 (6.41%) | 114/10000 (1.14%) | 123/10000 (1.23%) |
| Seed 3921817393 | after | 21.818 | 3463/10000 (34.63%) | 224/10000 (2.24%) | 709/10000 (7.09%) | 652/10000 (6.52%) | 112/10000 (1.12%) | 119/10000 (1.19%) |
| Seed 3948943232 | before | 20.558 | 3531/10000 (35.31%) | 204/10000 (2.04%) | 707/10000 (7.07%) | 638/10000 (6.38%) | 110/10000 (1.10%) | 130/10000 (1.30%) |
| Seed 3948943232 | after | 20.707 | 3522/10000 (35.22%) | 205/10000 (2.05%) | 709/10000 (7.09%) | 640/10000 (6.40%) | 110/10000 (1.10%) | 131/10000 (1.31%) |
| Seed 2089697863 | before | 21.610 | 3421/9998 (34.22%) | 194/10000 (1.94%) | 714/10000 (7.14%) | 622/10000 (6.22%) | 80/10000 (0.80%) | 98/10000 (0.98%) |
| Seed 2089697863 | after | 21.610 | 3421/9998 (34.22%) | 192/10000 (1.92%) | 712/10000 (7.12%) | 616/10000 (6.16%) | 80/10000 (0.80%) | 92/10000 (0.92%) |

Seed-to-seed spread of each arm and of the after − before change. Rates are in percent, changes in percentage points, trigram medians in percentile points.

| Metric | Before across seeds | After across seeds | Change across seeds | Pooled change |
| --- | --- | --- | --- | ---: |
| T median | 20.558 to 22.276 (mean 21.631) | 20.707 to 22.274 (mean 21.701) | -0.002 to 0.167 (mean 0.070) | 0.057 |
| T < 10 | 33.77% to 35.31% (mean 34.38%) | 33.66% to 35.22% (mean 34.31%) | -0.15 to +0.01 (mean -0.07) | -0.07 |
| Rare pair | 1.94% to 2.27% (mean 2.10%) | 1.92% to 2.27% (mean 2.09%) | -0.02 to +0.01 (mean -0.00) | -0.00 |
| Dictionary pronunciation | 6.95% to 7.22% (mean 7.10%) | 7.09% to 7.31% (mean 7.17%) | -0.02 to +0.17 (mean +0.07) | +0.07 |
| Dictionary spelling | 6.18% to 6.41% (mean 6.31%) | 6.16% to 6.52% (mean 6.35%) | -0.06 to +0.15 (mean +0.05) | +0.05 |
| Duplicate spelling | 0.80% to 1.19% (mean 1.04%) | 0.80% to 1.19% (mean 1.03%) | -0.02 to 0.00 (mean -0.01) | — |
| Duplicate IPA | 0.98% to 1.30% (mean 1.17%) | 0.92% to 1.31% (mean 1.14%) | -0.06 to +0.02 (mean -0.03) | — |

128 distinct rare pairs occur. The most frequent in each arm, by draws containing them:

| Arm | Sound pair | Reference spellings | Before draws | After draws |
| --- | --- | ---: | ---: | ---: |
| before | `NG AH` | 4 | 115 | 115 |
| before | `L L` | 3 | 88 | 88 |
| before | `ZH M` | 1 | 66 | 66 |
| before | `EH HH` | 0 | 51 | 51 |
| before | `NG EY` | 1 | 32 | 32 |
| before | `NG IY` | 3 | 32 | 32 |
| before | `NG OW` | 2 | 26 | 26 |
| before | `Y EY` | 4 | 25 | 25 |
| before | `V UW` | 2 | 24 | 25 |
| before | `Y AY` | 1 | 21 | 21 |
| after | `NG AH` | 4 | 115 | 115 |
| after | `L L` | 3 | 88 | 88 |
| after | `ZH M` | 1 | 66 | 66 |
| after | `EH HH` | 0 | 51 | 51 |
| after | `NG EY` | 1 | 32 | 32 |
| after | `NG IY` | 3 | 32 | 32 |
| after | `NG OW` | 2 | 26 | 26 |
| after | `V UW` | 2 | 24 | 25 |
| after | `Y EY` | 4 | 25 | 25 |
| after | `Y AY` | 1 | 21 | 21 |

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
| All | 0.036 to 0.259 (5 seeds) | 0.061 to 0.247 (5 seeds) | -0.080 to 0.010 (5 seeds) |
| 1 | 0.121 to 1.187 (5 seeds) | 0.298 to 1.476 (5 seeds) | -0.377 to 0.047 (5 seeds) |
| 2 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 3 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 4 | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |
| 5+ | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) | 0.000 to 0.000 (5 seeds) |

### Seed 69212153

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 48.076 | 44.153 | 1384/10000 | 10000 | 0 | 0 | 48.201 | 44.348 | 1376/10000 | 0.125 | 0.195 | -0.080 |
| 1 | 2120 | 0 | 0 | 51.498 | 55.014 | 135/2120 | 2120 | 0 | 0 | 52.079 | 56.490 | 127/2120 | 0.581 | 1.476 | -0.377 |
| 2 | 5337 | 0 | 0 | 50.634 | 45.325 | 687/5337 | 5337 | 0 | 0 | 50.634 | 45.325 | 687/5337 | 0.000 | 0.000 | 0.000 |
| 3 | 1729 | 0 | 0 | 42.760 | 34.175 | 329/1729 | 1729 | 0 | 0 | 42.760 | 34.175 | 329/1729 | 0.000 | 0.000 | 0.000 |
| 4 | 616 | 0 | 0 | 33.429 | 24.669 | 159/616 | 616 | 0 | 0 | 33.429 | 24.669 | 159/616 | 0.000 | 0.000 | 0.000 |
| 5+ | 198 | 0 | 0 | 28.804 | 19.734 | 74/198 | 198 | 0 | 0 | 28.804 | 19.734 | 74/198 | 0.000 | 0.000 | 0.000 |

### Seed 101601885

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.999 | 43.825 | 1346/10000 | 10000 | 0 | 0 | 48.035 | 43.886 | 1347/10000 | 0.036 | 0.061 | 0.010 |
| 1 | 2195 | 0 | 0 | 50.180 | 54.634 | 145/2195 | 2195 | 0 | 0 | 50.301 | 54.932 | 146/2195 | 0.121 | 0.298 | 0.046 |
| 2 | 5298 | 0 | 0 | 49.932 | 44.345 | 660/5298 | 5298 | 0 | 0 | 49.932 | 44.345 | 660/5298 | 0.000 | 0.000 | 0.000 |
| 3 | 1724 | 0 | 0 | 45.043 | 36.515 | 326/1724 | 1724 | 0 | 0 | 45.043 | 36.515 | 326/1724 | 0.000 | 0.000 | 0.000 |
| 4 | 578 | 0 | 0 | 34.129 | 29.033 | 146/578 | 578 | 0 | 0 | 34.129 | 29.033 | 146/578 | 0.000 | 0.000 | 0.000 |
| 5+ | 205 | 0 | 0 | 28.095 | 21.277 | 69/205 | 205 | 0 | 0 | 28.095 | 21.277 | 69/205 | 0.000 | 0.000 | 0.000 |

### Seed 3921817393

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 48.042 | 43.604 | 1342/10000 | 10000 | 0 | 0 | 48.085 | 43.826 | 1343/10000 | 0.044 | 0.222 | 0.010 |
| 1 | 2145 | 0 | 0 | 52.532 | 54.056 | 139/2145 | 2145 | 0 | 0 | 53.407 | 54.380 | 140/2145 | 0.874 | 0.324 | 0.047 |
| 2 | 5241 | 0 | 0 | 49.744 | 44.260 | 640/5241 | 5241 | 0 | 0 | 49.744 | 44.260 | 640/5241 | 0.000 | 0.000 | 0.000 |
| 3 | 1792 | 0 | 0 | 44.889 | 38.356 | 316/1792 | 1792 | 0 | 0 | 44.889 | 38.356 | 316/1792 | 0.000 | 0.000 | 0.000 |
| 4 | 613 | 0 | 0 | 31.728 | 27.338 | 164/613 | 613 | 0 | 0 | 31.728 | 27.338 | 164/613 | 0.000 | 0.000 | 0.000 |
| 5+ | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 209 | 0 | 0 | 27.378 | 19.626 | 83/209 | 0.000 | 0.000 | 0.000 |

### Seed 3948943232

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 0 | 47.741 | 43.648 | 1340/10000 | 10000 | 0 | 0 | 48.001 | 43.895 | 1334/10000 | 0.259 | 0.247 | -0.060 |
| 1 | 2096 | 0 | 0 | 50.462 | 54.056 | 127/2096 | 2096 | 0 | 0 | 51.649 | 55.135 | 121/2096 | 1.187 | 1.079 | -0.286 |
| 2 | 5359 | 0 | 0 | 49.757 | 44.394 | 658/5359 | 5359 | 0 | 0 | 49.757 | 44.394 | 658/5359 | 0.000 | 0.000 | 0.000 |
| 3 | 1759 | 0 | 0 | 42.908 | 35.744 | 329/1759 | 1759 | 0 | 0 | 42.908 | 35.744 | 329/1759 | 0.000 | 0.000 | 0.000 |
| 4 | 568 | 0 | 0 | 33.266 | 27.716 | 149/568 | 568 | 0 | 0 | 33.266 | 27.716 | 149/568 | 0.000 | 0.000 | 0.000 |
| 5+ | 218 | 0 | 0 | 30.918 | 25.257 | 77/218 | 218 | 0 | 0 | 30.918 | 25.257 | 77/218 | 0.000 | 0.000 | 0.000 |

### Seed 2089697863

| Root syllables | Before N | Unmapped/empty | No peers | U median | B median | B < 10 | After N | Unmapped/empty | No peers | U median | B median | B < 10 | Δ U median | Δ B median | Δ B tail (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 10000 | 0 | 2 | 47.935 | 44.417 | 1349/9998 | 10000 | 0 | 2 | 48.008 | 44.544 | 1344/9998 | 0.073 | 0.127 | -0.050 |
| 1 | 2154 | 0 | 0 | 49.610 | 54.100 | 140/2154 | 2154 | 0 | 0 | 50.050 | 54.499 | 135/2154 | 0.440 | 0.399 | -0.232 |
| 2 | 5319 | 0 | 0 | 49.837 | 44.971 | 669/5319 | 5319 | 0 | 0 | 49.837 | 44.971 | 669/5319 | 0.000 | 0.000 | 0.000 |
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
| 3921817393/0 | `knoll` /nəʊl/ · root 1 · `N OW L` · fold 2 / 414 peers · U 1.118 / 34.903 · B 1.006 / 63.164 · T -3.085 / 28.382 · dictionary pronunciation · dictionary spelling | `vab` /væb/ · root 1 · `V AE B` · fold 0 / 447 peers · U 1.105 / 21.700 · B 1.004 / 37.808 · T -4.089 / 2.685 | -25.357 |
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
| 69212153/4428 | `zob` /zɔb/ · root 1 · `Z AO B` · fold 4 / 394 peers · U 1.059 / 6.345 · B 1.000 / 3.046 · T -5.397 / 0.254 | `dil` /dɪl/ · root 1 · `D IH L` · fold 3 / 431 peers · U 1.240 / 98.260 · B 1.040 / 99.884 · T -2.429 / 84.571 · dictionary pronunciation | 96.838 | 0.039716 (different held-out models, folds 4 → 3) | Position 1 · `Z AO` 0/45888 → `D IH` 1369/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `z`, after `d` · retry count changed |
| 3948943232/3150 | `coise` /kʰɔɪz/ · root 1 · `K OY Z` · fold 3 / 431 peers · U 1.115 / 30.626 · B 1.001 / 1.856 · T -3.491 / 9.281 | `par` /pʰɑr/ · root 1 · `P AA R` · fold 1 / 401 peers · U 1.211 / 93.392 · B 1.023 / 96.633 · T -2.382 / 82.918 · dictionary pronunciation · dictionary spelling | 94.777 | 0.022206 (different held-out models, folds 3 → 1) | Position 1 · `K OY` 15/45888 → `P AA` 284/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `k`, after `p` · retry count changed · aspiration events differ |
| 3948943232/5025 | `joise` /dʒɔɪz/ · root 1 · `JH OY Z` · fold 1 / 401 peers · U 1.037 / 1.621 · B 1.001 / 6.733 · T -3.628 / 6.608 · dictionary pronunciation | `sis` /sɪs/ · root 1 · `S IH S` · fold 2 / 414 peers · U 1.299 / 99.879 · B 1.032 / 99.638 · T -2.548 / 74.034 · dictionary pronunciation · dictionary spelling | 92.905 | 0.031160 (different held-out models, folds 1 → 2) | Position 1 · `JH OY` 21/45888 → `S IH` 378/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `dʒ`, after `s` · retry count changed |
| 2089697863/9046 | `erve` /ɚv/ · root 1 · `ER V` · fold 1 / 73 peers · U 1.013 / 10.959 · B 1.000 / 2.740 · T -5.173 / 0.000 | `ack` /æk/ · root 1 · `AE K` · fold 2 / 55 peers · U 1.055 / 47.273 · B 1.003 / 90.000 · T -2.687 / 87.273 | 87.260 | 0.003100 (different held-out models, folds 1 → 2) | Position 1 · `ER V` 0/45888 → `AE K` 139/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɚ`, after `æ` · retry count changed |
| 3921817393/3540 | `woes` /wəʊz/ · root 1 · `W OW Z` · fold 1 / 401 peers · U 1.074 / 10.100 · B 1.002 / 14.339 · T -3.622 / 7.107 · dictionary pronunciation · dictionary spelling | `dis` /dɪs/ · root 1 · `D IH S` · fold 4 / 394 peers · U 1.252 / 99.365 · B 1.052 / 99.873 · T -1.891 / 99.365 · dictionary pronunciation · dictionary spelling | 85.534 | 0.050392 (different held-out models, folds 1 → 4) | Position 1 · `W OW` 12/45888 → `D IH` 1369/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `w`, after `d` · retry count changed |

#### Lower pair percentile

| Seed/draw | Before | After | Δ B percentile | Δ B raw | First changed pair in full dictionary | Winning attempts and trace observations |
| --- | --- | --- | ---: | ---: | --- | --- |
| 101601885/1875 | `imb` /ɪm/ · root 1 · `IH M` · fold 3 / 65 peers · U 1.075 / 66.154 · B 1.009 / 100.000 · T -2.782 / 80.000 | `oop` /up/ · root 1 · `UW P` · fold 4 / 68 peers · U 1.020 / 7.353 · B 1.000 / 1.471 · T -5.065 / 4.412 | -98.529 | -0.008504 (different held-out models, folds 3 → 4) | Position 1 · `IH M` 398/45888 → `UW P` 1/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ɪ`, after `u` · retry count changed |
| 3921817393/3733 | `onne` /ʌn/ · root 1 · `AH N` · fold 4 / 68 peers · U 1.115 / 82.353 · B 1.018 / 100.000 · T -1.810 / 100.000 | `ash` /æʃ/ · root 1 · `AE SH` · fold 4 / 68 peers · U 1.024 / 12.500 · B 1.000 / 6.618 · T -3.896 / 25.735 · dictionary pronunciation · dictionary spelling | -93.382 | -0.018400 | Position 1 · `AH N` 885/45888 → `AE SH` 7/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `ʌ`, after `æ` · retry count changed |
| 3948943232/3114 | `sir` /sɚ/ · root 1 · `S ER` · fold 1 / 73 peers · U 1.141 / 97.945 · B 1.004 / 92.466 · T -2.412 / 96.575 · dictionary pronunciation · dictionary spelling | `vue` /vu/ · root 1 · `V UW` · fold 3 / 65 peers · U 1.035 / 36.923 · B 1.000 / 0.769 · T -5.502 / 0.000 · rare `V UW` | -91.697 | -0.004377 (different held-out models, folds 1 → 3) | Position 1 · `S ER` 197/45888 → `V UW` 1/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `s`, after `v` · retry count changed |
| 3921817393/3699 | `ack` /æk/ · root 1 · `AE K` · fold 2 / 55 peers · U 1.055 / 47.273 · B 1.003 / 90.000 · T -2.687 / 87.273 | `irm` /ɚm/ · root 1 · `ER M` · fold 2 / 55 peers · U 1.022 / 9.091 · B 1.000 / 9.091 · T -4.438 / 21.818 | -80.909 | -0.003072 | Position 1 · `AE K` 139/45888 → `ER M` 1/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, nucleus 1 before `æ`, after `ɚ` · retry count changed |
| 2089697863/3827 | `pear` /pɛr/ · root 1 · `P EH R` · fold 2 / 414 peers · U 1.218 / 91.908 · B 1.017 / 92.150 · T -2.241 / 93.116 · dictionary pronunciation · dictionary spelling | `mog` /mɔg/ · root 1 · `M AO G` · fold 0 / 447 peers · U 1.102 / 20.134 · B 1.002 / 18.568 · T -3.105 / 22.595 | -73.582 | -0.015002 (different held-out models, folds 2 → 0) | Position 1 · `P EH` 248/45888 → `M AO` 87/45888 | Different winning attempts (before 1, after 0) · `engineDraws` (after), syllable 1, onset 1 before `p`, after `m` · retry count changed · aspiration events differ |

### Before root 2

#### Higher pair percentile

No movers in this direction.

#### Lower pair percentile

No movers in this direction.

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
