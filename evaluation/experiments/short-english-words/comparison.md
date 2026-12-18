# Quality comparison: five-letters

Original baseline: merge-base-3c791f7cc174. Cohort: development.

| Role | Run | Generator commit | Generator state | Source digest |
|---|---|---|---|---|
| baseline | merge-base-3c791f7cc174 | 3c791f7cc174a843144846ee44f61e9b165ecdc1 | clean | 4b4a8e0aa229fdfdb8bb450ed71afe3391838175a26f975f0eabbc81cdaa312f |
| candidate | five-letters | 3c791f7cc174a843144846ee44f61e9b165ecdc1 | dirty (uncommitted generator changes) | 43ae980b92c97566521b3f2bddd8bb5ba717ccfa85a68f1d44ebfc29f5c45faa |

These are sample observations, not paired words or human-quality proof. A change to how a stage draws can change that stage's later choices in the word. With per-stage random streams (#556) on both sides, under the same stream scheme, the other stages' draws stay the same while the same root attempt is selected; when either run predates them, it can change every later word in the stream. Replicate ranges describe variation across seed streams; they are not confidence intervals. Zero observed invariant violations does not prove the invariant for every possible output. No automatic pass/fail judgment is made.

Rates show hits/eligible words; n/a means no eligible words. Deltas are percentage points (candidate minus reference). Changing eligibility and output composition can change aggregate rates; inspect the strata and count distributions in the JSON report. Directions describe individual diagnostics, not an overall quality score.

Protocol: 3f8db814dbb94350e2dd189dca2be5f54b8849ac609e2d0f58d21a3198ead464. Evaluator: 7ab66f1d33e6edff52ffe809088db43b0c9c024dcb201dbd97ab997b8f9c0c5a. Reference: 2669317aea2346f807b92e83d58eba05f41f132133623a177c34538ebd86a394.

## lexicon-default

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 47879.000 | 47943.000 | +64.000 |
| Mean letters | 7.929 | 7.901 | -0.028 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.006787 | 0.006677 | -0.000109 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.052612 | 0.052309 | -0.000303 |
| trigrams / missingReferenceMass | 0.007751 | 0.007960 | 0.000209 |
| trigrams / unseenGeneratedMass | 0.010727 | 0.010872 | 0.000145 |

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
| Disyllables with adjacent primary and secondary stress / lower | 6294/23018 (27.344%) | 6243/23018 (27.122%) | -0.222 | 0 | -0.476 to +0.043 |
| Monosyllables with schwa as their sole nucleus / lower | 0/6383 (0.000%) | 0/6383 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 92/6383 (1.441%) | 90/6383 (1.410%) | -0.031 | 0 | -0.078 to 0.000 |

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
| both/syllables:3 | 797 | 797 | 0 |
| both/syllables:4 | 494 | 494 | 0 |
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
| suffixed/syllables:2 | 9355 | 9355 | 0 |
| suffixed/syllables:3 | 7633 | 7633 | 0 |
| suffixed/syllables:4 | 2216 | 2216 | 0 |
| suffixed/syllables:5 | 508 | 508 | 0 |
| suffixed/syllables:6 | 102 | 102 | 0 |
| suffixed/syllables:7 | 17 | 17 | 0 |
| suffixed/syllables:8 | 1 | 1 | 0 |

## lexicon-bare

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 43802.000 | 44122.000 | +320.000 |
| Mean letters | 6.880 | 6.820 | -0.060 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.007597 | 0.007493 | -0.000105 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.077046 | 0.076687 | -0.000358 |
| trigrams / missingReferenceMass | 0.012913 | 0.012887 | -0.000025 |
| trigrams / unseenGeneratedMass | 0.011089 | 0.011261 | 0.000172 |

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
| Disyllables with adjacent primary and secondary stress / lower | 7634/26586 (28.714%) | 7502/26586 (28.218%) | -0.497 | 0 | -1.015 to -0.148 |
| Monosyllables with schwa as their sole nucleus / lower | 0/10645 (0.000%) | 0/10645 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 120/10645 (1.127%) | 116/10645 (1.090%) | -0.038 | 0 | -0.137 to +0.047 |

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
| Unique spellings | 14175.000 | 14652.000 | +477.000 |
| Mean letters | 4.513 | 4.455 | -0.058 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.046228 | 0.045014 | -0.001214 |
| phonemes / missingReferenceMass | 0.001300 | 0.001300 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.322452 | 0.318892 | -0.003559 |
| trigrams / missingReferenceMass | 0.269348 | 0.268136 | -0.001212 |
| trigrams / unseenGeneratedMass | 0.006702 | 0.007264 | 0.000562 |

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
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 632/50000 (1.264%) | 618/50000 (1.236%) | -0.028 | 0 | -0.050 to -0.010 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 50000 | 50000 | 0 |
