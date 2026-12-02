# Quality comparison: candidate-b48f179f7971

Original baseline: merge-base-4a50c9564669. Cohort: development.

| Role | Run | Generator commit | Generator state | Source digest |
|---|---|---|---|---|
| baseline | merge-base-4a50c9564669 | 4a50c9564669c3a81ffc33c36c8ed7288f64d86f | clean | c541f705f69c619282315c2aa43f42a8d62054f3acd2d7419ca7fc2b77915d36 |
| candidate | candidate-b48f179f7971 | b48f179f79718fe64f18a611d7c4c959e275d7d6 | clean | b702185281051916df50eac228c73cd45ff8f34e65e089e81c25bc768c25389f |

These are sample observations, not paired words or human-quality proof. A change to how a stage draws can change that stage's later choices in the word. With per-stage random streams (#556) on both sides, under the same stream scheme, the other stages' draws stay the same while the same root attempt is selected; when either run predates them, it can change every later word in the stream. Replicate ranges describe variation across seed streams; they are not confidence intervals. Zero observed invariant violations does not prove the invariant for every possible output. No automatic pass/fail judgment is made.

Rates show hits/eligible words; n/a means no eligible words. Deltas are percentage points (candidate minus reference). Changing eligibility and output composition can change aggregate rates; inspect the strata and count distributions in the JSON report. Directions describe individual diagnostics, not an overall quality score.

Protocol: 451f4e5fab7285cc7f61f886391d6ac21ed042eb468e262790ea9e467a6c9862. Evaluator: b290553707b38461ae4357c15bedc38c79ef16228b5f83d79759e728baaf7bbb. Reference: 2669317aea2346f807b92e83d58eba05f41f132133623a177c34538ebd86a394.

