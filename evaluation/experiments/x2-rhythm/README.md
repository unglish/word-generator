# X2 experiment evidence

The parent of this evidence commit contains the opt-in X5 winner, its fitted inputs and the replay command in `evaluation/x2/README.md`. The original stress-ordering prototype is commit `b61aaa65`. All three X5 rounds use the production base `bdf494fa817f60adbdf1513367baa04c3c6ceb71`.

- [Confirmed winner and remaining placement gaps](x5-rhythm-followup/REPORT.md)
- [Scores by phase and seed](x5-rhythm-followup/SCORE-TABLES.md)
- [Final decision](x5-rhythm-followup/terminal-stable/decision.json) and [verification](x5-rhythm-followup/verification/final-gate-proof.json)
- [Blinded listening sheet](x5-rhythm-followup/terminal-stable/blind.md) and [separate key](x5-rhythm-followup/terminal-stable/blind.key.json)
- [First longer-root trial](x5-rhythm/REPORT.md), [primary-eligibility trial](x5-local/results/REPORT.md) and [original ordering study](decision.md)

The archive preserves research sources, source changes for each engine, fits, study protocols, seeds, decisions, aggregate results and selected trace evidence. The full per-draw corpora and scratch builds live in the local experiment packets. Historical report and script paths describe those original directories. Regenerate omitted draws using the corresponding run instructions when reconstructing a study.

For each archived `engine*` directory, export the pinned X5 commit to a fresh directory, then copy that engine's archived files over it. Its `src` files are the exact changes from the pinned source and its `evaluation/x2` files are the experiment runners. Reinstall project dependencies in the export. The X5 source dictionary also exists at `archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz`.

Run `shasum -a 256 -c CHECKSUMS.sha256` in this directory to verify the checkpoint files. The final follow-up's original manifest can also be checked in `x5-rhythm-followup` with `shasum -a 256 -c final-packet.sha256`.
