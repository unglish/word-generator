# AGENTS.md

Rules for people and coding agents who work on `@unglish/word-generator`.

## Non-negotiables

1. **Determinism.** The same config, options and seed or random stream give the same word.
2. **Trace first.** Base any claim about where a sound or spelling comes from on
   `trace: true`, not on the finished words.
3. **Plausible English.** Keep to sounds and spellings that English could have, unless a
   change is meant to do something else.
4. **Few dependencies.** The package has none at run time. Prefer plain TypeScript.
5. **Strict types and reusable functions.** TypeScript's types are the only check of a
   config.

## Where things go

| Change | Place |
| --- | --- |
| American vowels | `src/elements/phonemes.ts` |
| British vowels | `src/elements/british-vowels.ts` |
| Consonants of every variety | `src/elements/english-inventory.ts` |
| English sound and root rules | `src/config/english-roots.ts` |
| English affixes and their spelling rules | `src/config/english-suffixes.ts` |
| What sets one variety apart | `src/config/english.ts`, `src/config/british-english.ts` |
| What a config can say | `src/config/language.ts` |
| How words are made | `src/core/`, starting from `generate.ts`. See [the stages](docs/stage-boundaries.md). |
| The dictionary tables and how they are fitted | `evaluation/corpus/` |

- Use the public functions `generateWord`, `generateWords` and `createGenerator` to make
  words.
- Describe a language in its config. Code in `src/core/` works for any language.
- Model sounds as structured objects, not as loose strings. Derive how an onset, nucleus
  or coda behaves from the sounds' features and weights.
- Prefer small helper functions that classify or filter over branches inside other code.
- Keep a refactor's words the same unless you are asked to change them.
- Run `npm run check` before you push. It is the only test run before a merge. Also run
  `npm run test:diagnostics` if you touch `scripts/`.
- For a tuning change, add a test with seeds and, where you can, one on a distribution.
  Check the side effects on a large sample ([tuning](TUNING.md)).

## Enforced constraints

| Constraint | Enforcement |
| --- | --- |
| The core depends on no English, and names no sounds. | ESLint lets `src/core/` and what it is built on import only each other. It rejects strings with an IPA letter in `src/core/`, and one-letter strings such as `"s"` outside `writers/` and `morphology/`, which compare written letters. Tests are exempt. |
| Varieties of English share rules and keep their own data. | `englishVariety` builds each config from an `EnglishVariety`. ESLint lets the shared files import only each other and the core, and each variety's files only those and its own. `eslint.config.mjs` lists them. |
| A generator never changes its config, and no word changes a later one. | `src/core/generate.test.ts` freezes a config, changes the words it gets and compares. |
| A change to how one stage draws moves no other stage's draws. | Each stage has its own stream. `src/core/stage-streams.test.ts` pins every stream's seed. |
| Exact words change only on purpose. | `src/core/golden-output.test.ts` compares both varieties with recorded words. |
| The suffix rules write English words. | `src/core/morphology/suffix-words.test.ts` joins each root and suffix in its table with the generator's own code. `src/config/british-english.test.ts` does the same for what only British English does. |
| The sound rules allow English roots, refuse impossible ones, and bind the generator. | `src/core/sound-sequences.test.ts` checks real and impossible words, then generated roots. |
| A root never mixes vowel groups, and its suffixes match it. | `src/core/vowel-harmony.test.ts` checks roots, suffixes and repairs. `npm run smoke:package-engines` checks many Tyvelä words. |
| A search for a few words never misses one. | `src/core/word-search.test.ts` searches for generated words and compares with spelling every word. |
| Installing the package downloads only what it uses. | `npm run smoke:package-engines` compares the packages that `dist/` imports with `dependencies`, both ways. A package that only the demo uses goes in `devDependencies`. |
| A web bundle leaves out what an app does not use, and nothing else. | `sideEffects` in `package.json` names every file that has to run when it loads. The same smoke test fails if one is missing, replays words from an esbuild and a Vite bundle, and checks that a helper alone stays small. It does not check the script inside `demo/index.html`. |
| A branch cannot serve as its own test witness. | ESLint rejects an assertion inside a branch that already proves it. `findExample` fails when no word matches. |
| Test files share loaded modules. | The test suites set `isolate: false`. ESLint rejects `vi.mock`, which cannot replace a module that an earlier file loaded. A test that reloads modules with `vi.resetModules()` calls it again when it finishes. |
| A late review reply belongs to its original batch. | The request and receipt carry the batch identity. `npm run test:review:model`, `test:review:db` and `test:review:smoke` check recovery. |
| The Stats tab shows ready-made counts only for the same build and settings. | `npm run build` writes them with the page's own counting code. `src/tools/demo-stats-run.test.ts` checks which file the page accepts and compares the counts with one pass over the words. |
| Every case of a union is handled, and no type is hidden. | In `src/`, `scripts/` and `evaluation/`, ESLint rejects a `switch` that misses a case or adds a `default` to hide one, `any`, `!`, casts that change nothing and promises nobody waits for. In `src/` it also rejects every use of an `any` value. Tests are exempt. |
| A function in the engine stays small. | ESLint limits each function in `src/` to 20 branches, 6 parameters and 4 nested blocks, and each file to 300 lines of code. Split the function instead of raising a limit. |
| No unused names and no missing returns. | The TypeScript settings reject them. |
| Dependencies and local task notes stay out of the Git index. | `npm run lint` checks the tracked paths, including symlinks. |

## Pull requests

- Explain the change in behavior in plain words.
- Put trace evidence for any claim about distributions in the description. Don't commit
  measurement packets, reports or one-off scripts. Keep them in an
  `archive/pr-<number>` tag ([where evidence lives](docs/experiments.md#where-evidence-lives)).
- Update `README.md`, `CONTRIBUTING.md` and `docs/` when something a user or contributor
  sees changes.
