# X2 on the merged X5 base

**Decision. Advance early primary eligibility to blinded listening.** The validation gates passed. The experiment stops at the four presets.

Base `bdf494fa817f60adbdf1513367baa04c3c6ceb71`. The four presets used 200,000 paired keys and 800,000 final words across the two lexicon profiles, five development folds, and both target conditions. Stress fits used 80,000 first proposals per held-out development model.

**Development advanced C Early primary.** Its worse of the two production polysyllabic UCI gains was +0.777 points. The presets settled the choice, so the parameter-search budget remained unused.

The late template passed its gates. Early primary ranked higher and retained about 12 percentage points more raw rimes than the late template in each production profile. Adding secondary eligibility preserved about 0.2 additional percentage points bare and 0.1 with affixes enabled. It lowered paired polysyllabic UCI by 1.11 and 1.02 points, respectively. The decreases were 1.01 and 0.87 points on keys with the same winning attempt.

## Production and control results

### control · lexicon-bare

| Arm | Writer survival | Retained surface survival | Poly UCI Δ vs A | Positive folds | Mean attempts | Fallback | Unique spelling | Unique IPA | Untraced words/s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A Incumbent | 84,082/107,561 (78.17%) | 79,938/107,561 (74.32%) | — | — | 2.027 | 1.82% | 95.62% | 96.15% | 9,715 |
| B Late template | 83,071/107,561 (77.23%) | 78,071/107,561 (72.58%) | +0.85 | 5/5 | 2.027 | 1.82% | 95.58% | 96.12% | 9,819 |
| C Early primary | 95,809/107,561 (89.07%) | 90,869/107,561 (84.48%) | +0.96 | 5/5 | 2.026 | 1.80% | 95.27% | 95.97% | 9,827 |
| D Early primary + secondary | 96,138/107,561 (89.38%) | 91,174/107,561 (84.76%) | -0.31 | 0/5 | 2.026 | 1.80% | 95.26% | 96.00% | 9,822 |

| Arm | First lexical survival after root primary repair | All lexical survival after repair | Selected lexical survival after repair | Primary repair first-change slots | Early redraw attempts | Planned / retained secondary roots | Mean written letters |
| --- | --- | --- | --- | ---: | ---: | --- | ---: |
| A | 90,755/107,561 (84.38%) | 180,763/225,224 (80.26%) | 94,731/107,561 (88.07%) | 12,604 | 0 | 23.64% / 23.64% | 6.603 |
| B | 90,861/107,561 (84.47%) | 180,988/225,224 (80.36%) | 94,761/107,561 (88.10%) | 12,574 | 0 | 23.48% / 16.80% | 6.595 |
| C | 102,361/107,561 (95.17%) | 201,867/225,054 (89.70%) | 107,334/107,561 (99.79%) | 0 | 25,668 | 23.47% / 16.75% | 6.577 |
| D | 102,360/107,561 (95.16%) | 201,793/224,982 (89.69%) | 107,334/107,561 (99.79%) | 0 | 33,104 | 23.47% / 23.47% | 6.584 |

| Arm | First realized surface | All realized surfaces | Selected retained surface |
| --- | --- | --- | --- |
| A | 76,334/107,561 (70.97%) | 96,128/134,953 (71.23%) | 79,938/107,561 (74.32%) |
| B | 74,477/107,561 (69.24%) | 93,669/134,953 (69.41%) | 78,071/107,561 (72.58%) |
| C | 86,160/107,561 (80.10%) | 108,514/134,988 (80.39%) | 90,869/107,561 (84.48%) |
| D | 86,469/107,561 (80.39%) | 108,904/134,988 (80.68%) | 91,174/107,561 (84.76%) |

First and all count executed proposals. The per-stage totals in the score data report writer and surface only for attempts that reach them. Affixed surface survival refers to the root after removing phones appended by a zero-syllable affix. Raw snapshots begin after the experimental redraw.

### control · lexicon-default

