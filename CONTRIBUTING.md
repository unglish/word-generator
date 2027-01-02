# Contributing

Thanks for contributing to `@unglish/word-generator`.

## Scope

This repository is the word-generation engine only. Keep changes focused on
phonological generation, diagnostics, and library ergonomics.

## Setup

```bash
npm install
npm test
```

## Development Workflow

1. Create a focused branch.
2. Make small, reviewable commits.
3. Add or update tests with every behavior change.
4. Run required checks before opening/updating a PR.
5. Update docs when public behavior changes.

## Required Checks

```bash
npm run check
```

This runs lint, typecheck, both bounded models, and the generator and review
test suites.
**It is the pre-merge test gate:** CI does not run tests on pull requests, only
lint, typecheck and build. Tests run after merge, on `main`, before the demo
deploys. A PR that skips `check` can turn `main` red for everyone. Also run
`npm run test:diagnostics` (the analyzer-sampling checks under `scripts/lib/`)
if you touch `scripts/`. Expect one to two minutes; nearly all of it is
`npm test`. While iterating, use `npm run test:watch` or
`npx vitest run <file>`, and run the full `check` before pushing.

Recommended for tuning and diagnostics:

```bash
npm run test:perf                              # local words/sec floor
npm run perf:compare -- --base <other-checkout>  # paired slowdown check
npm run analyze:trigrams
npm run audit:trace
```

