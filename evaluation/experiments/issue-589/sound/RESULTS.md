# Sound results

Each profile has 50,000 paired development draws. The first proposal includes sound rejections and writer vetoes. Target off retains the sound-count test. Lower root total variation (TV) means greater distributional resemblance to the specified CMU root reference.

| Profile | Observation | Phone TV | Vowel → next TV | Previous → vowel TV | Interlude TV |
|---|---|---:|---:|---:|---:|
| lexicon-bare | First proposal | 0.0315 | 0.3106 | 0.2450 | 0.5438 |
| lexicon-bare | Control | 0.0320 | 0.3070 | 0.2299 | 0.5426 |
| lexicon-bare | Target off | 0.0284 | 0.3041 | 0.2394 | 0.5329 |
| lexicon-bare | Respell | 0.0306 | 0.3064 | 0.2309 | 0.5432 |
| lexicon-default | First proposal | 0.0329 | 0.3126 | 0.2351 | 0.5412 |
| lexicon-default | Control | 0.0349 | 0.3094 | 0.2343 | 0.5459 |
| lexicon-default | Target off | 0.0303 | 0.3058 | 0.2313 | 0.5317 |
| lexicon-default | Respell | 0.0342 | 0.3094 | 0.2338 | 0.5464 |
| text-bare | First proposal | 0.1150 | 0.4385 | 0.3871 | 0.5842 |
| text-bare | Control | 0.1087 | 0.4271 | 0.3737 | 0.5707 |
| text-bare | Target off | 0.1103 | 0.4208 | 0.3664 | 0.5602 |
| text-bare | Respell | 0.1117 | 0.4269 | 0.3728 | 0.5694 |
| text-default | First proposal | 0.1160 | 0.4431 | 0.3892 | 0.5900 |
| text-default | Control | 0.1093 | 0.4308 | 0.3756 | 0.5765 |
| text-default | Target off | 0.1113 | 0.4252 | 0.3689 | 0.5646 |
| text-default | Respell | 0.1124 | 0.4306 | 0.3749 | 0.5754 |

The next table compares each chooser directly with the unfiltered 50,000-root sample for its profile. Each cell lists TV for phones, vowel → next, previous → vowel and interludes in that order.

| Profile | Control vs first | Off vs first | Respell vs first |
|---|---|---|---|
| lexicon-bare | 0.024 / 0.090 / 0.075 / 0.196 | 0.008 / 0.025 / 0.025 / 0.064 | 0.024 / 0.086 / 0.073 / 0.184 |
| lexicon-default | 0.023 / 0.090 / 0.072 / 0.196 | 0.008 / 0.023 / 0.024 / 0.062 | 0.023 / 0.084 / 0.071 / 0.182 |
| text-bare | 0.028 / 0.112 / 0.090 / 0.252 | 0.013 / 0.049 / 0.045 / 0.135 | 0.025 / 0.100 / 0.083 / 0.238 |
| text-default | 0.028 / 0.111 / 0.089 / 0.253 | 0.013 / 0.049 / 0.045 / 0.135 | 0.025 / 0.099 / 0.082 / 0.238 |

The target-off arm is closer to the English reference than control in 13 of the 16 pooled profile/family comparisons. The exceptions are the previous-sound-to-vowel family in bare lexicon and the phone marginal in both text profiles. In these three families all five streams agree on the direction. The first-to-off comparison still changes the lexical root on 1,572 of 50,000 morphology-enabled lexicon draws, 1,665 bare lexicon draws and 2,837 draws in each text profile.

## Surface pair quality

The rare-pair reference rate is 1.06% (488 of 45,904 ordinary dictionary rows). Each generated profile and arm supplied 50,000 projectable surfaces. Higher dictionary-matched pair percentiles indicate greater positional typicality.

| Profile | Control / off / respell median pair percentile | Control / off / respell rare-pair word rate | Paired mean rank change, respell − control (seed range) |
|---|---|---|---:|
| lexicon-bare | 44.55 / 48.77 / 44.60 | 1.47% / 1.44% / 1.49% | +0.144 (+0.097 to +0.187) |
| lexicon-default | 41.75 / 45.01 / 42.03 | 2.60% / 2.93% / 2.57% | +0.159 (-0.171 to +0.366) |
| text-bare | 58.81 / 62.96 / 59.98 | 0.75% / 0.74% / 0.75% | +0.676 (+0.548 to +0.779) |
| text-default | 54.76 / 57.60 / 55.45 | 2.73% / 3.04% / 2.77% | +0.464 (+0.316 to +0.548) |

The control and target-off bare lexicon outputs agree in both spelling and E2-mapped root phones on 35,005 of 50,000 draws. Their consonant–vowel shapes agree on 49,070. The older #589 measurement reported 35,785 and 49,199 respectively on its earlier engine/revision.