| Arm | Writer survival | Retained surface survival | Poly UCI Δ vs A | Positive folds | Mean attempts | Fallback | Unique spelling | Unique IPA | Untraced words/s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A Incumbent | 88,001/107,218 (82.08%) | 83,733/107,218 (78.10%) | — | — | 2.024 | 1.80% | 98.85% | 99.01% | 9,181 |
| B Late template | 87,295/107,218 (81.42%) | 82,085/107,218 (76.56%) | +0.59 | 5/5 | 2.024 | 1.80% | 98.86% | 99.00% | 9,254 |
| C Early primary | 99,963/107,218 (93.23%) | 94,793/107,218 (88.41%) | +0.74 | 5/5 | 2.023 | 1.79% | 98.74% | 98.96% | 9,282 |
| D Early primary + secondary | 100,165/107,218 (93.42%) | 94,986/107,218 (88.59%) | -0.31 | 0/5 | 2.023 | 1.78% | 98.74% | 98.98% | 9,257 |

| Arm | First lexical survival after root primary repair | All lexical survival after repair | Selected lexical survival after repair | Primary repair first-change slots | Early redraw attempts | Planned / retained secondary roots | Mean written letters |
| --- | --- | --- | --- | ---: | ---: | --- | ---: |
| A | 90,583/107,218 (84.48%) | 180,355/224,614 (80.30%) | 94,441/107,218 (88.08%) | 12,575 | 0 | 23.76% / 23.76% | 7.723 |
| B | 90,609/107,218 (84.51%) | 180,558/224,614 (80.39%) | 94,364/107,218 (88.01%) | 12,652 | 0 | 23.74% / 17.21% | 7.709 |
| C | 102,212/107,218 (95.33%) | 201,494/224,470 (89.76%) | 107,016/107,218 (99.81%) | 0 | 25,640 | 23.74% / 17.13% | 7.691 |
| D | 102,211/107,218 (95.33%) | 201,448/224,428 (89.76%) | 107,016/107,218 (99.81%) | 0 | 32,836 | 23.74% / 23.74% | 7.693 |

| Arm | First realized surface | All realized surfaces | Selected retained surface |
| --- | --- | --- | --- |
| A | 72,269/95,492 (75.68%) | 92,156/121,399 (75.91%) | 83,733/107,218 (78.10%) |
| B | 70,714/95,492 (74.05%) | 90,131/121,399 (74.24%) | 82,085/107,218 (76.56%) |
| C | 81,459/95,492 (85.30%) | 103,881/121,436 (85.54%) | 94,793/107,218 (88.41%) |
| D | 81,624/95,485 (85.48%) | 104,110/121,440 (85.73%) | 94,986/107,218 (88.59%) |

First and all count executed proposals. The per-stage totals in the score data report writer and surface only for attempts that reach them. Affixed surface survival refers to the root after removing phones appended by a zero-syllable affix. Raw snapshots begin after the experimental redraw.

### production · lexicon-bare

| Arm | Writer survival | Retained surface survival | Poly UCI Δ vs A | Positive folds | Mean attempts | Fallback | Unique spelling | Unique IPA | Untraced words/s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A Incumbent | 84,690/107,561 (78.74%) | 80,607/107,561 (74.94%) | — | — | 2.962 | 2.86% | 96.40% | 96.21% | 6,685 |
| B Late template | 83,775/107,561 (77.89%) | 78,815/107,561 (73.27%) | +0.83 | 5/5 | 2.960 | 2.83% | 96.41% | 96.20% | 6,762 |
| C Early primary | 96,616/107,561 (89.82%) | 91,680/107,561 (85.24%) | +0.90 | 5/5 | 2.968 | 2.81% | 96.26% | 96.00% | 6,813 |
| D Early primary + secondary | 96,866/107,561 (90.06%) | 91,884/107,561 (85.43%) | -0.22 | 0/5 | 2.979 | 2.86% | 96.26% | 96.01% | 6,795 |

