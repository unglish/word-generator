# Frozen quality baselines

The linguistic benchmark captures the generator and compares a change against the
revision it builds on. It measures structural correctness, distribution changes,
and output composition. Human wordlikeness remains a separate outcome.

Generation is deterministic and the seeds are fixed in the committed protocol, so
a baseline does not need to be stored to be compared: it can be **regenerated**.
The default workflow captures the baseline from a pull request's merge base and the
candidate from its head, with one harness in one environment, and compares the two.
Raw word archives are an optional local cache. The committed `summary.json` and
`review-samples.json.gz` files remain the durable historical record.

New captures compare spelling trigrams with the [ordinary spelling corpus](../data/cmu/ordinary/README.md). Archived runs retain the reference recorded in their manifest. Compare generator revisions with the same harness and reference digest.

## Fixed protocol

`linguistic-quality-v2` runs default lexicon, bare lexicon, and forced bare
monosyllables. Each uses five distinct 32-bit seeds and a continuous RNG stream
of 10,000 draws. A cohort contains **150,000 words**, all with `trace: true`.
Development and validation seeds are separate and globally unique. The three
profiles retain their seeds from `linguistic-quality-v1`.
[Quality protocol](../evaluation/quality/protocol.json)

The first 40 draws of every stream form an unfiltered review sample (200 words per
profile). Duplicate spellings retain their draw multiplicity. Curated defect
witnesses are saved separately and must not substitute for that sample.

The validation cohort is reserved for milestone confirmation. Do not repeatedly
tune against its results. Once used for tuning, it is development data; a new
confirmation cohort requires an explicitly versioned protocol.

## Compare a change against its merge base

```sh
npm run quality:pr
npm run quality:pr -- --base origin/main --out memory/quality-pr/my-change
```

This works from a clean clone with no archives. It finds the merge base of `HEAD`
and `--base` (default `origin/main`), checks that revision out into a temporary
Git worktree, captures it as `baseline/`, captures the current checkout (including
uncommitted generator edits, recorded as a dirty patch) as `candidate/`, and
writes `comparison.json` and `comparison.md` beside them. Both reports identify
each generator's commit, clean or dirty state, and source digest, so an uncommitted
candidate is distinguishable from its commit. The default output is a new
timestamped directory under `memory/quality-pr/`. The base is your local
`origin/main`, so run `git fetch` first. The command removes the temporary
worktree after capture, including when capture fails. If the command is
interrupted, use `git worktree list` to identify its
leftover `unglish-quality-merge-base-*` checkout, confirm that its capture is no
longer running, and remove it with `git worktree remove --force <checkout-path>`.
`git worktree prune` only removes stale registrations after their directories are
gone; it does not delete an existing checkout.

Both sides share the harness at `HEAD`, so evaluator edits never make the two
incompatible. A branch with no generator changes reports zero for every numeric
delta.

Run it locally when a change could move generated output, and cite
`comparison.md` for any distribution claim. CI deliberately does not run it: pull
request checks stay fast and deterministic (see `CONTRIBUTING.md`).

For selection changes, pass the same `baseline/` and `candidate/` directories
to `npm run quality:uci` to compare surface pronunciations by realized root
length and inspect the largest changes with their traces. The scorer also
accepts paired v1 captures when their lexicon-default schedule matches the
current protocol and their traces record word-level stream keys.
[UCI review packet](uci-review-packet.md)

## Capture another revision

To capture the current checkout as a single step, omit `--generator-root`:

```sh
npm run quality:capture -- --id step-01 --cohort development --out memory/quality-runs/step-01
```

`--generator-root` captures words from the generator in another checkout through
its public API, while the evaluator, CMU reference tables, and dependency lock
come from the harness checkout. The manifest's generator commit, dirty flag,
patch, source digest, and effective configuration describe that checkout. Omit it
to capture the harness checkout itself. The other checkout's `src/index.ts` is
imported without installing its dependencies, which works because the generator
has no npm runtime imports; a revision that adds one would need its own
`node_modules`.

### Capture a baseline for v2 comparisons

To compare `3fd474d` with later revisions, capture it with the default v2
protocol from the same harness checkout you use for the candidate. The three v2
profiles use the older generator's lexicon mode.

