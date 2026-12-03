# Quality comparison: sound-first-development

Original baseline: fitted-development. Cohort: development.

| Role | Run | Generator commit | Generator state | Source digest |
|---|---|---|---|---|
| baseline | fitted-development | 8a354d0f9e486063c353f65c3b909479bc1dbc5e | clean | 931151a60cd73147d3ee5c225d51d43f7d2f247321e246c3aabd498797a7a365 |
| candidate | sound-first-development | ed4c820b9243caab43d50e8a82d077ea512f52c4 | clean | 7b6886f7778137289226f366f4ef06e9128606b6058c68b3398079fca25f7933 |

These are sample observations, not paired words or human-quality proof. A change to how a stage draws can change that stage's later choices in the word. With per-stage random streams (#556) on both sides, under the same stream scheme, the other stages' draws stay the same while the same root attempt is selected; when either run predates them, it can change every later word in the stream. Replicate ranges describe variation across seed streams; they are not confidence intervals. Zero observed invariant violations does not prove the invariant for every possible output. No automatic pass/fail judgment is made.

Rates show hits/eligible words; n/a means no eligible words. Deltas are percentage points (candidate minus reference). Changing eligibility and output composition can change aggregate rates; inspect the strata and count distributions in the JSON report. Directions describe individual diagnostics, not an overall quality score.

Protocol: 451f4e5fab7285cc7f61f886391d6ac21ed042eb468e262790ea9e467a6c9862. Evaluator: b290553707b38461ae4357c15bedc38c79ef16228b5f83d79759e728baaf7bbb. Reference: 2669317aea2346f807b92e83d58eba05f41f132133623a177c34538ebd86a394.

