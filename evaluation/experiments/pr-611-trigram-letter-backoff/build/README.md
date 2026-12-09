# #604 W4 trigram letter backoff: evidence for commit 3603adf0

- `gate.md`: `npm ci` and `npm run check` on a boat.dev sandbox at the commit. Pass.
- `identity.md`: bigram, control, legacy and default generator digests on main and the branch. Also the
  pair-for-pair match of production against scratch A on the 5,000 fixed roots.
- `packets.md`: the four packets of 48 (seed bases 604000, 704000, 804000, 904000). Every changed row, in seed order.
- `heldout.md`: the family held-out score, production beside scratch.
- `speed.md`: time per root and per word, main against the branch.
- `sizes.md`: table bytes in source, in `dist` and gzipped.
- `witness.txt`: the toy root in the new unit test. It shows the /k/ draw's weights without and with letter levels,
  and the first seed where the draw flips.
- `probes/`: the scripts. Each reads its inputs from environment variables.
