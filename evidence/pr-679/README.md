# Evidence for PR #679 (#486 group A)

- `rule3/`: held-out 10-fold writer score (`heldout.ts`, `heldout.out`), the pre-set threshold (`THRESHOLD.txt`), dropped pairs (`rulecount.out`), rare-pair use (`rarepairs.json`), and the 200k paired generated-word comparison (`gen.ts`, `compare.ts`, `compare.out`). `lib.ts` is the experiment's out-of-repo version of the rule.
- `verify/`: the same comparison rerun against the PR branch; `compare.out` is byte-identical to `rule3/compare.out`.
- `issue-survey/`: the 2026-12-21 survey of open word-quality issues on 200k words at a7d105f8 that ranked #486 group A. `writer-rules-7921.ts` restores the `report:writer-rules` root view deleted in #675.

Raw per-word JSONL (≈100 MB each) is not included; rerun `gen.ts` to regenerate.

## Pooled support (head 92f7ba12)

- `pooled/`: the rerun after support was pooled across positions (`d055c53d`) plus the reach rule (`ca4b6d41`). `heldout.out` compares base, per-key and pooled on the same 10 folds; `compare.out` is the 200k paired comparison origin/main vs per-key vs pooled; `newprob.out`, `recovered.out` and `dropped.out` list what came back and what is still dropped. The per-key files above are kept for the earlier head b8be2492.
