# #604 W4 pair bigram writer — evidence (not committed)

Branch `feat/604-fitted-pair-bigram`, from `origin/feat/604-fitted-control` (7e9c03fd).

- `align/`: `align:writer-roots` output at this branch (run with bun). aligned.jsonl sha256 0ce2…6090, the digest both tables record.
- `packet-604000.md`, `packet-704000.md`: 48 roots each, default generator, morphology off, seeds START + 25*i, roots held fixed,
  spelled through writeRoot with createSeededRng(seed): legacy, control, pair bigram. The legacy and control columns of
  packet-604000 equal the control worker's packet exactly.
- `variants-604000.md`, `variants-704000.md`: the same roots with two scratch variants added: the same bigram sampled left to
  right (local weights, no look-ahead, no end mark used) and a pair trigram (Witten-Bell backing off to the bigram), whole-root
  sampling. The scratch bigram (probes/ngram.ts) reproduces the shipped writer on every root here and on 20,000 more.
- `classes.json` / `classes.md`: failure classes on the 5,000 fixed roots (seeds 604000 + 25*i) with the control's detectors,
  for legacy, control, bigram and both variants. Rows marked "(new)" are four detectors written after reading the packets;
  information only. Control counts equal the control worker's v2 counts on every class.
- `score-legacy.md`, `score-fitted-context-free.md`, `score-fitted-pair-bigram.md`: `score:writer-real-words`, 5 replicates,
  in sample, at 4150930f's parent tree (same writer code).
- `heldout.md`: for each of the 10 folds, the control and bigram tables (and both scratch variants) refitted from the aligned
  roots outside the fold, then that fold's roots spelled. The aligner was fitted on every fold.
- `e2e.md`: 20 words, createGenerator(bigram config), seeds 604500..604519, morphology on.
- `coverage.json`: 20,000 default-generator roots (seeds 0..19999, morphology off) through the bigram writer and 20,000 words
  from the bigram config; throws, backoff draws (drawn transition never seen in the table, end transition included) and
  fallback draws.
- `speed.json`: alternating runs on one machine (the laptop, lightly loaded), median of 5.
- `check-result.json`: cloud `npm ci` + `npm run check` + `npm run build` at 4150930f.
- `probes/`: run from the repository root with `REPO=$PWD bun <this folder>/probes/<file>.ts …`.
  measure.ts (packet START | classes | e2e | coverage | speed, first argument after the mode is aligned.jsonl),
  variants.ts (aligned.jsonl START), heldout.ts (CMU ROOT_JSON aligned.jsonl OUT.md), units.ts (seeds), handcheck.ts,
  fitcheck.ts, ngram.ts and common.ts (shared).