```sh
quality_v2_checkout=$(mktemp -d)
git worktree add --detach "$quality_v2_checkout" 3fd474d
npm run quality:capture -- --generator-root "$quality_v2_checkout" \
  --id baseline-3fd474d-v2 --cohort development \
  --out memory/quality-runs/baseline-3fd474d-v2
git worktree remove "$quality_v2_checkout"
```

### Replay the original v1 baseline

To reproduce the original 200,000 development draws, extract the four-profile
v1 protocol from the committed development manifest. Use `3fd474d`, which
generated the original draws and supports the text profile. Verification and
rescoring preserve the archived protocol, profile IDs, and draws.

```sh
quality_v1_replay=$(mktemp -d)
node -p 'JSON.stringify(require("./evaluation/quality/baselines/2026-09-26-development-standalone/manifest.json").manifest.protocol)' \
  > "$quality_v1_replay/protocol.json"
git worktree add --detach "$quality_v1_replay/generator" 3fd474d
npm run quality:capture -- --generator-root "$quality_v1_replay/generator" \
  --protocol "$quality_v1_replay/protocol.json" \
  --id regen-original-v1 --cohort development --out memory/quality-runs/regen-original-v1
npm run quality:verify -- --run memory/quality-runs/regen-original-v1
git worktree remove "$quality_v1_replay/generator"
rm "$quality_v1_replay/protocol.json"
rmdir "$quality_v1_replay"
```

### Fidelity probe

When the captured revision has a committed run in `evaluation/quality/baselines/`
with the same protocol, cohort, and clean generator commit, capture first
regenerates the fixed review draws (the first 40 of every seed stream) and
requires each to serialize byte for byte as it does in that run's
`review-samples.json.gz`. Otherwise it refuses before writing anything and names
the first diverging draw, for example `regenerated lexicon-default seed 69212153
draw 3 differs from its committed review sample`. A passing probe is recorded in
the manifest's `fidelityProbes`. Incomplete local directories without a manifest
are skipped. A missing Git-tracked manifest, an invalid completed run, or damaged
matching review samples still stops capture and names the run directory.
The historical regeneration of `3fd474d` passed this probe against both
committed cohorts and reproduced their summaries. A development regeneration on
linux/x64 with a newer Node patch release also passed and matched. The v1 replay
above uses the current reference tables, which yield different distribution
scores for the same words.

Compressed `words/` bytes are not portable: on that Linux machine none of the 20
regenerated archives had the committed SHA-256, although every word was identical.
Compare runs by their summaries, review samples, or decompressed content, not by
archive hashes from another environment.

The probe checked 800 of the original 200,000 draws per cohort. It skips a
dirty generator or a revision without a matching committed run.

Regeneration cannot add evidence a revision never recorded. A metric that needs a
trace field added after a revision cannot be measured on that revision. The
harness does not automatically detect every missing field. When adding a metric,
check that the merge-base generator supplies its evidence and explicitly handle
missing evidence before interpreting a comparison; an absent field must not be
counted as a successful result.

The committed baselines are stored in:

- `evaluation/quality/baselines/2026-09-26-development-standalone`
- `evaluation/quality/baselines/2026-09-26-validation-standalone`

These hold words captured from revision `3fd474d`'s generator. The older
written-v2 human-review snapshot remains a separate historical study.

Each is a rescore of an initial capture (`initial-development`,
`initial-validation`) with an evaluator independent of the human-review code.
Archive hashes, metrics, and original generator provenance were verified identical.
The initial runs are not committed separately: their complete manifests and source
bundles are retained in each directory's `provenance.json.gz`, and their summaries,
review samples, distributions, and witnesses were identical to the committed ones.

Every run records:

- Exact generator and evaluator source contents, effective configuration, Git
  revision and generator patch, protocol, derived CMU reference tables, dependency lock,
  and Node/platform information. Raw CMU source and corpus-builder scripts are not
  bundled; the comparison pins the already-derived tables.
- SHA-256 hashes for every artifact; capture fails if source, evaluator,
  dependencies, or references change during collection.
- Every generated `Word`, including its complete trace, in compressed JSONL files.
- Per-profile and per-seed metrics with explicit eligible denominators, plus
  actual morphology × syllable-count strata.
