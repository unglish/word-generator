# #604 W4: letter-name roots left out of the writer fit — evidence (not committed)

Branch `fix/604-letter-name-roots` from `origin/feat/604-fitted-spellers` (db76b035). Head aa66cf50.

- `data/aligned.jsonl`: the aligned corpus, SHA-256 0ce2…6090 (the digest every table records, before and after).
- `before-tables/`, `tables-after/`: the three tables at db76b035 and from the new fit. A second fit run gave the same bytes.
- `packet-604000.md` … `packet-904000.md`: 48 roots each, default generator, morphology off, seeds START + 25*i, roots
  held fixed, spelled through writeRoot with createSeededRng(seed). Bold = changed.
- `fixed-5000.md`: seeds 604000 + 25*i, i < 5000: changed spellings per writer and every changed bigram/trigram row.
- `control-shift.json`: why the control moved on 651 of those roots.
- `supply-5000.md`: pairs only letter-name roots supply, and roots spelled with one, before and after.
- `letter-name-sounds.md`: the first 20 generated roots (seeds 0..) whose sounds are a run of letter names.
- `score-before.json`, `score-after.json`: real-word score, 5 replicates (median, min–max), in sample with the
  scorer's own functions, and held out by word family (first five letters), tables refitted per fold.
- `throws.txt`: 20,000 roots (seeds 0..19999) through the three fitted writers after. `identity.json`: 5,000 traced
  default-generator words, before vs after.
- `check-wait.json`: cloud `npm ci` and `npm run check` at aa66cf50.
- `probes/`: run from the repository root with `REPO=$PWD BEFORE=<tree> bun <this folder>/probes/<file>.ts …`.
  BEFORE is the base commit's tree: `git archive db76b035 src evaluation package.json tsconfig.json | tar -x -C <tree>`
  and a `data` symlink to the repository's `data/`. score.ts takes `REPO=<tree>` and `CMU ROOT_JSON aligned.jsonl`.
