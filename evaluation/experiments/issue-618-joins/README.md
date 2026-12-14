# Medial consonants after /ŋk/

Evidence for PR #636, related to #618. The base is `56530b89d6ab1173c9ac4479c6e5d796f975358a` and the candidate is `06e339f5121475519daaf8626bbf1ff3d790e9ce`.

The comparison uses 100,000 paired default calls to `generateWord` with tracing and integer seeds 837,000,000 through 837,099,999. The files named `sample-*.json` give counts and trace details for every change to spelling, hyphenation or pronunciation. The totals are in [summary.json](summary.json). Counts with no observations are omitted.

Both calls must share a stream key, prefix and suffix. Each changed output replays with and without tracing and the candidate base spelling evidence must verify. A suffix join counts only when the emitted root ends in *a* and the emitted suffix begins with *e*. The winner is the zero-based selected attempt. A count under retries indicates a different number of executed attempts. Every /ŋk.t/ or /ŋk.ʃ/ junction must pass the public validator. The internal sequence count includes roots with /n k s/ or /ŋ k s/ followed by another root segment, including clusters and excluding suffixes.

## Replay

Use a clean repository with the archive tag fetched, Node 24, Python 3 and dependencies installed with `npm ci`. From the repository root run the following commands in a fresh directory under `tmp`.

```sh
set -eu
out=tmp/issue-618-joins-pr-636
mkdir -p "$out/base" "$out/candidate"
git archive archive/pr-636:evaluation/experiments/issue-618-joins | tar -xf - -C "$out"
git archive 56530b89d6ab1173c9ac4479c6e5d796f975358a src package.json tsconfig.json | tar -xf - -C "$out/base"
git archive 06e339f5121475519daaf8626bbf1ff3d790e9ce src package.json tsconfig.json | tar -xf - -C "$out/candidate"
(cd "$out" && sh run.sh)
git show archive/pr-636:evaluation/experiments/issue-618-joins/summary.json | cmp - "$out/summary.json"
```
