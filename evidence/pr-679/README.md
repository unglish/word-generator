# Evidence for PR #679 (#486 group A)

- `rule3/`: held-out 10-fold writer score (`heldout.ts`, `heldout.out`), the pre-set threshold (`THRESHOLD.txt`), dropped pairs (`rulecount.out`), rare-pair use (`rarepairs.json`), and the 200k paired generated-word comparison (`gen.ts`, `compare.ts`, `compare.out`). `lib.ts` is the experiment's out-of-repo version of the rule.
- `verify/`: the same comparison rerun against the PR branch; `compare.out` is byte-identical to `rule3/compare.out`.
- `issue-survey/`: the 2026-12-21 survey of open word-quality issues on 200k words at a7d105f8 that ranked #486 group A. `writer-rules-7921.ts` restores the `report:writer-rules` root view deleted in #675.

Raw per-word JSONL (≈100 MB each) is not included; rerun `gen.ts` to regenerate.
