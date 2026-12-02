# E3 phoneme engine bake-off

Refs [#555](https://github.com/unglish/word-generator/issues/555) item E3.

English defaults to `joint-rime-onset`. Set `rootEngine: "legacy-weighted"`
on an English config to reproduce words generated with the previous engine.

| Id | Role | PR |
| --- | --- | --- |
| `independent` | Control: onset / nucleus / coda by position | #576 |
| `vowel-neighbor` | Nucleus + following sound from E2 `vowelNext` (carry across open boundaries when the plan permits) | #576 |
| `joint-rime` | Syllable-based joint dictionary onset/rime; onset \| previous phone (D3 post-trim) | #577 |
| `joint-rime-onset` | As joint-rime, plus nucleus \| onset with X4 class-backoff (α=64) | #579 |

`vowel-neighbor` uses split-independent E2 **vowelNext** tables only
(`vowelNextByVowel` / `vowelNextByVowelClass`). It does **not** use
`previousVowel`, `interlude`, or dictionary `rimeByPos`.

Runtime tables: `src/core/engines/data/e2-engine-tables-v1.json` (static JSON
import; mirrored under `data/fitted/`). Capture a non-default engine with
`npm run quality:capture -- --root-engine <id>`. Package import smoke:
`npm run smoke:package-engines` (plain Node, no tsx).

Measurement packets live in evidence tags (`archive/issue-555-e3*`), not on
`main`. See `evaluation/experiments/issue-555-e3/README.md` and
`docs/experiments.md`.