| Arm | First lexical survival after root primary repair | All lexical survival after repair | Selected lexical survival after repair | Primary repair first-change slots | Early redraw attempts | Planned / retained secondary roots | Mean written letters |
| --- | --- | --- | --- | ---: | ---: | --- | ---: |
| A | 90,755/107,561 (84.38%) | 265,611/326,603 (81.33%) | 94,509/107,561 (87.87%) | 12,817 | 0 | 24.05% / 24.05% | 6.750 |
| B | 90,861/107,561 (84.47%) | 265,442/326,101 (81.40%) | 94,632/107,561 (87.98%) | 12,692 | 0 | 24.34% / 17.25% | 6.747 |
| C | 102,361/107,561 (95.17%) | 297,164/325,965 (91.16%) | 107,318/107,561 (99.77%) | 0 | 37,403 | 24.25% / 17.18% | 6.731 |
| D | 102,360/107,561 (95.16%) | 298,608/327,477 (91.18%) | 107,321/107,561 (99.78%) | 0 | 48,577 | 24.06% / 24.06% | 6.733 |

| Arm | First realized surface | All realized surfaces | Selected retained surface |
| --- | --- | --- | --- |
| A | 76,334/107,561 (70.97%) | 159,087/219,286 (72.55%) | 80,607/107,561 (74.94%) |
| B | 74,477/107,561 (69.24%) | 154,693/218,803 (70.70%) | 78,815/107,561 (73.27%) |
| C | 86,160/107,561 (80.10%) | 180,315/219,736 (82.06%) | 91,680/107,561 (85.24%) |
| D | 86,469/107,561 (80.39%) | 182,058/220,895 (82.42%) | 91,884/107,561 (85.43%) |

First and all count executed proposals. The per-stage totals in the score data report writer and surface only for attempts that reach them. Affixed surface survival refers to the root after removing phones appended by a zero-syllable affix. Raw snapshots begin after the experimental redraw.

### production · lexicon-default

| Arm | Writer survival | Retained surface survival | Poly UCI Δ vs A | Positive folds | Mean attempts | Fallback | Unique spelling | Unique IPA | Untraced words/s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A Incumbent | 88,243/107,218 (82.30%) | 84,021/107,218 (78.36%) | — | — | 2.935 | 2.80% | 99.11% | 99.01% | 6,434 |
| B Late template | 87,685/107,218 (81.78%) | 82,571/107,218 (77.01%) | +0.61 | 5/5 | 2.935 | 2.80% | 99.11% | 99.01% | 6,516 |
| C Early primary | 100,415/107,218 (93.65%) | 95,354/107,218 (88.93%) | +0.78 | 5/5 | 2.942 | 2.79% | 99.06% | 98.93% | 6,525 |
| D Early primary + secondary | 100,539/107,218 (93.77%) | 95,452/107,218 (89.03%) | -0.24 | 0/5 | 2.957 | 2.82% | 99.06% | 98.96% | 6,531 |

| Arm | First lexical survival after root primary repair | All lexical survival after repair | Selected lexical survival after repair | Primary repair first-change slots | Early redraw attempts | Planned / retained secondary roots | Mean written letters |
| --- | --- | --- | --- | ---: | ---: | --- | ---: |
| A | 90,583/107,218 (84.48%) | 262,003/322,540 (81.23%) | 94,266/107,218 (87.92%) | 12,729 | 0 | 23.54% / 23.54% | 7.836 |
| B | 90,609/107,218 (84.51%) | 261,892/322,112 (81.30%) | 94,331/107,218 (87.98%) | 12,662 | 0 | 24.06% / 17.32% | 7.825 |
| C | 102,212/107,218 (95.33%) | 293,050/321,826 (91.06%) | 106,996/107,218 (99.79%) | 0 | 36,968 | 24.09% / 17.22% | 7.810 |
| D | 102,211/107,218 (95.33%) | 294,837/323,594 (91.11%) | 106,994/107,218 (99.79%) | 0 | 47,629 | 23.79% / 23.79% | 7.810 |