## lexicon-default

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 48287.000 | 47797.000 | -490.000 |
| Mean letters | 7.836 | 7.830 | -0.005 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.003974 | 0.009260 | 0.005286 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.161455 | 0.139943 | -0.021512 |
| trigrams / missingReferenceMass | 0.026250 | 0.027372 | 0.001122 |
| trigrams / unseenGeneratedMass | 0.034684 | 0.030169 | -0.004514 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/43659 (0.000%) | 0/43711 (0.000%) | 0.000 | 52 | 0.000 to 0.000 |
| Polysyllables with multiple primary stresses / lower | 0/43659 (0.000%) | 0/43711 (0.000%) | 0.000 | 52 | 0.000 to 0.000 |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/25883 (0.000%) | 0/25883 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 25883/50000 (51.766%) | 25883/50000 (51.766%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 6108/23089 (26.454%) | 5217/23068 (22.616%) | -3.838 | -21 | -4.389 to -2.983 |
| Monosyllables with schwa as their sole nucleus / lower | 0/6341 (0.000%) | 0/6289 (0.000%) | 0.000 | -52 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 129/6341 (2.034%) | 78/6289 (1.240%) | -0.794 | -52 | -1.711 to -0.187 |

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
| both/syllables:2 | 395 | 381 | -14 |
| both/syllables:3 | 803 | 811 | 8 |
| both/syllables:4 | 483 | 499 | 16 |
| both/syllables:5 | 143 | 134 | -9 |
| both/syllables:6 | 31 | 30 | -1 |
| both/syllables:7 | 4 | 4 | 0 |
| prefixed/syllables:2 | 360 | 360 | 0 |
| prefixed/syllables:3 | 428 | 428 | 0 |
| prefixed/syllables:4 | 228 | 228 | 0 |
| prefixed/syllables:5 | 87 | 87 | 0 |
| prefixed/syllables:6 | 23 | 23 | 0 |
| prefixed/syllables:7 | 4 | 4 | 0 |
| suffixed/syllables:1 | 3020 | 2968 | -52 |
| suffixed/syllables:2 | 9431 | 9424 | -7 |
| suffixed/syllables:3 | 7527 | 7592 | 65 |
| suffixed/syllables:4 | 2271 | 2270 | -1 |
| suffixed/syllables:5 | 528 | 519 | -9 |
| suffixed/syllables:6 | 96 | 101 | 5 |
| suffixed/syllables:7 | 19 | 18 | -1 |
| suffixed/syllables:8 | 2 | 2 | 0 |

## lexicon-bare

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 45006.000 | 43886.000 | -1120.000 |
| Mean letters | 6.750 | 6.752 | +0.001 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.005909 | 0.009157 | 0.003247 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.212773 | 0.182144 | -0.030629 |
| trigrams / missingReferenceMass | 0.048838 | 0.042004 | -0.006834 |
| trigrams / unseenGeneratedMass | 0.040843 | 0.034847 | -0.005996 |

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
| Disyllables with adjacent primary and secondary stress / lower | 7462/26586 (28.067%) | 6396/26586 (24.058%) | -4.010 | 0 | -4.765 to -3.307 |
| Monosyllables with schwa as their sole nucleus / lower | 0/10645 (0.000%) | 0/10645 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 184/10645 (1.729%) | 138/10645 (1.296%) | -0.432 | 0 | -0.885 to +0.182 |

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
| Unique spellings | 14916.000 | 13193.000 | -1723.000 |
| Mean letters | 4.279 | 4.368 | +0.089 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.043612 | 0.051402 | 0.007790 |
| phonemes / missingReferenceMass | 0.000640 | 0.000640 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.351395 | 0.337200 | -0.014195 |
| trigrams / missingReferenceMass | 0.294821 | 0.298238 | 0.003417 |
| trigrams / unseenGeneratedMass | 0.018922 | 0.011082 | -0.007840 |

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
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 971/50000 (1.942%) | 605/50000 (1.210%) | -0.732 | 0 | -0.860 to -0.590 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 50000 | 50000 | 0 |

## text-default

50000 draws per run.

| Measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| Unique spellings | 39637.000 | 37681.000 | -1956.000 |
| Mean letters | 6.696 | 6.718 | +0.022 |

Corpus distances and missing/unseen mass are descriptive diagnostics. Lower distance alone does not establish better output quality; composition and corpus suitability matter. Mass values are proportions, and divergence is in bits.

| Distribution / measure | Original baseline | Candidate | Change |
|---|---:|---:|---:|
| phonemes / jensenShannonBits | 0.006647 | 0.012727 | 0.006081 |
| phonemes / missingReferenceMass | 0.000000 | 0.000000 | 0.000000 |
| phonemes / unseenGeneratedMass | 0.000000 | 0.000000 | 0.000000 |
| trigrams / jensenShannonBits | 0.177203 | 0.145664 | -0.031539 |
| trigrams / missingReferenceMass | 0.029800 | 0.030019 | 0.000219 |
| trigrams / unseenGeneratedMass | 0.030019 | 0.025225 | -0.004794 |

| Metric / direction | Original hits/eligible (rate) | Candidate hits/eligible (rate) | Δ pp | Δ eligible | Replicate Δ pp range |
|---|---:|---:|---:|---:|---:|
| Polysyllables without primary stress / lower | 0/28926 (0.000%) | 0/28838 (0.000%) | 0.000 | -88 | 0.000 to 0.000 |
| Polysyllables with multiple primary stresses / lower | 0/28926 (0.000%) | 0/28838 (0.000%) | 0.000 | -88 | 0.000 to 0.000 |
| Words with primary-stressed schwa / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a primary-stressed reduced vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Affixed words with a morphological hiatus fallback / lower | 0/22535 (0.000%) | 0/22535 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with a zero-total-weight grapheme choice / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words missing an orthographic trace / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Words whose orthographic trace differs from the final spelling / lower | 22535/50000 (45.070%) | 22535/50000 (45.070%) | 0.000 | 0 | 0.000 to 0.000 |
| Words with adjacent identical coda segments / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Disyllables with adjacent primary and secondary stress / lower | 5302/15302 (34.649%) | 5105/15266 (33.440%) | -1.209 | -36 | -2.080 to -0.616 |
| Monosyllables with schwa as their sole nucleus / lower | 0/21074 (0.000%) | 0/21162 (0.000%) | 0.000 | 88 | 0.000 to 0.000 |
| Words ending in an open checked vowel / lower | 0/50000 (0.000%) | 0/50000 (0.000%) | 0.000 | 0 | 0.000 to 0.000 |
| Monosyllables containing the FOOT vowel /ʊ/ / higher | 333/21074 (1.580%) | 169/21162 (0.799%) | -0.782 | 88 | -1.044 to -0.622 |

| Stratum | Original draws | Candidate draws | Change |
|---|---:|---:|---:|
| bare/syllables:1 | 17877 | 17877 | 0 |
| bare/syllables:2 | 5429 | 5429 | 0 |
| bare/syllables:3 | 2774 | 2774 | 0 |
| bare/syllables:4 | 1093 | 1093 | 0 |
| bare/syllables:5 | 260 | 260 | 0 |
| bare/syllables:6 | 32 | 32 | 0 |
| both/syllables:2 | 503 | 526 | 23 |
| both/syllables:3 | 985 | 964 | -21 |
| both/syllables:4 | 579 | 586 | 7 |
| both/syllables:5 | 258 | 254 | -4 |
| both/syllables:6 | 110 | 106 | -4 |
| both/syllables:7 | 43 | 43 | 0 |
| both/syllables:8 | 5 | 4 | -1 |
| prefixed/syllables:2 | 3132 | 3132 | 0 |
| prefixed/syllables:3 | 1060 | 1060 | 0 |
| prefixed/syllables:4 | 524 | 524 | 0 |
| prefixed/syllables:5 | 245 | 245 | 0 |
| prefixed/syllables:6 | 48 | 48 | 0 |
| prefixed/syllables:7 | 10 | 10 | 0 |
| prefixed/syllables:8 | 1 | 1 | 0 |
| suffixed/syllables:1 | 3197 | 3285 | 88 |
| suffixed/syllables:2 | 6238 | 6179 | -59 |
| suffixed/syllables:3 | 3470 | 3451 | -19 |
| suffixed/syllables:4 | 1373 | 1364 | -9 |
| suffixed/syllables:5 | 568 | 568 | 0 |
| suffixed/syllables:6 | 152 | 151 | -1 |
| suffixed/syllables:7 | 30 | 30 | 0 |
| suffixed/syllables:8 | 4 | 4 | 0 |