For distribution or quality claims, capture and compare against the frozen
baselines ([`docs/quality-baselines.md`](./docs/quality-baselines.md)) and
include the comparison in the PR description. Measurement output is not
committed to `main`: keep full evidence packets in an `archive/pr-<number>` tag
([`docs/experiments.md`](./docs/experiments.md#where-evidence-lives)).

Lexicon changes are checked in two stages. Bare roots use the audited root
phoneme counts. Finished words use the phoneme and syllable counts of
[ordinary words](./data/cmu/ordinary/README.md).
Run `npm run calibrate:phonemes -- --stage roots` or pass `--stage finished`
when a change justifies recalibrating a stage. See
[the stage reference](./docs/cmu-root-reference.md#lexicon-stage-references-phase-2)
for the corpus inputs and reproduction steps.

## Continuous Integration

- **Pull requests** (`.github/workflows/ci.yml`): one `verify` job (lint,
  typecheck, build), which is the required merge check. About a minute. PRs
  need not be up to date with `main` to merge.
- **Tests** (`.github/workflows/tests.yml`): the generator and review test
  suites, both bounded models, and `test:diagnostics`. It repeats lint and
  typecheck because PR checks may have run against older bases. It runs on
  every push to `main`. To run it on a branch before merging, dispatch the
  *Tests* workflow on that
  branch (`gh workflow run tests.yml --ref <branch>`).
- **Review end-to-end** (`.github/workflows/review-e2e.yml`): Playwright,
  Supabase, database, and smoke tests for the review app. Runs on every push
  to `main`, and on a branch by manual dispatch. To run it locally (Docker
  required), follow the Verification section of
  [`docs/human-review.md`](./docs/human-review.md). A second job in this
  workflow builds the demo page and checks in a browser that each tab shows
  its content. Run it locally with `npm run test:demo:e2e`, which needs no
  Docker.
- **Main** (`.github/workflows/main.yml`): the pre-release gate. Runs the
  Tests and review end-to-end workflows, then deploys the demo to GitHub Pages
  once both pass. If `main` goes red, fix or revert before merging more. It
  also runs the paired performance gate (`npm run perf:compare`), which times
  the previous `main` commit and the new one back to back on the same runner
  and adds a GitHub warning when median generation time increases by more than
  5%. A benchmark execution error still fails the job. Local comparisons exit
  with a failure on a regression unless you pass `--warn-only`.
  The fixed words/sec floor (`npm run test:perf`) is
  local-only, because absolute speed varies about 3x between CI runners.
  Runs are serialised, so back-to-back merges
  may show an intermediate run as cancelled; the newest commit still deploys.
  If a gate flakes, use *Re-run failed jobs* on the newest `main` run only.
  Dispatch the workflow manually on `main` to redeploy without a new commit; a
  dispatch from any other branch skips `deploy`.

Heavier diagnostics (`npm run quality:pr`, `npm run quality:capture`,
`npx vitest bench --run`) are run locally, on demand.
For phoneme-selection changes, use those captures to produce the
[paired pronunciation review packet](docs/uci-review-packet.md).

## Coding Guidelines

- Use modern TypeScript with strict typing.
- Prefer composable, pure functions where practical.
- Keep dependencies minimal.
- Preserve deterministic behavior for seeded generation.
- Prefer named exports for new modules/APIs.

Agent-specific implementation constraints live in
[`agents.md`](./agents.md).

## Boundary Policy API (0.6.0)

Boundary-drop tuning now lives under:

- `generationWeights.boundaryPolicy.equalSonorityDrop`
- `generationWeights.boundaryPolicy.risingCodaDrop`

`generationWeights.probability.boundaryDrop` is removed and should not be used
in new or updated configs.

## Testing Rules

A rule table in the config, such as the suffix rules, is the specification. A
test that repeats its letters or percentages only says that a line changed.
Test the two things the table can't show.

- **Whether the rules give the right words.** Write a table of examples, with
  one row for what goes in and what should come out. Each row in
  `src/core/morphology/suffix-words.test.ts` is a root, how it sounds, a suffix
  and the whole word. Use real words. Invent one only for a case that no real
  word shows. Include words that a rule must leave alone, and words where two
  rules meet. When a rule gets a real word wrong, fix the rule. Don't put the
  wrong spelling in the table.
- **Whether the code applies any rule correctly.** Use small made-up rules, as most
  of `src/core/morphology/attach.test.ts` does, so the test holds for every language.

When you add a rule, add its rows, then remove the rule and check that a row
fails.

`src/core/sound-sequences.test.ts` does the same for which sounds can sit
together. It lists real words the rules must allow, and impossible words they
must refuse, with the part that breaks the rule. Some real words are refused on
purpose, such as "football", which is two words joined. They have their own
list, and each heading gives the reason. The last test checks that the generator
makes only roots these rules allow.

Another language or variety gets its own tables. `suffixJoiner(config)` and
`soundChecker(config)` in `src/test-support/` take their rules and sounds from
the config. `src/config/british-english.test.ts` has the British tables, and
`sound-checker.test.ts` a small Spanish example.

Before you replace old tests with a table, break the rules and the code in many
small ways in a scratch copy, and record which tests notice each one. Add rows
for what only the old tests catch, and keep an old test when no row can catch
it. Put the counts in the pull request.

## Adding a Variety of English

British English is the example to follow. A new variety needs:

1. **Vowels** in `src/elements/`. Every variety shares the consonants.
2. **Dictionary counts** in `src/config/data/<variety>/`. Give its roots to the
   builders in `evaluation/corpus/`, as `fitBritish` in `fit.ts` does. Save each
   source's licence as `data/<variety>/<SOURCE>-LICENSE.txt`, so that the package
   ships it.
3. **A config** in `src/config/`, built by `englishVariety`. If a rule doesn't fit
   the variety, make it a field of `EnglishVariety`. Don't change `src/core`
   for one variety's sounds.
4. **A test** beside the config, with real words for the rules that only this
   variety has.
5. **An entry** in `GOLDEN_VARIETIES`, in the `exports` of `package.json`, and in
   `VARIETIES` in `eslint.config.mjs`.

## Writing Tests Against Generated Words

Each generation stage draws from its own stream
([Per-stage random streams](docs/stage-random-streams.md)), so a change to how
a stage draws moves that stage's later choices in many words, and a new
derivation scheme moves every word. Tests must therefore not pin a seed or draw
index to a particular word.

- **Find your example.** A behavior test describes the word it needs and
  searches for it with `findExample(predicate, { property, limit, ... })` from
  `src/test-support/find-example.ts`. It scans consecutive seeds through the
  public API and returns the first traced word that matches. Then assert the
  behavior on that word, not its spelling. Select examples from recorded inputs,
  such as selected graphemes. Keep the expected output out of the predicate so
  partial regressions cannot disappear from the search. Cover relevant spelling
  variants separately. When no word matches within `limit`, the test fails with
  `No example of <property> within N words`. Treat that as
  a sign the behavior became unreachable or much rarer, not as a seed to
  re-pick. Keep `limit` a few times the expected gap. If the property is rare
  under English weights, build a narrower config with `createGenerator`.
- **Compare stage draws, not caller draws.** To show that a change draws
  nothing, generate each word with and without it from the same seed, and
  require identical words and identical per-stage draw counts with
  `expectSameWordsAndDraws` from `src/test-support/expect-same-draws.ts`. Identical
  words alone do not show it: a draw added at the end of a stage's stream
  changes no word. Counting the caller's draws shows nothing either, since
  every word takes exactly two.
- **Exact output lives in one place.** `src/core/golden-output.test.ts` checks
  the first 40 words (spelling, hyphenation and pronunciation) of
  seeded streams with and without morphology. American English is recorded in
  `src/core/golden-output.joint-rime-onset.json` and British English in
  `src/core/golden-output.british-english.json`. Each case also records every
  stage’s draw count on the first root attempt.
  When a change is meant to alter output or how a stage draws, run
  `npm run golden:update` and review the fixture diff in the PR. A change that
  adds a draw to one stage moves only that stage's count, and the stages that
  run after it in the same word. A count that moves in a stage that runs before
  the changed one means a draw landed in the wrong stream
  ([Per-stage random streams](docs/stage-random-streams.md#guarantees-and-tests)).

## Diagnostics Rule (Important)

For n-gram anomalies and output outliers, use `trace: true` and ground claims in
`WordTrace` evidence. Do not diagnose from surface strings alone.

Reference: [`docs/word-trace-diagnostics.md`](./docs/word-trace-diagnostics.md)

## PR Expectations

Include:

- What changed.
- Why it changed.
- How it was validated (tests, diagnostics, sample size/seed when relevant).
- Any expected distribution shifts or compatibility impact.
- Evidence for distribution or quality claims in the description, with any
  full packet in an `archive/pr-<number>` tag rather than in the diff.
