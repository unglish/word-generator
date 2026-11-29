# Reproduce X2 on X5

For a new round aimed at longer-word rhythm, use the [development stopping rules](STOPPING-RULES.md).

Run `./reproduce.sh ./reproduction-01` from this directory on Node 24.22.1, npm 11.19.1 and Python 3.13. The argument names a fresh results directory. Run the benchmark without other local jobs. Statistical outputs and traces are deterministic; timings depend on the machine.

The two trees were made with `git archive bdf494fa817f60adbdf1513367baa04c3c6ceb71`. For a fresh export, extract that archive into separate `base` and `engine` directories. From the new `engine`, run `git apply --check /absolute/path/to/implementation.patch` and then apply it. Copy the packet's `engine/evaluation/x2` runner directory into your new engine's `evaluation`. Run `npm ci --offline --no-audit --no-fund` in the engine to restore lockfile-matched dependencies from the local cache. Share that installation with the pristine export using `ln -s ../engine/node_modules ../base/node_modules` from the engine. The exported base supplies the parity oracle. Copy the top-level scripts and `inputs` next to the exports and run the replay command above.

The experiment uses the base's `evaluation/quality/protocol.json` and #566's shipped reference and scorer. `inputs/mapped-roots.jsonl.gz` and `inputs/x5-manifest.json` are the exact `run/mapped-roots.jsonl.gz` and `run/manifest.json` from `archive/pr-568` (commit 8b314f389c372ac4aab2d0a73e15917129791621). The rime scorer verifies the inflated file hash, root and surface-spelling censuses, and every archived audited-min3 split. `inputs/scorecard.sha256` pins the decision rule written before examining development outcomes.

The observer sees each root proposal before pruning. Rejected affixed proposals are written only if the production selector spells them and their final surface exists only when selected. Bare proposals that reach spelling also realize their surface. The raw snapshot captures the actual selected nucleus and coda, after any experimental redraw but before boundary or hiatus repair. Traces separately identify which original nucleus the early arm kept or replaced. The extra roll is independent by word, attempt and slot. Structural changes can alter how many ordinary segment draws a changed cluster consumes. The parity check verifies that every common prefix of the ordinary stream was equal on sampled paired attempts.

A trial uses the same command and fit with the chosen trial and candidate supplied to the cohort, performance and legality runners. Compare the closest arm across the same development cells. Do this only when the scorecard's directional floor triggers. A finalist run uses `--cohort validation --finalist <arm>` and, if needed, the trial arguments. It uses the fit trained on all five development folds. Reapply the A-relative gates on validation; early-versus-late eligibility gates are taken from the frozen development comparison.

The output includes per-key returned words, per-cohort counts, full replay examples for each available same-attempt and winner-switch comparison, held-out fitted-rime scores, untraced throughput, and a development listening set with a separate answer key. The randomized listening sheet is preparation for human review.

For the standard test suite, Git-aware capture fixtures need the scratch engine to be its own checkout. When recreating the original experiment directory, the following commands add that metadata to the engine export and leave its files in place.

```sh
origin_objects="$(git rev-parse --path-format=absolute --git-common-dir)/objects"
git init -q --initial-branch=x2-scratch engine
printf '%s\n' "$origin_objects" > engine/.git/objects/info/alternates
git -C engine update-ref refs/heads/x2-scratch bdf494fa817f60adbdf1513367baa04c3c6ceb71
git -C engine reset --mixed -q HEAD
(cd engine && CI=true npm run check)
```

Run `python3 report.py results validation` for the complete development and validation report. For development alone, omit the validation directory. Run `python3 chart.py results/summary.json results/chart.html` to regenerate the development chart. For an authorized development trial, `./run-trial.sh results NEW_TRIAL_OUTPUT TRIAL ARM` checks that the closest arm passed the directional floor, then reuses the other preset arms by paired key.

If the development summary names a finalist, `./run-validation.sh results ./validation-reproduction-01` evaluates that arm and A on the five untouched validation seeds. The script reads the finalist from the development decision. It writes its own paired scores, replay traces, untraced benchmark, fitted-rime comparison, legality audit and blind sheet. `python3 compare-x5.py results/development` independently checks the archived bare-production X5 spelling and generator-supplied root observations.

`surface-coverage.json` combines all realized bare surfaces with selected retained affixed surfaces. It replays first attempts that won and carried affixes to recover that subset with the same root projection. Rejected affixed proposals never realize a surface in the production pipeline.