| Arm | First realized surface | All realized surfaces | Selected retained surface |
| --- | --- | --- | --- |
| A | 62,997/84,200 (74.82%) | 124,900/164,988 (75.70%) | 84,021/107,218 (78.36%) |
| B | 61,560/84,188 (73.12%) | 122,083/164,929 (74.02%) | 82,571/107,218 (77.01%) |
| C | 70,676/84,115 (84.02%) | 140,625/164,984 (85.24%) | 95,354/107,218 (88.93%) |
| D | 70,771/84,045 (84.21%) | 141,914/166,013 (85.48%) | 95,452/107,218 (89.03%) |

First and all count executed proposals. The per-stage totals in the score data report writer and surface only for attempts that reach them. Affixed surface survival refers to the root after removing phones appended by a zero-syllable affix. Raw snapshots begin after the experimental redraw.

## Held-out fitted rimes

| Population | Roots | Root boundaries with more than one licensed split | Ambiguous rime identities | Observed zero | Unmarked | Roots with secondary |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| dictionary/inferred | 20,851 | 30,261/33,187 | 4,123 | 25,231 | 0 | 7,389 |
| production/lexicon-bare/A/inferred | 50,000 | 57,162/57,561 | 1,341 | 0 | 45,492 | 12,023 |
| production/lexicon-bare/B/inferred | 50,000 | 57,160/57,561 | 1,303 | 0 | 48,912 | 8,626 |
| production/lexicon-bare/C/inferred | 50,000 | 57,145/57,561 | 1,238 | 0 | 48,951 | 8,588 |
| production/lexicon-bare/D/inferred | 50,000 | 57,151/57,561 | 1,275 | 0 | 45,491 | 12,030 |
| production/lexicon-default/A/inferred | 50,000 | 56,837/57,218 | 1,328 | 0 | 45,372 | 11,768 |
| production/lexicon-default/B/inferred | 50,000 | 56,844/57,218 | 1,319 | 0 | 48,485 | 8,662 |
| production/lexicon-default/C/inferred | 50,000 | 56,842/57,218 | 1,255 | 0 | 48,537 | 8,609 |
| production/lexicon-default/D/inferred | 50,000 | 56,844/57,218 | 1,286 | 0 | 45,234 | 11,893 |

The dictionary and generated roots use audited-min3 boundaries for the matched comparison. The JSON also keeps generator-supplied splits. The means below weight each shared syllable-count, slot-position and stress stratum by its held-out dictionary slot count. Lower bits indicate a higher probability under the fitted reference. Observed zero and unmarked are separate tallies and do not enter the shared primary/secondary means.

| Comparison | Mark | Reference slots | Held-out CMU bits | A | B | C | D |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| control/lexicon-bare/inferred | primary | 20,332 | 6.212 | 6.746 | 6.752 | 6.612 | 6.610 |
| control/lexicon-bare/inferred | secondary | 7,204 | 6.264 | 6.968 | 7.003 | 6.999 | 6.996 |
| control/lexicon-bare/supplied | primary | 20,332 | 6.212 | 7.941 | 7.920 | 7.825 | 7.825 |
| control/lexicon-bare/supplied | secondary | 7,204 | 6.264 | 7.529 | 7.593 | 7.590 | 7.537 |
| control/lexicon-default/inferred | primary | 20,328 | 6.212 | 6.724 | 6.735 | 6.611 | 6.611 |
| control/lexicon-default/inferred | secondary | 7,200 | 6.263 | 7.073 | 6.981 | 6.981 | 6.978 |
| control/lexicon-default/supplied | primary | 20,328 | 6.212 | 7.951 | 7.952 | 7.860 | 7.860 |
| control/lexicon-default/supplied | secondary | 7,200 | 6.263 | 7.664 | 7.520 | 7.523 | 7.537 |
| production/lexicon-bare/inferred | primary | 20,328 | 6.212 | 6.771 | 6.784 | 6.639 | 6.638 |
| production/lexicon-bare/inferred | secondary | 7,204 | 6.264 | 6.946 | 6.994 | 6.999 | 7.006 |
| production/lexicon-bare/supplied | primary | 20,328 | 6.212 | 8.048 | 8.041 | 7.934 | 7.928 |
| production/lexicon-bare/supplied | secondary | 7,204 | 6.264 | 7.523 | 7.581 | 7.566 | 7.538 |
| production/lexicon-default/inferred | primary | 20,328 | 6.212 | 6.754 | 6.765 | 6.637 | 6.637 |
| production/lexicon-default/inferred | secondary | 7,173 | 6.259 | 7.102 | 7.043 | 7.015 | 7.019 |
| production/lexicon-default/supplied | primary | 20,328 | 6.212 | 8.029 | 8.033 | 7.924 | 7.926 |
| production/lexicon-default/supplied | secondary | 7,173 | 6.259 | 7.625 | 7.596 | 7.559 | 7.537 |

