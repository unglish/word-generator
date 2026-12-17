# Quality comparison: candidate-f330ddb9ab7f

Original baseline: merge-base-f330ddb9ab7f. Cohort: development.

| Role | Run | Generator commit | Generator state | Source digest |
|---|---|---|---|---|
| baseline | merge-base-f330ddb9ab7f | f330ddb9ab7fda62e9ccf51ad71f1defe097a998 | clean | 39de106a7d3fd929d98d2f70d6132ded0127719ff88dc4974c9b6c2cbca3061a |
| candidate | candidate-f330ddb9ab7f | f330ddb9ab7fda62e9ccf51ad71f1defe097a998 | dirty (uncommitted generator changes) | 0618ec6221cc57d166d2db6c714d5719bdfdf7d7cf29be5d4f49cd2292eb93ad |

These are sample observations, not paired words or human-quality proof. A change to how a stage draws can change that stage's later choices in the word. With per-stage random streams (#556) on both sides, under the same stream scheme, the other stages' draws stay the same while the same root attempt is selected; when either run predates them, it can change every later word in the stream. Replicate ranges describe variation across seed streams; they are not confidence intervals. Zero observed invariant violations does not prove the invariant for every possible output. No automatic pass/fail judgment is made.

Rates show hits/eligible words; n/a means no eligible words. Deltas are percentage points (candidate minus reference). Changing eligibility and output composition can change aggregate rates; inspect the strata and count distributions in the JSON report. Directions describe individual diagnostics, not an overall quality score.

Protocol: 3f8db814dbb94350e2dd189dca2be5f54b8849ac609e2d0f58d21a3198ead464. Evaluator: 7ab66f1d33e6edff52ffe809088db43b0c9c024dcb201dbd97ab997b8f9c0c5a. Reference: 2669317aea2346f807b92e83d58eba05f41f132133623a177c34538ebd86a394.

## lexicon-default

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 47964.000 | 47879.000 | -85.000 |
| Mean letters | 7.931 | 7.929 | -0.002 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.007029 | 0.006787 | -0.000243 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.055002 | 0.052612 | -0.002390 |
| trigrams / missingReferenceMass | 0.007618 | 0.007751 | 0.000133 |
| trigrams / unseenGeneratedMass | 0.010760 | 0.010727 | -0.000033 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/43617 (0.000%) | 0/43617 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Polysyllables with multiple primary stresses / lower | 0/43617 (0.000%) | 0/43617 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/25883 (0.000%) | 0/25883 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 6300/23004 (27.387%) | 6294/23018 (27.344%) | -0.043 | 14 | -0.390 to +0.226 |
| Monosyllables with schwa as their sole nucleus / lower | 0/6383 (0.000%) | 0/6383 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 92/6383 (1.441%) | 92/6383 (1.441%) | 0.000 | 0 | 0.000 to 0.000 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 3321 | 3321 | 0 |
| bare/syllables:2 | 12903 | 12903 | 0 |
| bare/syllables:3 | 5134 | 5134 | 0 |
| bare/syllables:4 | 1977 | 1977 | 0 |
| bare/syllables:5 | 616 | 616 | 0 |
| bare/syllables:6 | 143 | 143 | 0 |
| bare/syllables:7 | 22 | 22 | 0 |
| bare/syllables:8 | 1 | 1 | 0 |
| both/syllables:2 | 400 | 400 | 0 |
| both/syllables:3 | 793 | 797 | 4 |
| both/syllables:4 | 498 | 494 | -4 |
| both/syllables:5 | 137 | 137 | 0 |
| both/syllables:6 | 27 | 27 | 0 |
| both/syllables:7 | 4 | 4 | 0 |
| prefixed/syllables:2 | 360 | 360 | 0 |
| prefixed/syllables:3 | 428 | 428 | 0 |
| prefixed/syllables:4 | 228 | 228 | 0 |
| prefixed/syllables:5 | 87 | 87 | 0 |
| prefixed/syllables:6 | 23 | 23 | 0 |
| prefixed/syllables:7 | 4 | 4 | 0 |
| suffixed/syllables:1 | 3062 | 3062 | 0 |
| suffixed/syllables:2 | 9341 | 9355 | 14 |
| suffixed/syllables:3 | 7635 | 7633 | -2 |
| suffixed/syllables:4 | 2225 | 2216 | -9 |
| suffixed/syllables:5 | 512 | 508 | -4 |
| suffixed/syllables:6 | 100 | 102 | 2 |
| suffixed/syllables:7 | 18 | 17 | -1 |
| suffixed/syllables:8 | 1 | 1 | 0 |

## lexicon-bare

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 43954.000 | 43802.000 | -152.000 |
| Mean letters | 6.883 | 6.880 | -0.002 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.007712 | 0.007597 | -0.000114 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.079845 | 0.077046 | -0.002799 |
| trigrams / missingReferenceMass | 0.012614 | 0.012913 | 0.000299 |
| trigrams / unseenGeneratedMass | 0.011444 | 0.011089 | -0.000355 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/39355 (0.000%) | 0/39355 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Polysyllables with multiple primary stresses / lower | 0/39355 (0.000%) | 0/39355 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/0 (n/a) | 0/0 (n/a) | n/a | 0 | n/a to n/a |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 7627/26586 (28.688%) | 7634/26586 (28.714%) | +0.026 | 0 | -0.150 to +0.114 |
| Monosyllables with schwa as their sole nucleus / lower | 0/10645 (0.000%) | 0/10645 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 120/10645 (1.127%) | 120/10645 (1.127%) | 0.000 | 0 | 0.000 to 0.000 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 10645 | 10645 | 0 |
| bare/syllables:2 | 26586 | 26586 | 0 |
| bare/syllables:3 | 8699 | 8699 | 0 |
| bare/syllables:4 | 2969 | 2969 | 0 |
| bare/syllables:5 | 871 | 871 | 0 |
| bare/syllables:6 | 197 | 197 | 0 |
| bare/syllables:7 | 30 | 30 | 0 |
| bare/syllables:8 | 3 | 3 | 0 |

## monosyllables-bare

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 14175.000 | 14175.000 | 0.000 |
| Mean letters | 4.513 | 4.513 | 0.000 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.046228 | 0.046228 | 0.000000 |
| phonemes / missingReferenceMass | 0.001300 | 0.001300 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.322452 | 0.322452 | 0.000000 |
| trigrams / missingReferenceMass | 0.269348 | 0.269348 | 0.000000 |
| trigrams / unseenGeneratedMass | 0.006702 | 0.006702 | 0.000000 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/0 (n/a) | 0/0 (n/a) | n/a | 0 | n/a to n/a |
| Polysyllables with multiple primary stresses / lower | 0/0 (n/a) | 0/0 (n/a) | n/a | 0 | n/a to n/a |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/0 (n/a) | 0/0 (n/a) | n/a | 0 | n/a to n/a |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 0/0 (n/a) | 0/0 (n/a) | n/a | 0 | n/a to n/a |
| Monosyllables with schwa as their sole nucleus / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 632/50000 (1.264%) | 632/50000 (1.264%) | 0.000 | 0 | 0.000 to 0.000 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 50000 | 50000 | 0 |
