# Issue #555 E3 — phoneme engine bake-off

Compare `legacy-weighted` with fitted opt-in engines on the development
`lexicon-default` streams. Default English stays on `legacy-weighted`.

## Engines

| Id | Role |
| --- | --- |
| `legacy-weighted` | Baseline (unchanged selection rules) |
| `independent` | Control: onset / nucleus / coda by position |
| `joint-rime` | Joint nucleus+coda; onset \| previous phone |
| `joint-rime-onset` | As joint-rime, plus nucleus \| onset with X4 class backoff |

Fitted tables: `data/fitted/e2-engine-tables-v1.json` (from E2 surface counts +
mapped-roots onset conditionals). Rebuild:

```sh
node --import tsx evaluation/corpus/build-fitted-engine-data.ts \
  --counts evaluation/experiments/e2-vowel-neighbor-fit/counts-surface.json.gz \
  --mapped-roots /path/mapped-roots.jsonl \
  --out data/fitted/e2-engine-tables-v1.json
```

## Capture and packet

```sh
PROTO=evaluation/experiments/issue-555-e3/protocol-lexicon-default.json
for eng in legacy-weighted independent joint-rime joint-rime-onset; do
  extra=(); [ "$eng" != legacy-weighted ] && extra=(--root-engine "$eng")
  npm run quality:capture -- --id "e3-$eng" --out "memory/e3/$eng" \
    --cohort development --protocol "$PROTO" "${extra[@]}"
done

npm run quality:uci -- \
  --before memory/e3/legacy-weighted --after memory/e3/joint-rime \
  --before-engine legacy-weighted --after-engine joint-rime \
  --out memory/e3/uci-joint-rime

node --import tsx evaluation/experiments/issue-555-e3/rime-survival.ts \
  --run memory/e3/joint-rime --out memory/e3/rime-survival-joint-rime.json
```

Validation seeds stay unused (reserved for a later default decision).

## Evidence

Measurement packets and probes are archived under `archive/issue-555-e3-*`
tags per `docs/experiments.md`. User-facing comparison:
Project store `docs/issue-555-e3-comparison.md`.