- Spelling diversity, syllable/phoneme-length and morphology distributions,
  mean letter length, raw phoneme/trigram counts, and union-based Jensen–Shannon
  distances to the pinned CMU references. Missing reference categories remain in
  the comparison with generated probability zero.
- Unfiltered review samples and separately labeled defect witnesses.

A completed run has a `manifest.json` containing a digest of its manifest.
Interrupted captures have no completion manifest. Existing directories are never
overwritten, including interrupted runs; choose a new ID/path when retrying.

The manifests, summaries, source bundles, and compact evidence are versioned in
Git. The much larger `words/` archives are deliberately ignored: they are a local
cache while the generator can still be run. Retain the original archives if you
may need the rescore fallback after a revision becomes impossible to run; that
fallback cannot reconstruct missing archives. Routine regeneration needs no archive
backup. Comparisons verify the pinned summaries and work without raw archives; full verification
(`quality:verify`) and re-scoring read the archives of the run they are given. A
content hash detects alterations relative to its manifest; versioning or retaining
the original manifest is what prevents silently replacing both a file and its
expected hash.

## Compare captured runs

`quality:pr` covers the usual case. To compare the two v2 captures above,
use the capture of `3fd474d` as the baseline and `step-01` as the candidate.

```sh
npm run quality:compare -- \
  --baseline memory/quality-runs/baseline-3fd474d-v2 \
  --candidate memory/quality-runs/step-01 \
  --out memory/quality-comparisons/step-01
```

For a later candidate such as `step-02`, add
`--previous memory/quality-runs/step-01` to measure changes since `step-01`
alongside changes since the baseline. Reports contain exact counts and rates,
percentage-point changes against both references, eligible-denominator changes,
and descriptive per-stream delta ranges. JSON also retains all morphology/length
strata and distribution bins so improvements caused by a changed output mixture
remain visible. The report makes no automatic universal pass/fail claim.

Comparison refuses mismatched cohorts, protocols, evaluators, metric definitions,
reference data, profile/seed schedules, or draw counts. Regenerating both sides
with the current harness and environment is the way to compare across an evaluator
change. Compatibility is checked before environment-probe guidance; `--probe`
cannot make different evaluators comparable. Use `quality:pr` or compare the newly
regenerated runs, and do not edit hashes to force a comparison.

### Runs from different environments

Runs captured together share a Node version and dependency lock and compare
without further checks. A reference (baseline or previous step) whose generation
or evaluation runtime or dependency lock differs from the candidate's is accepted
only when a run captured in the candidate's environment passed the fidelity probe
against that exact reference manifest. That run may be the candidate itself, the
other reference, or one passed with `--probe <run>`. The comparison then lists
each difference in `comparison.json` (`environmentDifferences`) and in a section
of `comparison.md`. The probe tests generation only; an evaluation-runtime
difference is disclosed but not tested by it. Without such a probe it refuses.
`--strict-environment` refuses every environment difference, as earlier versions
did.

## Re-score existing words with a new evaluator

Re-scoring is the fallback for when an old revision can no longer be run, for
example because its generator needs a runtime that is no longer available. It
needs the run's `words/` archives. Start from the most recent rescore of the
cohort so the provenance chain stays complete; for the committed baselines that is
the `-standalone` directory:

```sh
npm run quality:rescore -- \
  --run evaluation/quality/baselines/2026-09-26-development-standalone \
  --id baseline-evaluator-02 \
  --out memory/quality-runs/baseline-evaluator-02
```

Rescoring fully verifies the input archive, then evaluates its exact saved `Word`
objects without calling the generator. Both capture and rescoring use the same
aggregation path. Every draw must match its declared profile, seed, and consecutive
index, and each stream must contain the protocol's exact draw count. Raw compressed
files are copied byte for byte into the new run, independently of the original;
the source directory is never modified.

The new run retains the original generator source, revision, patch, effective
configuration, generation environment, dependency source files, protocol, and
reference tables. It records the current evaluator source and evaluation
environment separately, plus the parent manifest/evaluator digests. Its
`provenance.json.gz` preserves all preceding manifests and source bundles when an
archive is rescored more than once. Historical manifests without a separate
evaluation environment used their recorded generation environment for both.

