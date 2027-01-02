# Contributing

Thanks for contributing to `@unglish/word-generator`. Keep changes focused on
generating words, on explaining how they were made, and on making the package easy to
use.

## Setup

```bash
npm install
npm test
```

## Workflow

1. Create a focused branch and make small commits.
2. Add or update tests with every change in behavior.
3. Run `npm run check` before you open or update a pull request.
4. Update the docs when something a user sees changes.

## Required checks

```bash
npm run check
```

This runs lint, the type checks, a model of the review app, and the generator and
review tests. **It is the only test run before a merge.** CI checks pull requests with
lint, types and a build, and runs the tests on `main` afterwards. A pull request that
skips `check` can turn `main` red for everyone. If you touch `scripts/`, also run
`npm run test:diagnostics`. While you work, use `npm run test:watch` or
`npx vitest run <file>`.

For tuning and speed:

```bash
npm run test:perf                                # a floor for words per second on your machine
npm run perf:compare -- --base <other-checkout>  # is this checkout slower than that one?
npm run analyze:trigrams
npm run audit:trace
```

For any claim about distribution or quality, capture both versions and compare them
([quality baselines](./docs/quality-baselines.md)), and put the numbers in the pull
request. Measurement output does not go to `main`. See
[where evidence lives](./docs/experiments.md#where-evidence-lives).

## Continuous integration

- **Pull requests** (`ci.yml`): lint, types and build in one required job, `verify`. A
  branch need not be up to date with `main` to merge.
- **Tests** (`tests.yml`): all tests, the review model and the installed package. Runs on
  every push to `main`. To run it on a branch, use
  `gh workflow run tests.yml --ref <branch>`.
- **Review end to end** (`review-e2e.yml`): the review app in a browser with its database,
  and each tab of the demo. Runs on every push to `main`. To run the review part here,
  follow the [verification steps](./docs/human-review.md#verification). For the demo, run
  `npm run test:demo:e2e`.
- **Main** (`main.yml`): runs the two above and deploys the demo once both pass. It also
  times the previous commit and the new one on one machine, and warns when the median time
  grows by more than 5%. If `main` goes red, fix or revert before you merge more. If a job
  is flaky, rerun the failed jobs of the newest run only.

`npm run quality:pr` and `npm run quality:capture` take longer, so run them here when you
need them. For a change in how sounds are chosen, make the
[pronunciation review packet](./docs/uci-review-packet.md) from those captures.

## Coding guidelines

- Use modern TypeScript with strict types.
- Prefer small pure functions and named exports.
- Keep dependencies minimal.
- Keep seeded words the same unless the change is meant to alter them.

[`agents.md`](./agents.md) lists the rules that code must keep.

## Testing rules

A rule table in the config, such as the suffix rules, is the specification. A test
that repeats its letters or percentages only says that a line changed. Test the two
things the table can't show.

- **Whether the rules give the right words.** Write a table of examples, with one row
  for what goes in and what should come out. Each row in
  `src/core/morphology/suffix-words.test.ts` is a root, how it sounds, a suffix and the
  whole word. Use real words. Invent one only for a case that no real word shows.
  Include words that a rule must leave alone, and words where two rules meet. When a
  rule gets a real word wrong, fix the rule. Don't put the wrong spelling in the table.
- **Whether the code applies any rule correctly.** Use small made-up rules, as
  `src/core/morphology/affix-rules.test.ts` does, so the test holds for every language.

When you add a rule, add its rows, then remove the rule and check that a row fails.

`src/core/sound-sequences.test.ts` does the same for which sounds can stand together. It
lists real words the rules must allow and impossible words they must refuse. Some real
words are refused on purpose, such as "football", which is two words joined. They have a
list of their own.

Another language or variety gets its own tables. `affixJoiner(config)` and
`readSounds(config, sounds)` in `src/test-support/sounds.ts` take their rules and sounds
from the config. `src/config/british-english.test.ts` has the British tables.

Before you replace old tests with a table, break the rules and the code in many small
ways in a scratch copy, and record which tests notice each one. Add rows for what only
the old tests catch, and keep an old test when no row can catch it. Put the counts in the
pull request.

### Tests against generated words

A change to how one stage draws moves that stage's later choices in many words
([random streams](docs/stage-random-streams.md)). So a test must not tie a seed to a word.

- **Find your example.** Describe the word you need and search for it with
  `findExample(predicate, { property, limit })` from `src/test-support/find-example.ts`.
  It tries one seed after another and returns the first traced word that matches. Then
  check its behavior, not its spelling. Keep the expected result out of the predicate, so
  that a broken rule can't hide from the search. If no word matches within `limit`, the
  test fails. Find out why the property became rare before you raise the limit. If it is
  rare in English, build a small config with `createGenerator`.
- **Exact words live in one place.** `src/core/golden-output.test.ts` checks the first 40
  words of a few seeded streams, with and without affixes, against
  `golden-output.joint-rime-onset.json` and `golden-output.british-english.json`. When a
  change is meant to alter words, run `npm run golden:update` and review the diff.

## Add a variety of English

British English is the example to follow. A new variety needs:

1. **Vowels** in `src/elements/`. Every variety shares the consonants.
2. **Dictionary counts** in `src/config/data/<variety>/`. Give its roots to the builders in
   `evaluation/corpus/`, as `fitBritish` in `fit.ts` does. Save each source's licence as
   `data/<variety>/<SOURCE>-LICENSE.txt`, so that the package ships it.
3. **A config** in `src/config/`, built by `englishVariety`. If a rule doesn't fit the
   variety, make it a field of `EnglishVariety`. Don't change `src/core` for one variety's
   sounds.
4. **A test** beside the config, with real words for the rules that only this variety has.
5. **An entry** in `GOLDEN_VARIETIES`, in the `exports` of `package.json`, and in
   `VARIETIES` in `eslint.config.mjs`.

## Diagnose from the trace

Don't explain a strange spelling from the spelling alone. Make the word with
`trace: true` and base the claim on what the trace shows. See the
[trace guide](./docs/word-trace-diagnostics.md).

## Pull requests

Say what changed and why, how you checked it (tests, sample size and seed), and what
shifts in the words to expect. Put evidence for quality claims in the description, and
any full packet in an `archive/pr-<number>` tag.
