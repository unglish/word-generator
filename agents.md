# AGENTS.md

Operational guidance for human contributors and coding agents working in
`@unglish/word-generator`.

## Non-Negotiables

1. Determinism: same config + same seed/RNG stream => same output.
2. Trace-first diagnostics: for n-gram outliers, use `trace: true` and ground
   claims in `WordTrace` evidence (`stages`, `graphemeSelections`, `structural`,
   `repairs`, `morphology`).
3. Phonological fidelity: preserve plausible English-like phonotactics unless a
   change explicitly introduces a stylized mode.
4. Minimal dependencies: avoid large runtime libraries; prefer native
   TypeScript/JavaScript.
5. Typed, composable APIs: preserve strict TypeScript and reusable functions.

## Implementation Rules

### Logic 

- Prefer small helper functions for classification/filtering rather than inline
  branching.

### Linguistic Modeling

- Model phonological data as structured objects, not ad-hoc string unions.
- Keep onset/nucleus/coda behavior derivable from weighted properties.
- Treat syllable structure and cluster constraints as config-driven behavior.
- When changing repairs or weighting, verify side effects on large samples.

### Testing and Performance

- For generator tuning, include deterministic seed-based checks and a
  distribution-oriented test where practical.
- Run `npm run check` (lint, typecheck, bounded models, and test suites) before
  pushing. It is the only pre-merge test gate: PR CI runs just lint, typecheck
  and build. The full suite, `npm run test:diagnostics` and the review
  end-to-end tests run on `main` after merge and gate the deploy.
- Use existing scripts for diagnostics:
  - `npm run test:perf`
  - `npm run quality:capture` / `npm run quality:compare`
    (see `docs/quality-baselines.md`)
  - `npm run analyze:trigrams`
  - `npm run audit:trace`

## Task Guidance for Agents

1. Generate words through public APIs (`generateWord`, `generateWords`,
   `createGenerator`) only.
2. Add phoneme inventory changes in `src/elements/phonemes.ts` and maintain the
   existing typed object structure.
3. Add grapheme behavior in `src/elements/graphemes/*` with positional/context
   weighting.
4. Add syllable/repair rules in `src/core/*` with tests that validate both
   structure and output behavior.
5. Keep refactors semantics-preserving unless explicitly asked to change output.

## Enforced constraints

| Constraint | Enforcement |
| --- | --- |
| A late review reply belongs to its original batch. | The request and receipt carry the batch identity. `npm run test:review:model`, `test:review:db`, and `test:review:smoke` check recovery. |
| Nucleus replacement preserves root phonotactics after repairs. | One root rime policy covers both replacement paths. The public tests in `src/core/rime-compatibility.test.ts` replay a coda drop and a stressed nucleus repair. |
| An early fallback still reports every executed retry. | One selection result drives the output and trace. `npm run test:root-attempts:model` checks the retry count and selected attempt. |
| Root proposals use phonological weights. | The root length sampler receives phoneme and syllable weights and cluster limits. `src/core/root-length-proposal.test.ts` checks the public trace under different letter targets. |
| A branch cannot serve as its own test witness. | ESLint rejects conditional boolean assertions whose branch already proves the result. `findExample` fails when a required witness is absent. |
| A generator has one config, and a root engine reads only the engine config translated from it and the legality tables built from it once. | Engine factories take their own config type and the shared `RootPhonology`. In the engine modules listed in `eslint.config.mjs`, ESLint rejects `LanguageConfig` imports from `config/language.js`, imports from `config/english.js`, `config/english-roots.js`, `elements/phonemes.js` and the package `index`; inline `import()` types are not checked. Only `src/core/engines/language-adapters.ts` translates a language config. `src/core/engine-config.test.ts` checks that the tables are built once per generator and that engines take repairs, hiatus bridges and onset classes from that one config. |
| A writer other than `legacy` reads only the writer config translated from the language config. | The same ESLint rule covers `src/core/writers/`, except `legacy.ts`, `registry.ts` and `src/core/writers/language-adapters.ts`, which is the only writer module that translates a language config. |
| Dependencies and local task notes stay out of the Git index. | `npm run lint` checks the tracked paths, including symlinks. |

## Pull Request Checklist

- Behavior change explained in plain language.
- Tests added/updated and passing locally.
- Trace evidence included for any distribution/outlier claim, in the PR
  description. Do not commit measurement packets, reports or one-off probe
  scripts; keep them in an `archive/pr-<number>` tag
  (`docs/experiments.md#where-evidence-lives`).
- Docs updated when public behavior or workflows change (`README.md`,
  `CONTRIBUTING.md`, relevant files in `docs/`).
