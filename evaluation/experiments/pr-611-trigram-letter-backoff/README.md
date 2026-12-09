# Evidence for #611: the trigram keeps the last letters in view

Refs #604 W4. Nothing here runs in `npm run check`. Inputs are passed by environment variable or argument.

- `study/`: where the trigram's odd spellings come from, on 5,000 fixed roots at `fd7d3262`. `NOTES.md` lists the
  probes. `out/gen-5000.md` and `out/dict.md` hold the cause tables, `out/heldout.md` the family held-out scores
  for the trigram, letter backoff (A) and continuation backoff (B, dropped), and `out/packets.md` the changed
  packet rows under A.
- `build/`: the first build of letter backoff at `3603adf0`, with the letter counts stored in a v2 table. It holds
  the cloud check, the identity results, the four fixed-root packets, held-out scores, sizes and timings.
- `derive/`: the final build at `44d598fb`, which sums the letter levels from the v1 tables when the writer is
  built. It holds the count comparison against the v2 table, identity against `3603adf0` and `origin/main`, sizes,
  timings and the cloud check.
- `whole-words/`: affixed words with the same sounds spelled by `legacy` and by the trigram. The packets in the
  folder itself were made at `fd7d3262`, those in `after/` at `3603adf0`. `three-way.md` puts them side by side.
  `probe-1604000-*.md` counts which join rules fired and the join problems on 5,000 affixed words. `NOTES.md`
  says how to rerun `whole-word.ts` for another writer. The per-word `.jsonl` files are left out; the probe mode
  rebuilds them.

Two cautions for a reader. The speed figures in `build/speed.md` were taken on a heavily loaded machine; use
`derive/speed.md`. The failure classes in `whole-words/` are letter tests written for the study and include some
correct English.