The new evaluator recomputes metrics, summaries, distribution scores, fixed review
samples, and defect witnesses. Original metrics remain in the original archive.
New evaluator definitions cannot recover observations omitted from historical
traces. Missing-field detection is not automatic: metric authors must check that
the saved traces contain the evidence they need and explicitly handle its absence,
rather than silently counting it as a successful result. Reference changes require
a separate versioned migration; this command deliberately uses the input's frozen tables.

Compare the rescored baseline with a candidate captured or rescored using that
same evaluator. The environment rules above still apply to the generation
environment: rescoring does not erase a difference in how the words were
produced. Existing output directories are rejected, and interrupted
rescoring has no completion manifest, just like interrupted capture.

With the older shared RNG, a change could shift every later draw in a stream.
Compare distributions for those captures. With stage streams, the UCI packet
checks the recorded word key on each side before pairing a draw. Even with a
shared key, a different attempt can win selection. Use the two traces and a
targeted fixture to establish what caused a change. [Paired UCI review](uci-review-packet.md)

## What counts as evidence

| Claim | Required evidence |
|---|---|
| A specific defect was corrected | A traced witness, a meaningful rule/invariant test, and reduced observed violations across profiles |
| A distribution moved toward its reference | Effect sizes, eligible counts, consistency across streams, within-stratum checks, and diversity/regression checks |
| Readers prefer the outputs | Blinded written-wordlikeness judgments on unfiltered samples, with length/morphology controlled |
| Spellings communicate the intended pronunciation | Independent read-aloud judgments compared with intended phones and stress |
| Intended sounds are more plausible | A separate controlled auditory-wordlikeness comparison |

Zero observed violations is a statement about the sampled corpus, not a proof
over all possible seeds. Per-stream ranges describe Monte Carlo variation; they
are not confidence intervals for human preference. Tiny rate movements should not
be treated as established gains from five replicates alone.

Thirteen initial trace metrics distinguish invariants from diagnostics. Examples
include missing primary stress, prohibited primary schwa, zero-weight choices,
stale orthographic traces, duplicate coda segments, stress clashes, and FOOT-vowel
coverage. Diagnostic directions are guides, not universal targets: more /ʊ/ is
useful for an exclusion bug, but maximizing it would be wrong. The hiatus metric
counts affixed words with a traced fallback and is not an alignment proof for every possible future
glide rule. Final open checked vowels likewise require dialect-sensitive judgment.

The quality capture protocol holds its historical CMU tables fixed across
comparisons. Its CMU distances for bare roots are descriptive. The lexicon unit
gates use the [stage references](cmu-root-reference.md#lexicon-stage-references-phase-2)
and the [ordinary words](../data/cmu/ordinary/README.md) instead. Those gates
check audited root phonemes, finished phonemes against ordinary words, and the
finished syllable distribution against full CMU. Syllable accounting is checked
against the resolved affix counts in the trace.

For human comparisons, randomize and hide generator version, retain unfiltered
draws and predefined strata, and use the existing review workflow as a starting
point. Anonymous sessions do not establish independent participants. Do not mix
historical studies or silently revise their frozen wording/samples.

## Step record

For each focused change, record its hypothesis, intended metric/stratum, generator
revision, capture ID, cumulative and previous-step report, targeted tests, observed
regressions, and human evidence when applicable. Define the expected effect before
inspecting the candidate results. Use controlled ablations when changes interact;
a series of improving aggregate scores alone does not isolate causality.

Run the normal suites alongside the benchmark:

```sh
npm run check
npm run test:perf
```

Performance is measured by the existing dedicated performance suite. Capture time
includes compression and trace serialization and is not a generator speed score.

Harness tests cover deterministic captures, capture from another checkout, the
fidelity probe and its refusal, the environment gate, a zero-delta merge-base
comparison, fixed review selection, refusal to overwrite, artifact corruption,
correct affix denominators, missing-category penalties, incompatible comparisons,
cumulative/previous regressions, and missing eligible strata. Rescoring tests also
verify that generation is never invoked, raw archives remain byte-identical,
historical provenance is retained, malformed draw schedules fail, and unchanged
recaptures produce compatible summaries. The harness tests are also included in
`npm test`.
