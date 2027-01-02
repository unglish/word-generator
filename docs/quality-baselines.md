# Quality baselines

Compare the words of two versions of the generator on fixed seeds. Use this for any claim
that a change makes the words better, worse or no different.

Words follow from their seeds, so a baseline need not be stored. The harness makes the
words of both versions again, in one place and with one set of measurements.

## Compare your change with main

```sh
git fetch
npm run quality:pr
npm run quality:pr -- --base origin/main --out memory/quality-pr/my-change
```

This finds the merge base of `HEAD` and `--base`, checks it out in a temporary worktree, and
captures it as `baseline/`. It captures your checkout as `candidate/`, with edits you have not
committed. Then it writes `comparison.md` and `comparison.json` beside them. Put the numbers
that matter in the pull request.

A change that touches no words shows zero everywhere. CI does not run this.

If you stop it halfway, a worktree named `unglish-quality-merge-base-*` can stay behind. Find
it with `git worktree list` and remove it with `git worktree remove --force <path>`.

For a change in sounds, give the same two directories to the
[pronunciation review](uci-review-packet.md).

## The protocol

[`protocol.json`](../evaluation/quality/protocol.json) has three profiles: words with affixes,
bare words, and bare words of one syllable. Each has five seeds and 10,000 words for each,
all traced. That makes 150,000 words.

There are two cohorts with seeds of their own. Use **development**, the default, for your work.
Keep **validation** for the last check of something important. Once you tune on it, it is
development data too.

The first 40 words of each seed are a fair sample for people to look at. Words picked because
they show a defect are stored apart. Don't mix them.

## Other captures

```sh
npm run quality:capture -- --id step-01 --out memory/quality-runs/step-01
npm run quality:capture -- --generator-root /path/to/other/checkout --id old --out memory/quality-runs/old
npm run quality:compare -- --baseline memory/quality-runs/old --candidate memory/quality-runs/step-01 \
  --out memory/quality-comparisons/step-01
```

`--generator-root` takes the words from another checkout, which must be the top of a Git
checkout. The measurements still come from this one. `--previous <run>` adds a second column of
changes, since an earlier step. `npm run quality:verify -- --run <run>` checks every file of a run.

A run directory must be new. Without a `manifest.json` it was interrupted and can't be used.
Each run records the source, config, commit, dirty edits, references, Node version and the
SHA-256 of its files. Its `words/` are large and stay out of Git.

`compare` refuses runs that differ in cohort, protocol, measurements or references. It also
refuses runs from different Node versions or dependencies, unless a run from the candidate's
environment passed the fidelity probe against the other one (`--probe <run>`).
`--strict-environment` refuses those too. The simplest fix is always to capture both again.

### The first baselines

`evaluation/quality/baselines/` keeps [two runs](../evaluation/quality/baselines/README.md) of the
generator of September 2026, commit `3fd474d`. When you capture that commit with their protocol,
the harness first makes their 40 words for each seed again and stops if one differs. That is the
fidelity probe. To repeat the development run:

```sh
replay=$(mktemp -d)
node -p 'JSON.stringify(require("./evaluation/quality/baselines/2026-09-26-development-standalone/manifest.json").manifest.protocol)' \
  > "$replay/protocol.json"
git worktree add --detach "$replay/generator" 3fd474d
npm run quality:capture -- --generator-root "$replay/generator" --protocol "$replay/protocol.json" \
  --id regen-original-v1 --out memory/quality-runs/regen-original-v1
git worktree remove "$replay/generator"
```

Leave `--protocol` out to compare `3fd474d` with today's words instead.

### Measure old words again

If a version can't run any more but its `words/` still exist, score them with today's
measurements:

```sh
npm run quality:rescore -- --run <run> --id <new-id> --out <new-directory>
```

It makes no words and keeps the run's own references. A measurement that needs something the old
traces lack can't be rescued this way. Check that before you read a zero as good news.

## What counts as evidence

| Claim | What it takes |
| --- | --- |
| A defect is fixed | A traced example, a test of the rule, and fewer cases in every profile |
| The words moved toward English | The size of the change, its counts, the same direction on each seed, and no loss elsewhere |
| Readers like the words better | [Blind ratings](human-review.md) of a fair sample |
| The spelling tells the reader the sounds | People who read the words aloud |

No case in a sample is not proof that there are none. The spread between seeds shows the noise of
sampling, not how sure you can be about readers.

`evaluation/quality/metrics.ts` defines each measurement. Some must be zero, such as a word of two
syllables without main stress. Others only describe the words, and "more" is not always better.
Three look at traces of older versions only: affixes joined by an extra consonant, and two about
the spelling trace of an earlier writer.

The distances to the dictionary use older whole-dictionary counts for sounds, so that runs stay
comparable. For bare roots they only describe. The [phoneme limits](../TUNING.md#6-keep-it) in
`npm test` use better references.

Say before you look at the results what you expect to change. Test changes that affect each other
one at a time.
