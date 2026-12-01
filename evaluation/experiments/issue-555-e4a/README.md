# English default switch

The validation comparison uses five prespecified seeds and 10,000 traced words per seed. The generator ran in lexicon mode with morphology enabled. The frozen joint-rime-onset candidate was selected from the development comparison and prior listening. The final custom-inventory correction reproduced every scored English trace byte for byte. The subsequent cloud merge with `e0a30bbd` also regenerated all five complete word streams identically. The cloud candidate's source tree is `7931496db2ed791a8aca216de7cbfb8347a8f029`. See `e4a/exact-candidate-equivalence.json` and `e4a/cloud-final-equivalence.json` for SHA-256 values. Two follow-up changes enforced externally specified root constraints and custom-inventory behavior. We reused the original validation schedule to record their impact. No quality weights or decisions were tuned against the validation scores.

## Held-out results

| Measure | Legacy weighted | Joint rime and onset |
| --- | ---: | ---: |
| Median dictionary percentile for adjacent sounds | 27.862 | 40.588 |
| Words scoring below the tenth percentile on adjacent sounds | 24.39% | 15.77% |
| Median dictionary percentile for three adjacent sounds | 5.649 | 15.395 |
| Words containing a rare dictionary pair | 7.22% | 4.60% |
| Words with a dictionary pronunciation | 4.96% | 6.74% |
| Words with a dictionary spelling | 3.47% | 3.92% |
| Distinct spellings | 48,352 | 47,932 |
| Root rimes retained at the surface | 67.51% | 72.36% |
| Mean letters per word | 7.8446 | 7.8439 |
| Mean attempts per root | 2.918 | 2.572 |
| 95th percentile of attempts per root | 10 | 7 |
| Words returning a fallback after 20 unsuccessful attempts | 1,396 | 734 |
| Selected roots outside the configured letter-length band | 24 | 16 |

Adjacent-sound median gains ranged from 12.235 to 13.457 percentile points across the five seeds. Gains occurred in every root-length group. The largest gain was 14.980 points in two-syllable roots. Single-phone medians fell for the one-, four- and five-or-more-syllable groups. The biggest decrease was 11.373 points in the last group (1,020 words). The candidate also produced more dictionary matches and fewer distinct spellings.

Realized root syllable counts agreed on all 50,000 paired draws. Both arms produced complete phoneme projections for every draw. Three draws in each arm had no length-matched dictionary peer. All eight invariant counts matched. Seven were zero. Orthographic trace surface mismatch occurred 25,713 times per arm. For example, the first stream's legacy trace contains the base spelling `schurnas` and the final suffixed form `schurnazzes`.

The rime comparison checks each realized root syllable against its earliest recorded engine-stage rime. The fitted engine records `engineDraws`, while the legacy engine records `generateSyllables`. All root counts and length diagnostics use public word traces.

## Prior listening

All 20 legacy selections and 15 of the 20 candidate selections from the earlier listening session are unchanged. The changed candidate selections are 9, 10, 17, 19 and 20. The exact spellings and IPA are recorded in `e4a/prior-listening-replay.json`. The full validation comparison changed 10,021 spellings and 10,077 pronunciations from the earlier candidate in 50,000 draws.

## Four-profile development check

The full `quality:pr` command regenerated 50,000 draws in each of four profiles per arm, 400,000 in total. Across all four profiles, spelling-trigram frequencies were closer to the reference distribution, aggregate phoneme frequencies were farther from it, and the generator produced fewer distinct spellings. Every invariant had the same hit count in both arms. The two preexisting nonzero orthography-trace counts were confined to the profiles with morphology enabled.

| Profile | Mean letters, legacy → candidate | Distinct spellings, legacy → candidate | Spelling-trigram distance, legacy → candidate | Phoneme distance, legacy → candidate |
| --- | ---: | ---: | ---: | ---: |
| lexicon-default | 7.836 → 7.830 | 48,287 → 47,797 | 0.1615 → 0.1399 | 0.0040 → 0.0093 |
| lexicon-bare | 6.750 → 6.752 | 45,006 → 43,886 | 0.2128 → 0.1821 | 0.0059 → 0.0092 |
| monosyllables-bare | 4.279 → 4.368 | 14,916 → 13,193 | 0.3514 → 0.3372 | 0.0436 → 0.0514 |
| text-default | 6.696 → 6.718 | 39,637 → 37,681 | 0.1772 → 0.1457 | 0.0066 → 0.0127 |

The distance is Jensen–Shannon divergence in bits, where zero indicates identical distributions. The full report is `development/comparison.md`, with its machine-readable original in `development/comparison.json.gz`. For the published switch commit, rerun `npm run quality:pr -- --base <switch-parent> --out <new-directory>`. The earlier opt-in legacy baseline also matches the 20 development word shards byte for byte. The four-profile comparison used the frozen E4a default-switch rehearsal. The exact cloud integration separately matched all 50,000 held-out candidate traces.

## Reproduction

From a clean checkout with dependencies installed, run `bash reproduce-validation.sh /path/to/checkout /absolute/new/output`. The captures and scorer both use `--cohort validation`. The five seeds are 343148695, 588155434, 3368386746, 3898123730 and 1246218775. Node was v24.22.1 on macOS arm64. The protocol digest is `68eb5f6dfab6c4b57ddc75234d35fb51080aeab8c19b79e51871784dd00bb741`. The reference dictionary digest is `2c6d44fcb8e6aa3e31733bf10db2d60b2d80634f099c542f2fbdbc226f661597`.

`e4a/uci.md` includes the scorer and environment pins, pooled and per-seed results, draw samples and traces. `fu5/` preserves the earlier candidate's reference for the contract fixes.
