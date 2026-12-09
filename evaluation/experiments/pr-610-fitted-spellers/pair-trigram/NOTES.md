# #604 W4 pair trigram writer — evidence (not committed)

Branch `feat/604-fitted-pair-trigram` from `origin/feat/604-fitted-pair-bigram` (4150930f). Head c6dc4602.

- `align/`: `align:writer-roots` output at this branch (bun). aligned.jsonl sha256 0ce2…6090, the digest all three tables record.
- `bigram-identity-before.json`, `bigram-identity-after.json`: digests of the pair bigram's output before and after the
  pair chain refactor: 20,000 default-generator roots (seeds 0..19999, morphology off) and 5,000 traced words from the
  bigram config (letters, pronunciation, every traced grapheme selection with its weights and roll). Equal.
- `pin-old.json`: the spellings pinned in `fitted-pair-bigram.test.ts`, from 4150930f's writer.
- `packet-604000.md`, `packet-704000.md`, `packet-804000.md`: 48 roots each, default generator, morphology off, seeds
  START + 25*i, roots held fixed, spelled through writeRoot with createSeededRng(seed). Columns legacy, bigram, trigram
  and the two scratch stress-keyed variants. The legacy and bigram columns of 604000 and 704000 equal the bigram worker's.
- `classes.md`: failure classes on the 5,000 fixed roots (seeds 604000 + 25*i), the control's detectors and the four
  "(new)" ones; legacy, control and bigram counts equal the bigram worker's on every class.
- `copying.json`: runs of aligned pairs copied from one dictionary root, same 5,000 roots.
- `score-*.md`: `score:writer-real-words`, 5 replicates, in sample. The bigram report equals the bigram worker's.
- `heldout.md`: held out by the scorer's folds and by word-family folds (first five letters), aligner fitted on every fold.
- `e2e.md`: 20 words, seeds 604500..604519, morphology on: trigram config, bigram config, English default.
- `coverage.json`: 20,000 roots through the shipped trigram, each checked against the scratch reference; backoff levels.
- `speed.json`, `speed-bigram-before-after.txt`: microseconds, this laptop under other load (load average about 4).
- `compact.txt`: one more table encoding, measured only.
- `check-result.json`: cloud `npm ci`, `npm run check`, `npm run build`, dist sizes at c6dc4602.
- `probes/`: run from the repository root with `REPO=$PWD bun <this folder>/probes/<file>.ts …`.
  measure.ts (packet START | classes | copying | e2e | coverage, then aligned.jsonl), heldout.ts (CMU ROOT_JSON
  aligned.jsonl OUT.md), reference-check.ts (aligned.jsonl), bigram-identity.ts (OUT.json), speed.ts,
  speed-pair.ts (A B; OLD names a copy of the old bigram module beside the writers), speed-old.ts and count-calls.ts (need the temporary copies they name), hand.ts,
  pin-bigram.ts, stats.ts, keyed-gaps.ts; ngram.ts (string-keyed recursive reference), variants.ts (stress keys),
  common.ts.
