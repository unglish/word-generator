# Reproduce and replay locally

Both scratch engines use Node 24.22.1, npm 11.19.1 and Python 3.13. Their base is
`bdf494fa817f60adbdf1513367baa04c3c6ceb71` plus the original rhythm
instrumentation patch. Export this commit from the repository root with
`git archive`. Apply [the archived patch](../x5-rhythm/implementation.patch)
in a scratch export using the [previous setup](../x5-rhythm/REPRODUCE.md).
The new runner sources live under `engine/evaluation/x2` and
`engine-returned/evaluation/x2`. The second engine contains the experimental
returned-word hook and shares the first engine's offline-installed packages.
The pristine parity oracle points to the archived, pinned base export.

Rails and control data live in [the registered protocol](PROTOCOL.md),
[the original scorecard](../x5-local/SCORECARD.md) and [seed digests](seed-digests.json).
A is the incumbent, B the late template baseline, P the original early-primary C,
and C the candidate in each new stream. All word generation calls use the
public `createGenerator().generateWord()` pipeline.

## Replay one key

Use the profile, target and key from a trial's `replay-summary.json` or
`cohorts/*.replays.json`. New phases all use fit index 5. A historical
capacity witness identifies its own fold-excluded fit index. Keep X2 fresh seed
variables unset because the key already encodes both draws.

```sh
cd engine-returned
X2_RHYTHM_VARIANT=returned-inert X2_RHYTHM_FIT="$PWD/../returned-inert-fit.json" \
  node --import tsx evaluation/x2/replay.ts ../../x5-local/results/fits \
  5 lexicon-default production C WORD_KEY
```

Use arm P with the same command to see the original early-primary path.
For the archived-list candidate, enter `engine` and use variant
`stable-topup` with `original-topup-fit.json`. For the four-syllable hybrid,
enter `engine-hybrid` and use variant `hybrid` with `hybrid-fit.json`. The output includes the full
selected `WordTrace` and all executed proposals, including pruned proposals.
The final returned placement stage records the changed stress on the actual
returned word. The orthographic, morphology and pronunciation stage records
precede this hook.

## Verify analytics and typed replay

```sh
node seed-keys.mjs
python3 capacity-summary.py returned-inert
cd engine-returned
node_modules/.bin/tsc -p tsconfig.rhythm.json
X2_RHYTHM_VARIANT=returned-inert X2_RHYTHM_FIT="$PWD/../returned-inert-fit.json" \
  node --import tsx evaluation/x2/verify.ts ../../x5-local/results/fits ../parity-replayed.json
CI=true npm run check
```

The archived traces and fit training folds come only from
`x5-local/results/development`. No prior validation or confirmation draw is
used. Recreate the archived capacity in a fresh packet copy with
`python3 historical-capacity.py`. The original pre-surface counterfactuals are
replayable with `engine/evaluation/x2/slot-counterfactual.ts` and their exact
inputs are included beside the corresponding key.

The tuning runner is
`python3 followup.py returned-inert returned-inert-fit.json NEW_TUNING_DIR`.
Use `stable-topup` with `original-topup-fit.json` for the first variant.
For the archived-list benchmark, create `verification/first-benchmark-ready`
once other local jobs are idle. It is a timing latch only.
Recompute a completed decision with `python3 decide.py TRIAL_DIR` in a copy
to preserve evidence digests. Recompute example selection with
`python3 replay-summary.py TRIAL_DIR`. The locked replication and terminal
directories carry their one-time access records. Replay specific words or
recompute saved analytics to verify them.

The tuning hybrid's exhaustive branch comparison is
`python3 branch-parity.py tuning-hybrid`. It compares independently
generated word, morphology and selection projections on all paired keys.
Inactive observational stages differ between the engines.
