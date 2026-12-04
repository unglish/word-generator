# Engine-owned configuration (PR #593): replay and throughput evidence

Describes the generator at `f404372ac3caefd452b675e5317cb3b7622677f9` against `main` at `8a354d0f`.

## Replay

`replay.mts <repoDir> <out.jsonl>` generates words through the public API with
`trace: true` and writes one record per case. Each record has a sha256 prefix
of the full serialized words, including traces, the RNG draw count where a
counting RNG was used, and the written forms.

- `replay-main-8a354d0f.jsonl`: `main`
- `replay-head.jsonl`: this PR

The two files are byte-identical (6,874 records). The cases cover:

- `joint-rime-onset` and `legacy-weighted`, with no overrides and with six
  overrides (`reorderedRepairs`, `noGlides`, `dropHeavy`, `noRepetition`,
  `boundaryZero`, `noFinalProfile`);
- a config with `rootEngine` omitted;
- lexicon and text modes, with morphology on and off;
- sampled lengths and forced roots of 1, 2, 3, 4, 5 and 7 syllables;
- `seed` and `rand` inputs, and 60-word continuous streams from one RNG;
- the default `generateWord` and `generateWords`, and untraced words.

Reproduce:

    git worktree add --detach ../base 8a354d0f && ln -s $PWD/node_modules ../base/node_modules
    node --import tsx evaluation/experiments/engine-owned-config/replay.mts ../base before.jsonl
    node --import tsx evaluation/experiments/engine-owned-config/replay.mts . after.jsonl
    cmp before.jsonl after.jsonl

`pairs.mts <base> <head>` prints the paired-seed table in the PR description.
It runs the default `createGenerator` by engine id on `main`, and each
engine's English preset on this PR.

## Throughput

`scripts/perf-compare.mjs --base ../base --head . --rounds 10` ran on an M1 Max.

- `perf-first-commit.txt` (first commit): median head/base time 1.004
- `perf-head.txt` (head): median 1.002, range 0.974–1.026; a second head run had median 0.998, range 0.984–1.014

`construct.mts` times module import and `createGenerator`:

- `createGenerator`: about 3.2 ms on `main`, 3.3 ms on this PR (median)
- module load: about 7 ms slower on this PR