## Verification

- 20,000 byte-equivalent full traces versus the pristine base. 8,000 traced/untraced output comparisons, 58,465 unchanged ordinary segment rolls on paired attempt prefixes and 1,114 sampled redraw events.
- 80 full-trace same-attempt and winner-switch witnesses replayed from the 64-bit word keys. The 50,000 bare-production incumbent spellings and supplied roots also matched archive/pr-568.
- 135,517 winning first attempts with affixes replayed to complete the first-attempt surface count.
- 0 writer rime flags and 51 root-edge flags explained by assembled-word repair. 0 root-edge flags lacked that provenance.
- The complete `npm run check` passed on the experimental export with the pinned Git base and local socket access. It covered lint, type checks, both bounded models, 1,413 generator and evaluation tests, and 347 review tests. [Full check log](logs/check-final.log)
- Listening sheets contain randomized stimuli for human review.

The summary JSON includes paired UCI denominators, losses, wins, ties, length and secondary-stress strata, schwa share, retry histograms, and fold-level means. The primary UCI gate uses the mean paired final-word bigram percentile difference among roots of two or more syllables. The positional guide strips stress marks.

## Untouched validation seeds

Development advanced **C Early primary**. Validation generated 400,000 returned words at 200,000 keys, paired against A. The template used all five development folds for training.

| Profile and targets | Polysyllabic keys scored | UCI mean Δ | Positive folds | Surface rime survival A → finalist | Throughput Δ |
| --- | ---: | ---: | ---: | --- | ---: |
| control/lexicon-bare | 39,364 | +1.11 | 5/5 | 74.57% → 84.57% | +1.63% |
| control/lexicon-default | 39,370 | +0.75 | 5/5 | 77.90% → 88.52% | +2.15% |
| production/lexicon-bare | 39,365 | +1.11 | 5/5 | 75.05% → 85.42% | +1.64% |
| production/lexicon-default | 39,368 | +0.62 | 5/5 | 78.13% → 89.02% | +3.23% |

Passed gates. productionQuality, controlQuality, fallback, retries, diversity, legality, perf.

### Secondary stress on validation words

The positional UCI score omits stress. These measurements use the retained root. The fitted X5 rime comparison uses the same inferred boundaries for both populations. Lower bits means the observed rimes were more probable under the reference.

| Production profile | Roots with secondary stress, A → finalist | Primary rime bits, A → finalist | Secondary rime bits, A → finalist |
| --- | ---: | ---: | ---: |
| lexicon-bare | 24.07% → 17.47% | 6.749 → 6.619 | 6.960 → 7.022 |
| lexicon-default | 23.59% → 17.08% | 6.757 → 6.641 | 7.003 → 7.048 |

Both profiles show a closer fit for primary rimes, a slightly worse fit for secondary rimes, and fewer roots retaining secondary stress. Listen for the rhythm of longer words. [Blinded spelling and IPA pairs](../validation/blind.md)

Validation contains 40 full-trace replay cases. The early-versus-late guardrails use development, which contained both arms. Validation includes the incumbent and the development finalist.
