# #604 W4: where the pair trigram's odd spellings come from (scratch, not committed)

Base: `origin/main` fd7d3262. Aligned corpus: the `writer-alignment-v2` output whose SHA-256 (0ce2…6090) every
table on main records. Inputs are passed by environment variable; no file here names a local path.

Run every probe from the repository root:

    REPO=$PWD ALIGNED=<aligned.jsonl> [CMU=<cmudict.dict> ROOT_JSON=<root.json>] bun <this folder>/probes/<file>.ts …

## Probes

- `model.ts`: a string-keyed pair chain with a pluggable probability (whole-root sampling, one rand() per draw).
- `common.ts`: shared setup; `spellTraced` spells through `writeRoot` with a `TraceCollector`, and `pairsFromTrace`
  reads the drawn pairs back from the trace's grapheme selections.
- `verify.ts`: the scratch chain fitted on every aligned root equals the shipped bigram and trigram, pair for pair,
  on the 5,000 fixed roots (0 mismatches each).
- `rules.ts`, `rules-check.ts`: the known errors of `docs/cmu-writer-alignment.md` as rules on aligned pairs
  (`out/rules-check.txt`: 608 of 20,820 fitted roots flagged).
- `detect-listed.ts`, `detectors.ts`: candidate letter detectors on the 11 listed words, the 5,000 roots and the
  dictionary's own spellings (`out/detectors.md`).
- `attribute.ts`, `report.ts`: D1 and D2, the attribution of each odd window, and the cause tables.
  (`minOdd` is the dropped "could another table spelling avoid it" control; see the report.)
- `run-gen.ts`: cause tables on the 5,000 fixed roots (`out/gen-5000.md`; `WRITERS=trigram,bigram,A,B`).
- `run-dict.ts`: cause tables on dictionary roots, held out by word family, replicate 0 (`out/dict.md`).
- `listed.ts`: the listed words' odd spots and causes (`out/listed.md`).
- `variants.ts`: idea A (letter backoff) and idea B (continuation backoff).
- `compare.ts packets|classes`: changed packet rows (`out/packets.md`), failure classes (`out/classes.md`).
- `heldout.ts`: exact, D1, D2 and real word held out by family, 5 replicates, refitted per fold; variety
  (`out/heldout.md`).
- `argmin.ts`: what the dropped avoidance control found (nonsense spellings such as `snete` for /zɪst/).
