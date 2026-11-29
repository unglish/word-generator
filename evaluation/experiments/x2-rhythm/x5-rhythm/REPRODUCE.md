# Reproduce the X5 longer-root rhythm round

Use Node 24.22.1, npm 11.19.1 and Python 3.13. Run commands from this directory. Keep the sibling `x5-local` packet and its archived development streams and fits in place. The round uses local file exports of commit `bdf494fa817f60adbdf1513367baa04c3c6ceb71` and the original #566 scorer. The X5 archived dictionary contains 20,851 distinct mapped roots and has one vote per root. The decision uses audited-min3 lengths in both populations. The generator-supplied split stays available for trace diagnostics. The paired analyzer uses 10,000 keys per fold, five folds, two profiles and both target conditions. In cohort and summary files, key `C` in the trial's own streams refers to its candidate. The original C is in `../x5-local/results/development`.

```sh
python3 baseline.py > baseline.replay.json
python3 fit-rhythm.py
(cd engine && X2_RIME_BASELINE=1 node --import tsx evaluation/x2/rime-fit.ts \
  ../../x5-local/inputs ../../x5-local/results/development ../baseline-rimes.json)
python3 run.py eligible replay-01
python3 run.py after-alternation replay-02
```

Do the benchmark with other local jobs idle. Each fold logs a completed 10,000-key shard after writing and replaying its trace witnesses. Timing logs a completed interleaved block. The watchdog records each unit, with independent inactivity clocks per active fold and a separate clock per scoring task. It terminates the active process groups on a stall and leaves partial outputs on disk. Cohort outputs and fit counts are deterministic. Throughput varies across runs.

The primary quality statistic pairs against A on the same word keys in the saved development cohort. Original B supplies the late-template survival and quality gates. A and the candidate run together again without traces for throughput. `summary.json` contains the full operational scorecard, and `metrics.json` contains the rhythm ranking and stress-stage transitions. `rime-fit.json` reports the frozen audited-min3 comparison with supplied and inferred boundaries, fold-specific rime fits, and stress and weight distributions. Writer legality and first/all realized-surface coverage have separate audit files.

## Replay a traced word

Open a file ending in `.replays.json` and take its exact 16-character key. Pass the matching fold (0–4 for development, 5 for the all-development fit), profile and target condition. A uses the incumbent. C uses the candidate selected by the environment variable. Unset `X2_RHYTHM_VARIANT` for original early-primary C.

```sh
cd engine
X2_RHYTHM_VARIANT=eligible X2_RHYTHM_FIT="$PWD/../rhythm-fit.json" \
  node --import tsx evaluation/x2/replay.ts ../../x5-local/results/fits \
  0 lexicon-bare production C YOUR_16_DIGIT_KEY
```

The replay prints the full selected `WordTrace` plus the traced proposal stages for every executed attempt. The root-attempt accounting uses the shipped selector and trace projection. Fit and seed files are inputs to the replay. The 64-bit key addresses exactly two caller draws.

Trial 02 uses `X2_RHYTHM_VARIANT=after-alternation`. Run `python3 retime.py trial-02-after-alternation` on a separately named copy of its result directory for an isolated timing repeat. The repeat verifies that each checksum, seed and arm order matches the first measured benchmark. The initial timing remains in the trial directory.

Confirming the locked finalist is a single run. `finalist-lock.json` pins the implementation, fits, confirming seed digest and development evidence. `confirmation-access.json` records the run that consumed the seed reservation. To replay a word from that run, use the trace replay above with fold 5, the candidate variant, and the saved 64-bit key.

For a new file export, extract `git archive bdf494fa817f60adbdf1513367baa04c3c6ceb71` into separate `engine` and `base` directories. Apply [implementation.patch](implementation.patch) only to `engine` and copy the packet's `engine/evaluation/x2` runner directory and `engine/tsconfig.rhythm.json` into it. Restore dependencies there with `npm ci --offline --no-audit --no-fund` and point the pristine export's `node_modules` at that installation. The engine's test-only Git metadata uses the pinned base object through an alternates file. See the prior packet's [replay setup](../x5-local/REPRODUCE.md) for that step. The review tests need local IPC and loopback access.

Run the candidate parity check from the exported engine.

```sh
node_modules/.bin/tsc -p tsconfig.rhythm.json
X2_RHYTHM_VARIANT=after-alternation X2_RHYTHM_FIT="$PWD/../rhythm-fit.json" \
  node --import tsx evaluation/x2/verify.ts ../../x5-local/results/fits ../verification/parity-replay.json
```