An independent Python recount reproduced all four observed root-phone TVs and all three rare-word numerators on each of two full primary streams (lexicon-bare seed 772709128 and text-default seed 1665836705).

## One-parameter refit

The exploratory 6,000-draw lexicon-bare vowel screen identified initial /aɪ/ in multisyllabic roots as the largest increase in absolute distance from the corpus position marginal under respelling. The subsequent 30,000-draw calibration accounts for the actual final consonant in the initial onset, or for an empty onset. It gives the following observed and expected proportions among eligible multisyllables.

| Observation | Count / eligible | Observed | Expected for observed onsets |
|---|---:|---:|---:|
| First proposal | 1,155 / 23,608 | 4.89% | 4.77% |
| Control | 1,253 / 23,608 | 5.31% | 4.75% |
| Target off | 1,152 / 23,608 | 4.88% | 4.76% |
| Respell | 1,382 / 23,608 | 5.85% | 4.75% |

Respelling increased the excess over both control and first proposal in all three calibration streams. The unfiltered excess changed sign across seeds. The experimental calibration therefore applies only to the respell policy. Its expected-to-observed odds ratio multiplies the /aɪ/ weight in initial multisyllable exact and class onset-to-vowel rows by 0.8014 (unclamped ratio 0.8014, allowed interval 0.80–1.25). Normalization reallocates the mass across the original outcomes. No transition, syllable count, stress rule or writer rule was fitted.

The table gives matched before/after changes on the final two development seeds of each profile. Rank differences use the arm means over scoreable draws. Each seed contributes 10,000 paired words. “First excess” and “selected excess” are percentage points above the expected /aɪ/ share for that arm’s observed onsets.

| Profile | Seed | First excess, before → after | Selected excess, before → after | Δ phone / vowel-next / prev-vowel / interlude TV | Δ mean pair percentile | Δ rare words |
|---|---:|---:|---:|---|---:|---:|
| lexicon-bare | 1498885173 | +0.30 → -0.68 | +1.04 → -0.14 | +0.0016 / -0.0005 / -0.0001 / +0.0005 | +0.019 | -7 |
| lexicon-bare | 1696751198 | +0.48 → -0.79 | +1.13 → -0.23 | +0.0003 / -0.0023 / -0.0024 / -0.0017 | +0.176 | +3 |
| lexicon-default | 2089697863 | +0.26 → -0.44 | +1.15 → +0.44 | -0.0001 / -0.0016 / -0.0018 / -0.0033 | +0.047 | -7 |
| lexicon-default | 3948943232 | +0.53 → -0.21 | +1.24 → +0.46 | -0.0008 / +0.0002 / -0.0001 / -0.0013 | +0.189 | +16 |
| text-bare | 1665836705 | +0.85 → -0.37 | +1.60 → -0.04 | -0.0014 / -0.0004 / -0.0018 / -0.0072 | -0.008 | +1 |
| text-bare | 1999736106 | +0.30 → -0.90 | +0.73 → -0.18 | -0.0003 / -0.0016 / -0.0015 / -0.0006 | +0.024 | +1 |
| text-default | 1665836705 | +0.85 → -0.37 | +1.57 → -0.10 | -0.0016 / -0.0002 / -0.0019 / -0.0076 | -0.029 | +3 |
| text-default | 1999736106 | +0.30 → -0.90 | +0.67 → -0.27 | -0.0002 / -0.0009 / -0.0015 / +0.0008 | +0.048 | +0 |

The refit brought the chosen /aɪ/ share closer to its reference in all eight confirmation streams. Its residual was between −0.27 and +0.46 percentage points. Its first proposals fell below expectation in all eight, and the absolute first-proposal gap grew in five. The previous-sound-to-vowel TV improved on all eight streams. Changes in mean surface pair percentile ranged from −0.030 to +0.189, and rare-pair words changed by −7 to +16 per 10,000. The original respell spelling and IPA fingerprints reproduce the primary projections across all 80,000 confirmation draws.

Retain the original shared sound tables. The measured excess arises primarily after the written chooser acts. The one-parameter correction is a reproducible option for a future respell-only evaluation if that policy advances. Its effect on the intended vowel is repeatable, while broader sound and reader benefits remain uncertain.

For example, at lexicon-bare seed 2380207674, draw 147, the control returned *shishat* /ˈʃɪ.ʃət/ from attempt 1. On attempt 0 the respell arm tried *miken* (letter penalty 0.5) and then *michean* (zero penalty), retaining /ˌmaɪˈkɛn/. At text-default seed 4167471042, draw 3, an alternate *hiefa* reduced *hifa*’s letter penalty from 1 to 0.5, retaining /ˈhaɪ.fə/ on attempt 9. The control reached *ester* /ˈɛ.stɚ/ on attempt 10. The replay file records the retained root, both scores and the acceptance reason for each spelling.
