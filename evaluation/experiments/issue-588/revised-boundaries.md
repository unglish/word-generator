# Boundary check on the positional revision

The revised candidate at `3d9ead8be3504406fd53bdabe684a8aabf122224` agreed with audited-min3 on every one of 57,561 medial boundaries, both before repairs and on the returned root. The original probe used the same five development RNG streams and 50,000 bare lexicon draws in each arm, yielding 39,355 polysyllabic roots per arm. [Revised counts and trace witnesses](revised-boundaries.json) · [Original probe](https://github.com/unglish/word-generator/blob/archive/pr-592/evaluation/experiments/issue-588/boundary-diagnostic.mjs)

| Diagnostic, per 57,561 medial boundaries | Fitted default | Pooled prototype | Positional revision |
| --- | ---: | ---: | ---: |
| Audited-min3 mismatches at sound draw / returned root | 0 / 0 | 0 / 0 | 0 / 0 |
| No split passes strict X5 at sound draw | 2,094 | 181 | 174 |
| No split passes strict X5 on returned root | 209 (0.363%) | 181 (0.314%) | 174 (0.302%) |

All 174 revised strict-X5 disagreements occurred in separate words and persisted through repairs. The pooled reference had seven more, with per-seed differences in both directions. Every unsupported consonant pattern in the revision also appeared in the pooled results. [Fitted reference](https://github.com/unglish/word-generator/blob/archive/pr-592/evaluation/experiments/issue-588/boundaries-fitted.json) · [Pooled reference](https://github.com/unglish/word-generator/blob/archive/pr-592/evaluation/experiments/issue-588/boundaries-sound-first.json)

Run from a checkout of the revised candidate with its dependencies installed and the `archive/pr-592` and `archive/issue-587` tags available. The probe's SHA-256 is `ef847c8198eb75fe4d48e5a30e7258232f4a7eb168e13e3dfbb8c2b1c830122a`. The revised output's SHA-256 is `24598607d6ec39189f9bf3d64d4350424c396c7bb0cc409d2b4bba9a029b4661`.

```sh
out=$(mktemp -d)
git show archive/pr-592:evaluation/experiments/issue-588/boundary-diagnostic.mjs > "$out/probe.mjs"
node --import tsx "$out/probe.mjs" --engine sound-first --checkout . --out "$out/revised-boundaries.json"
shasum -a 256 "$out/probe.mjs" "$out/revised-boundaries.json"
```
