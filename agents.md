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
2. Add American vowel changes in `src/elements/phonemes.ts`, British ones in
   `src/elements/british-vowels.ts`, and consonant changes, which every variety
   of English shares, in `src/elements/english-inventory.ts`. Maintain the
   existing typed object structure.
3. Update fitted spelling behavior in `src/core/writers/*` and `evaluation/corpus/*`.
4. Add syllable/repair rules in `src/core/*` with tests that validate both
   structure and output behavior.
5. Keep refactors semantics-preserving unless explicitly asked to change output.

## Enforced constraints

| Constraint | Enforcement |
| --- | --- |
| A late review reply belongs to its original batch. | The request and receipt carry the batch identity. `npm run test:review:model`, `test:review:db`, and `test:review:smoke` check recovery. |
| Nucleus replacement preserves root phonotactics after repairs. | One root rime policy covers both replacement paths. The public tests in `src/core/rime-compatibility.test.ts` replay a coda drop and a stressed nucleus repair. |
| An early fallback still reports every executed retry. | One selection result drives the output and trace. `npm run test:root-attempts:model` checks the retry count and selected attempt. |
| A search for a few words never misses one. | `src/core/word-search.test.ts` searches for each of 10,000 generated words on its own and must find it. It also checks the spelling of each word in the common words race. |
| Root proposals use phonological weights. | The root length sampler unconditionally uses phoneme and syllable weights and cluster limits (the letter-length band was retired). |
| Installing the package downloads only what it uses. | `npm run smoke:package-engines` compares the packages that files in `dist/` import with `dependencies` in `package.json`, both ways. A package that only the demo uses goes in `devDependencies`. |
| A branch cannot serve as its own test witness. | ESLint rejects conditional boolean assertions whose branch already proves the result. `findExample` fails when a required witness is absent. |
| A generator has one config, and a root engine reads only its root section and the legality tables built once from its phonology section. | Engine factories take their own config type and the shared `RootPhonology`. In the engine modules listed in `eslint.config.mjs`, ESLint rejects `LanguageConfig` imports from `config/language.js`; inline `import()` types are not checked. Only `src/core/config-sections.ts` splits a language config into those sections. `src/core/engine-config.test.ts` checks that a generator builds at most one set of tables and that engines take repairs, hiatus bridges and onset classes from that one config. |
| Generators share an engine, its tables or a writer only when every setting behind it is equal. | `sameSettings` in `src/config/copy-settings.ts` compares every value. Only an engine or writer registered with `shared: true` can be shared. `src/core/shared-parts.test.ts` changes one deep value at a time, edits a config after building from it, makes sharing generators interrupt each other, and checks that memory is freed. |
| Writers and morphology read only their own config sections. | The same ESLint rule covers `src/core/writers/` and `src/core/morphology/`. |
| The generator core does not depend on any English config, and names no sounds. | ESLint lets `src/core/` and the files it is built on, listed in `eslint.config.mjs`, import only each other. It also rejects any string in `src/core/` with an IPA letter in it, and one-letter strings such as `"s"` outside `src/core/writers/` and `src/core/morphology/`, which compare written letters. Tests are exempt. |
| With `vowelHarmony` set, a root never mixes vowel groups and its suffixes match it. | Sound choice, vowel repairs and suffix attachment all read `src/core/vowel-harmony.ts`. `src/core/vowel-harmony.test.ts` checks each path. `npm run smoke:package-engines` checks 100,000 Tyvelä words. Validation rejects engines and writers that would ignore the rule. |
| Varieties of English share their rules and keep their own data. | `englishVariety` in `src/config/english-variety.ts` builds each variety's config from an `EnglishVariety`, with its own copy of the shared settings. `src/config/british-english.test.ts` empties one variety's config and compares the other's words. ESLint lets the shared files import only each other and the core, and each variety's files only those and its own. `eslint.config.mjs` lists them all. |
| Editing a config does not change a generator already built from it. | `src/core/config-sections.ts` copies every setting, except the dictionary tables of each English variety, which `englishVariety` freezes. The built-in `generateWord` gets its copy in `src/config/english.ts`, because a bundled app can edit `englishConfig` before it loads that generator. `src/core/engine-config.test.ts` empties a config after building from it, and `englishConfig` before `generateWord` loads, and compares the words. |
| A web bundle leaves out what an app does not use, and nothing else. | `sideEffects` in `package.json` names every file that has to run when it loads, which is any file imported as `import "./x.js"`. That includes files in `src/` and `demo/`, because Vite applies the list when it builds the demo. `npm run smoke:package-engines` fails if a file is missing, replays words from an esbuild and a Vite bundle, and checks that a helper alone stays small. It does not check the script inside `demo/index.html`. |
| The English suffix rules write English words. | `src/core/morphology/suffix-words.test.ts` joins each root and suffix in its table with the generator's own code and compares the whole word. `src/config/british-english.test.ts` does the same for what only British English does. |
| The English sound rules allow English roots and refuse impossible ones, and the generator obeys them. | `src/core/sound-sequences.test.ts` checks real and impossible words with the generator's own code, then checks 10,000 generated roots. |
| The Stats tab shows ready-made counts only for the same build and the same settings, and a live run would give the same counts. | `npm run build` writes them with the page's own counting code. `src/tools/demo-stats-run.test.ts` checks which file the page accepts and compares the counts with one pass over the words. |
| Dependencies and local task notes stay out of the Git index. | `npm run lint` checks the tracked paths, including symlinks. |
| Test files share loaded modules. | Both suites set `isolate: false`, so each worker loads the engine and its data once. A test that reloads modules with `vi.resetModules()` calls it again when it finishes. ESLint rejects `vi.mock`, which cannot replace a module that an earlier file loaded. |

## Pull Request Checklist

- Behavior change explained in plain language.
- Tests added/updated and passing locally.
- Trace evidence included for any distribution/outlier claim, in the PR
  description. Do not commit measurement packets, reports or one-off probe
  scripts; keep them in an `archive/pr-<number>` tag
  (`docs/experiments.md#where-evidence-lives`).
- Docs updated when public behavior or workflows change (`README.md`,
  `CONTRIBUTING.md`, relevant files in `docs/`).