## lexicon-default

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 47797.000 | 47772.000 | -25.000 |
| Mean letters | 7.832 | 7.796 | -0.037 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.009260 | 0.008178 | -0.001082 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.139691 | 0.134828 | -0.004863 |
| trigrams / missingReferenceMass | 0.027163 | 0.028271 | 0.001108 |
| trigrams / unseenGeneratedMass | 0.030104 | 0.028022 | -0.002082 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/43711 (0.000%) | 0/43711 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Polysyllables with multiple primary stresses / lower | 0/43711 (0.000%) | 0/43711 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/25883 (0.000%) | 0/25883 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 25883/50000 (51.766%) | 25883/50000 (51.766%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 5217/23068 (22.616%) | 5286/23123 (22.860%) | +0.245 | 55 | -0.221 to +0.642 |
| Monosyllables with schwa as their sole nucleus / lower | 0/6289 (0.000%) | 0/6289 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 78/6289 (1.240%) | 78/6289 (1.240%) | 0.000 | 0 | 0.000 to 0.000 |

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
| both/syllables:2 | 381 | 381 | 0 |
| both/syllables:3 | 811 | 803 | -8 |
| both/syllables:4 | 499 | 500 | 1 |
| both/syllables:5 | 134 | 139 | 5 |
| both/syllables:6 | 30 | 32 | 2 |
| both/syllables:7 | 4 | 4 | 0 |
| prefixed/syllables:2 | 360 | 360 | 0 |
| prefixed/syllables:3 | 428 | 428 | 0 |
| prefixed/syllables:4 | 228 | 228 | 0 |
| prefixed/syllables:5 | 87 | 87 | 0 |
| prefixed/syllables:6 | 23 | 23 | 0 |
| prefixed/syllables:7 | 4 | 4 | 0 |
| suffixed/syllables:1 | 2968 | 2968 | 0 |
| suffixed/syllables:2 | 9424 | 9479 | 55 |
| suffixed/syllables:3 | 7592 | 7524 | -68 |
| suffixed/syllables:4 | 2270 | 2270 | 0 |
| suffixed/syllables:5 | 519 | 539 | 20 |
| suffixed/syllables:6 | 101 | 95 | -6 |
| suffixed/syllables:7 | 18 | 17 | -1 |
| suffixed/syllables:8 | 2 | 2 | 0 |

## lexicon-bare

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 43888.000 | 43799.000 | -89.000 |
| Mean letters | 6.754 | 6.730 | -0.023 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.009157 | 0.009390 | 0.000234 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.181836 | 0.177571 | -0.004265 |
| trigrams / missingReferenceMass | 0.041989 | 0.045957 | 0.003967 |
| trigrams / unseenGeneratedMass | 0.034786 | 0.031439 | -0.003347 |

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
| Disyllables with adjacent primary and secondary stress / lower | 6396/26586 (24.058%) | 6453/26586 (24.272%) | +0.214 | 0 | -0.419 to +0.758 |
| Monosyllables with schwa as their sole nucleus / lower | 0/10645 (0.000%) | 0/10645 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 138/10645 (1.296%) | 138/10645 (1.296%) | 0.000 | 0 | 0.000 to 0.000 |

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
| Unique spellings | 13193.000 | 13193.000 | 0.000 |
| Mean letters | 4.368 | 4.368 | 0.000 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.051402 | 0.051402 | 0.000000 |
| phonemes / missingReferenceMass | 0.000640 | 0.000640 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.337200 | 0.337200 | 0.000000 |
| trigrams / missingReferenceMass | 0.298238 | 0.298238 | 0.000000 |
| trigrams / unseenGeneratedMass | 0.011082 | 0.011082 | 0.000000 |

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
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 605/50000 (1.210%) | 605/50000 (1.210%) | 0.000 | 0 | 0.000 to 0.000 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 50000 | 50000 | 0 |

## text-default

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 37681.000 | 37713.000 | +32.000 |
| Mean letters | 6.720 | 6.703 | -0.017 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.012727 | 0.013555 | 0.000828 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.145538 | 0.144367 | -0.001171 |
| trigrams / missingReferenceMass | 0.030019 | 0.029839 | -0.000180 |
| trigrams / unseenGeneratedMass | 0.025163 | 0.022587 | -0.002576 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/28838 (0.000%) | 0/28838 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Polysyllables with multiple primary stresses / lower | 0/28838 (0.000%) | 0/28838 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/22535 (0.000%) | 0/22535 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 22535/50000 (45.070%) | 22535/50000 (45.070%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 5105/15266 (33.440%) | 5063/15251 (33.198%) | -0.243 | -15 | -1.018 to +0.411 |
| Monosyllables with schwa as their sole nucleus / lower | 0/21162 (0.000%) | 0/21162 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 169/21162 (0.799%) | 169/21162 (0.799%) | 0.000 | 0 | 0.000 to 0.000 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 17877 | 17877 | 0 |
| bare/syllables:2 | 5429 | 5429 | 0 |
| bare/syllables:3 | 2774 | 2774 | 0 |
| bare/syllables:4 | 1093 | 1093 | 0 |
| bare/syllables:5 | 260 | 260 | 0 |
| bare/syllables:6 | 32 | 32 | 0 |
| both/syllables:2 | 526 | 526 | 0 |
| both/syllables:3 | 964 | 957 | -7 |
| both/syllables:4 | 586 | 592 | 6 |
| both/syllables:5 | 254 | 255 | 1 |
| both/syllables:6 | 106 | 107 | 1 |
| both/syllables:7 | 43 | 42 | -1 |
| both/syllables:8 | 4 | 4 | 0 |
| prefixed/syllables:2 | 3132 | 3132 | 0 |
| prefixed/syllables:3 | 1060 | 1060 | 0 |
| prefixed/syllables:4 | 524 | 524 | 0 |
| prefixed/syllables:5 | 245 | 245 | 0 |
| prefixed/syllables:6 | 48 | 48 | 0 |
| prefixed/syllables:7 | 10 | 10 | 0 |
| prefixed/syllables:8 | 1 | 1 | 0 |
| suffixed/syllables:1 | 3285 | 3285 | 0 |
| suffixed/syllables:2 | 6179 | 6164 | -15 |
| suffixed/syllables:3 | 3451 | 3468 | 17 |
| suffixed/syllables:4 | 1364 | 1376 | 12 |
| suffixed/syllables:5 | 568 | 552 | -16 |
| suffixed/syllables:6 | 151 | 153 | 2 |
| suffixed/syllables:7 | 30 | 30 | 0 |
| suffixed/syllables:8 | 4 | 4 | 0 |
