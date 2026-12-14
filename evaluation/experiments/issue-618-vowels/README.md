# Open vowels before suffixes

Evidence for PR #635, related to #618. The base is `291eb2db7aef3906c4d26540e017b7017ad4aff8` and the candidate is `7c63a5d73062636861e7c1d123ca4caf1608a689`.

The comparison uses 20,000 paired default calls to `generateWord` with tracing and integer seeds 826,100,000 through 826,119,999. The files named `sample-*.json` give counts and trace details for every change to spelling, hyphenation or pronunciation. The totals are in [summary.json](summary.json). Counts with no observations are omitted.

Both calls must share a stream key, prefix and suffix. Each changed output replays with and without tracing and the candidate base spelling evidence must verify. A suffix join counts only when the emitted root ends in *a* and the emitted suffix begins with *e*. The winner is the zero-based selected attempt. A count under retries indicates a different number of executed attempts. For the first 500 seeds of each 10,000-word block, the two runs with morphology disabled must agree.

## Replay

Use a clean repository with the archive tag fetched, Node 24, Python 3 and dependencies installed with `npm ci`. From the repository root run the following commands in a fresh directory under `tmp`.

```sh
set -eu
out=tmp/issue-618-vowels-pr-635
mkdir -p "$out/base" "$out/candidate"
git archive archive/pr-635:evaluation/experiments/issue-618-vowels | tar -xf - -C "$out"
git archive 291eb2db7aef3906c4d26540e017b7017ad4aff8 src package.json tsconfig.json | tar -xf - -C "$out/base"
git archive 7c63a5d73062636861e7c1d123ca4caf1608a689 src package.json tsconfig.json | tar -xf - -C "$out/candidate"
(cd "$out" && sh run.sh)
git show archive/pr-635:evaluation/experiments/issue-618-vowels/summary.json | cmp - "$out/summary.json"
```
