# #604 W4 control on the aligner v2 table — evidence (not committed)

Branch `feat/604-fitted-control` = `origin/wip/604-fitted-control` (3301c352) + merge of
`origin/feat/604-alignment-v2` (a6caff0c) + the refitted table (7e9c03fd).

- `table-v1.json`: the table as fitted from writer-alignment-v1 (sha256 2836…58eb).
- `table-v2-run1.json`: first regeneration; the second wrote the committed file. `cmp` identical (sha256 2f5b…1612).
- `table-diff.txt`: per-sound top rows and every sequence row, v1 against v2.
- `align-v2/`: `npm run align:writer-roots` output at this branch (aligned.jsonl sha256 0ce2…6090, the digest in the table).
- `packet.md`: 48 roots, default generator, morphology off, seeds 604000 + 25*i; legacy, control on v1 table, control on v2 table,
  each via writeRoot with createSeededRng(seed). The v1 column reproduces the earlier packet exactly.
- `classes.json`: failure classes over 5,000 fixed roots (same seeds), counts and up to 6 examples per class and writer.
  The v1 counts reproduce the earlier `classes.json` for every class it had.
- `score-fitted-v2.md`, `score-legacy.md`: `npm run score:writer-real-words` (run with bun), 5 replicates, in sample.
  `score-fitted-v1.md` is the earlier worker's v1 report (copied). Legacy is identical to the earlier legacy report below the revision line.
- `e2e.md`: 20 words, createGenerator(control config), seeds 604500..604519, morphology on.
- `coverage.json`: 20,000 roots (seeds 0..19999) from the default generator and from the control config; sounds outside the table; throws.
- `check-result.json`: cloud `npm ci` + `npm run check` at 7e9c03fd.
- `probes/measure.ts` (packet | classes | e2e | coverage), `probes/units.ts` (per-sound units), `probes/changed.ts`.
  Run from the repository root: `REPO=$PWD bun <this folder>/probes/measure.ts packet <this folder>/table-v1.json`.
- 1,979 of the 5,000 fixed roots are spelled differently by the two tables; mean length change +0.009 letters.
  Much of that is the draw landing in a different bucket when counts shift, not a changed preference (inferred).
