# Issue #555 E3 — phoneme engine bake-off

Compare `legacy-weighted` with fitted opt-in engines on the development
`lexicon-default` streams. Default English stays on `legacy-weighted`.

## Engines

| Id | Role |
| --- | --- |
| `legacy-weighted` | Baseline (unchanged selection rules) |
| `independent` | Control: onset / nucleus / coda by position |
| `vowel-neighbor` | Nucleus + E2 `vowelNext` neighbour; open vowels carry into the next nucleus when `onsetLength===0` |
| `joint-rime` | Named syllable-based comparison: joint dictionary onset/rime; onset \| previous phone (D3 post-trim) |
| `joint-rime-onset` | As joint-rime, plus nucleus | onset with X4 class-backoff probabilities (α=64) |

`vowel-neighbor` tables: `vowelNextByVowel` / `vowelNextByVowelClass` only (not
`previousVowel`, `interlude`, or `rimeByPos`). Package smoke:
`npm run smoke:package-engines`.


Fitted tables ship as `src/core/engines/data/e2-engine-tables-v1.json` (static
import — browser-safe) and mirror under `data/fitted/`. Surface counts for
rebuild live in tag `archive/pr-574` (removed from the #574 merge diff).

```sh
git show archive/pr-574:evaluation/experiments/e2-vowel-neighbor-fit/counts-surface.json.gz \
  > /tmp/counts-surface.json.gz
node --import tsx evaluation/corpus/build-fitted-engine-data.ts \
  --counts /tmp/counts-surface.json.gz \
  --mapped-roots /path/mapped-roots.jsonl \
  --out src/core/engines/data/e2-engine-tables-v1.json \
  --mirror data/fitted/e2-engine-tables-v1.json
```

## Capture and packet

```sh
PROTO=evaluation/experiments/issue-555-e3/protocol-lexicon-default.json
for eng in legacy-weighted independent vowel-neighbor joint-rime joint-rime-onset; do
  extra=(); [ "$eng" != legacy-weighted ] && extra=(--root-engine "$eng")
  npm run quality:capture -- --id "e3-$eng" --out "memory/e3/$eng" \
    --cohort development --protocol "$PROTO" "${extra[@]}"
done

npm run quality:uci -- \
  --before memory/e3/legacy-weighted --after memory/e3/vowel-neighbor \
  --before-engine legacy-weighted --after-engine vowel-neighbor \
  --out memory/e3/uci-vowel-neighbor

node --import tsx evaluation/experiments/issue-555-e3/rime-survival.ts \
  --run memory/e3/vowel-neighbor --out memory/e3/rime-survival-vowel-neighbor.json
```

Validation seeds stay unused (reserved for a later default decision).

## Evidence

Measurement packets and probes are archived under `archive/issue-555-e3-*`
<<<<<<< HEAD
tags per `docs/experiments.md` (not kept on merge branches). User-facing
=======
tags per `docs/experiments.md` (not kept on the merge branch). User-facing
>>>>>>> 645a40ff (docs(e3): strip one-off measurement packets from merge diff)
comparison: Project store `docs/issue-555-e3-comparison.md`.

```sh
git fetch origin 'refs/tags/archive/issue-555-e3*:refs/tags/archive/issue-555-e3*'
git show archive/issue-555-e3-fu4-18997333:evaluation/experiments/issue-555-e3/packet-fu4/README.md
<<<<<<< HEAD
# Early E3 packet/ (stripped from #576 merge diff):
git show archive/issue-555-e3-fu5-ee55a68b-pre-strip:evaluation/experiments/issue-555-e3/packet/metrics.json | head
```
=======
```

Follow-up 3 packet: `archive/issue-555-e3-fu3-2481eb26`.
>>>>>>> 645a40ff (docs(e3): strip one-off measurement packets from merge diff)
