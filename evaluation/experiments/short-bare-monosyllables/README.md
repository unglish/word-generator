# Short bare monosyllables, PR #664

The parent commit contains the tested generator. The reports identify its pre-commit working tree by source digest and the baseline by commit `ccc985d3`. The change sets the two- and three-letter bare monosyllable schedule entries to 0.2.

- [Quality comparison](comparison.md) and [machine-readable summaries](comparison.json) cover the five development seeds per profile, 150,000 traced draws from each version.
- [Paired UCI analysis](uci/packet.md) and [compressed data](uci/packet.json.gz) cover the 50,000 default draws per version.
- [Length and initial spelling counts](paired.jsonl) has one record per profile. Each pair of entries is in baseline and candidate order. The `mono` group counts unaffixed one-syllable roots. The `finished` group counts one-syllable outputs after morphology. `letters` is indexed by spelling length through nine. `blocks` follows the development seed order and records bare monosyllables, two letters, three letters, initial ph/kh/gn/pf/ps combined and total proposals. `unchangedControl` counts records outside bare monosyllables, which had identical serialized traces and output.

To reproduce the comparison, check out the parent, run `npm ci` and use `npm run quality:pr -- --base ccc985d3 --out tmp/length-check`. Use the two captures as inputs for `npm run quality:uci -- --before tmp/length-check/baseline --after tmp/length-check/candidate --out tmp/length-uci`. Compare words with the same profile, seed and draw index. Inspect the selected attempt, scheduled opening and grapheme weights on a single draw via the public generator with tracing enabled. The writer test for seed 124 replays the initial spelling change on /fɔɪ/.

The short-word test uses the 3,544 one-syllable stems in the audited root reference and the 6,846 finished monosyllables in the ordinary spelling reference. See [rejection accounting](../../../docs/rejection-accounting.md) for the counting procedure.
