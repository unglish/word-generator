# #604 W4: the trigram's letter levels, summed instead of stored (44d598fb)

- `counts.md`, `counts.json`: the derived levels against the v2 table's stored ones. Identical.
- `identity.md`, `identity-*.json`: digests for every writer on main, 3603adf0 and this commit.
- `toy-tests.txt`: the rewritten unit tests' numbers outside vitest; the hand-computed first draw against the writer's traced weights.
- `speed.md` and the `speed-*`, `variants-*`, `build-time.txt`, `load-and-build.txt` files: time per root, per word,
  to build the writer, and what each piece of the chain's speed code buys.
- `sizes.md`: table bytes in source, in dist and gzipped.
- `gate.md`: `npm ci`, `npm run check` and the dist size commands on a boat.dev sandbox. Pass.
- `probes/`: the scripts. Each reads its checkouts from environment variables.
