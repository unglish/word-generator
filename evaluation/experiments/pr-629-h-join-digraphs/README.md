# Probes for the coda + /h/ join ban (#514)

Run on seeds 0 to 199,999. The "before" dumps come from main at ed27c125 with `dump.mts`.

- `dump.mts`: one JSON line per seed (`node --import tsx dump.mts <repo> trigram|legacy on|off <first> <count> <out>`).
- `analyze.mjs`, `pair.mjs`, `residual.mjs`: false digraph and join counts, paired changes and the two legacy residuals.
- `witness-seeds.mts`, `probe-gs.mjs`: how many words each join takes to reach.
- `counts.jsonl`, `pairs.txt`: their output.
- `ck-stats.mts`, `ck-main.jsonl`, `ck-514.jsonl`: the medial /k/ figures behind the new test floors, ten seeds on main and on the branch.
