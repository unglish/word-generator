# PR #609 evidence: writer aligner version 2 (#604 W3)

This folder holds what PR #609 was chosen from. Nothing here is on `main`.

- `gold/gold.tsv` and `gold/RULE.md`. 166 roots aligned by hand before any
  prototype, and the rule used for silent letters.
- `COMPARISON.md`. Version 1 and four prototypes scored on the gold set and on
  the three error classes over all 20,851 audited roots.
- `proto/`. The switchable prototype aligner and its runner.
- `tools/`. The gold scorer, the class detectors and the diff tools.
- `samples-P1.txt` to `samples-P4.txt` and `samples-P2-vs-P3.txt`. Fixed-stride
  samples of changed roots, before and after.
- `sample40.txt` and `sample40-judged.md`. A second fixed-stride sample of 40
  roots changed from version 1 to the merged design, read one by one.

P2 is the letter-boundary term alone. P3 adds the span probability per sound
pair and is the design in the PR. The full run outputs are not here, because
each `aligned.jsonl` is 16 MB. Two runs at `a6caff0c` give `aligned.jsonl`
`0ce2c65f691755cf7771314323700569997809c765d4e5093fd59c394e2d6090` and
`report.md` `09ff9344c88dac396d4c139257affb3d9d1c3adb7249d59409eb18a65c4ee694`.

To rerun a prototype, run it from its own folder with `WRITER_CORPUS` set to a
directory that holds `dl/cmudict.dict` and `root.json` (the pinned CMU source
and the Phase 1 root ledger).
