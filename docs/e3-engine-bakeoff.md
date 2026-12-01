# E3 phoneme engine bake-off

Refs [#555](https://github.com/unglish/word-generator/issues/555) item E3.

Opt-in fitted engines behind the S2 seam. English default stays
`rootEngine: "legacy-weighted"`.

| Id | Role | PR |
| --- | --- | --- |
| `independent` | Control: onset / nucleus / coda by position | this track |
| `joint-rime` | Joint nucleus+coda; onset conditioned on previous phone | follow-up |
| `joint-rime-onset` | As joint-rime, plus nucleus conditioned on onset (X4 backoff) | follow-up |

Runtime tables: `data/fitted/e2-engine-tables-v1.json` (from E2 surface counts).
Capture a non-default engine with `npm run quality:capture -- --root-engine <id>`.

Measurement packets live in evidence tags (`archive/issue-555-e3*`), not on
`main`. See `evaluation/experiments/issue-555-e3/README.md` and
`docs/experiments.md`.
