# English default switch

On `b48f179f79718fe64f18a611d7c4c959e275d7d6`, the public English generator selects `joint-rime-onset`. Its merge base, `4a50c9564669c3a81ffc33c36c8ed7288f64d86f`, contains the calibration and selects the former English engine. The switch changes which registered factory the English config selects. Tests exercise the single-word, batch and configured entry points in text and lexicon modes and replay `legacy-weighted` explicitly.

## Sound pairs, length and retries

Each cohort supplied five fixed streams of 10,000 traced lexicon words. The median percentile for adjacent sounds against length-matched dictionary pronunciations rose from 27.933 to 40.359 on development and from 27.862 to 40.588 on validation. Among the 49,997 validation draws per arm with dictionary peers, the share below the 10th percentile fell from 24.39% to 15.77%. Words containing a rare sound pair fell from 7.22% to 4.60% across all 50,000.

Both captures of the switch commit used its ordinary public API. The validation baseline selected `legacy-weighted` explicitly. The candidate used the default with no engine option. In both arms the complete word records, including every trace, matched the corresponding reviewed #581 archive on every stream. See `validation/default-validation-equivalence.json`. The seed-343148695 stream begins with *schurnazzes* on the legacy engine and *gridoaks* on the fitted engine. Their traces identify the first divergence at the root-engine draw.

| Validation measure | Legacy | English default |
| --- | ---: | ---: |
| Distinct spellings in 50,000 draws | 48,352 | 47,932 |
| Mean finished spelling length | 7.84460 | 7.84394 |
| Mean attempts per selected root | 2.918 | 2.572 |
| 95th-percentile attempts | 10 | 7 |
| Fallback selections | 1,396 | 734 |
| Selections outside the configured letter band | 24 | 16 |

All 50,000 paired draws retained the same realized root syllable count. Seven invariant checks scored zero in both arms. The existing base-spelling versus finished-surface diagnostic had 25,713 hits in each. Both arms have a full histogram of executed attempts in `validation/*-diagnostics.json`. The calibration for two- and three-letter bare monosyllables is in `archive/pr-582`.

## Four-profile development comparison

`quality:pr` generated 50,000 draws under each of four profiles on the actual merge base and the final switch commit, 400,000 draws altogether. All four profiles reproduced the detailed comparison in `archive/pr-581`, including their per-seed ranges and metric denominators. Across all four profiles, written trigram distributions moved closer to the reference, individual phoneme frequencies moved farther away, and the number of distinct spellings fell. The full results are in `development/comparison.md` and `development/comparison.json.gz`. Both cohorts also include their generated-word pronunciation review packet and its compact numerical summary.

## Local throughput

The 10,000-word local floor test produced 4,199 words/s, with median sequential-seed batch variance of 1.33×. The standard paired benchmark alternated the actual merge base and head for ten rounds, timing three 5,000-word passes per sample. Median elapsed time per word increased by 58.5%, equivalent to about 37% fewer words per second. The advisory 5% threshold reported the expected warning. All ten pairs are in `performance.txt`.

## Reproduction

Use a clean checkout of the switch source and install the locked dependencies. Fetch `archive/pr-581` to enable the byte-for-byte comparison. From the evidence checkout run `bash evaluation/experiments/issue-555-e4c/reproduce.sh /path/to/switch-checkout /path/to/new-output`. The captures used Node v24.22.1 on macOS arm64. The per-run provenance files pin the source, evaluator, reference, lockfile, and every capture artifact. The original review and listening samples are in `archive/pr-581`.
