# Reproducing X2

Run from the root of `unglish/word-generator` at `822a9e94caf4ff86560c7e24109364c0fa71ab21`. The experiment was run with Node 24.22.1, npm 11.19.1 and Python 3.13.18 on arm64 macOS. The archive contains the implementation patch, experiment drivers, held-out fits, metrics, paired review traces and the verification logs. The full per-draw output can be regenerated using the commands below. Each stream has a SHA-256 entry in `memory/x2/packet-manifest.json`.

On a clean copy at that revision, extract the archive at the repository root, apply `git apply --check memory/x2/implementation.patch`, then `git apply memory/x2/implementation.patch`. Run `npm ci`. This checkout already contains the patch. All files below are relative to the repository root.

## Generate and audit

```sh
node --import tsx memory/x2/cohorts.ts --fit-only --out memory/x2/fits
node --import tsx memory/x2/cohorts.ts --fit-repair-only --out memory/x2/fits
node --import tsx memory/x2/cohorts.ts --fits memory/x2/fits --out memory/x2/cohorts
node --import tsx memory/x2/cohorts.ts --repair-arm --fits memory/x2/fits --out memory/x2/repair-cohorts
python3 memory/x2/summarize.py --repair-cohorts memory/x2/repair-cohorts --pair-repair --output memory/x2/summary.json
node --import tsx memory/x2/cohorts.ts --witness --out memory/x2/verification
```

Each of the two cohort commands runs both letter-target conditions and all 20 development streams. For sharding, use `--fold 0` through `--fold 4` with `--cell production` or `--cell no-letter-targets`. Use `--profile lexicon-default --fold 0 --cell production --replay 7` with `--fits memory/x2/fits` to replay the original *ergast* example through A/B/C. Add `--repair-arm` for D and use a distinct `--out` directory. The public generator consumes an uninterrupted seeded stream. A word key records the two caller RNG values needed to replay a single draw directly.

## Score the results

The archived `archive/pr-553` tag points to commit `6f98ac5cd5d17a71e80df83cfe781ca77a7bcff5` and supplies the 45,904 ordinary dictionary pronunciations and spellings and the prior held-out comparison. Python 3.11+ is required by the scorer. The phone map in this packet comes from the repository's `ipaToArpabet` mapping. Models are evaluated on returned words, including repeats.

```sh
python3 memory/x2/verification/archive-guides.py
python3 memory/x2/verification/score-cohorts.py memory/x2/cohorts memory/x2/verification/surface-guides.json --repair-directory memory/x2/repair-cohorts
python3 memory/x2/verification/score-cohorts.py memory/x2/cohorts memory/x2/verification/surface-guides-no-length.json --repair-directory memory/x2/repair-cohorts --cell no-letter-targets
python3 memory/x2/verification/review-stress.py
node --import tsx memory/x2/verification/replay-review.ts
python3 memory/x2/verification/summarize-guides.py
for condition in production no-letter-targets; do
  node --import tsx memory/x2/verification/verify-writer.ts "$condition" ABC
  node --import tsx memory/x2/verification/verify-writer.ts "$condition" D
done
```

The review script reads 200,000 paired lexicon draws across both letter-target conditions. It reproduces Fable's B/C split by secondary stress on the retained C root, the share of surface phones pronounced /ə/, and within-group bootstrap intervals. Its output records the number of words and eligible scores in each group. [Secondary-stress review](verification/review-stress.json)

The original reviewer scripts cover all 400,000 paired draws. Run the loader first to build their local score cache. The two analyses read that cache and print the aggregate scores, resampling intervals and subgroup comparisons.

```sh
python3 memory/x2/verification/fable/load.py memory/x2/verification/fable/draws.pkl
python3 memory/x2/verification/fable/an1.py memory/x2/verification/fable/draws.pkl
python3 memory/x2/verification/fable/an2.py memory/x2/verification/fable/draws.pkl
```

For the spelling guide, build KenLM revision `4cb443e60b7bf2c0ddf3c745378f76cb59e254e5` outside the project and supply the folder containing `lmplz` and `query`. Train and verify the five folds once before scoring either condition. This is a study dependency, outside the npm package.

```sh
python3 memory/x2/verification/kenlm.py --bin "$KENLM_BIN" --verify-only
python3 memory/x2/verification/kenlm.py --bin "$KENLM_BIN" --cell production
python3 memory/x2/verification/kenlm.py --bin "$KENLM_BIN" --cell no-letter-targets
```

## Verify and time

Set `X2_BASE` to a clean checkout of the pinned revision. Use a new output directory for each quality capture. The command below produces both the reference and the working-tree archives, then compares them. The extra parity pass checks every byte and compares the observed experimental control with the default generator.

```sh
CI=true VITEST_MIN_THREADS=1 VITEST_MAX_THREADS=2 npm run check
npm run test:diagnostics
npm run quality:pr -- --base 822a9e94 --out memory/x2/quality-rerun
python3 memory/x2/verification/verify-control.py --baseline memory/x2/quality-rerun/baseline --candidate memory/x2/quality-rerun/candidate
npm run audit:rejections -- --generator-root "$X2_BASE" --out memory/x2/base-rejections.json
npm run audit:rejections -- --out memory/x2/candidate-rejections.json --compare memory/x2/base-rejections.json
npm run test:perf
npm run perf:compare -- --base "$X2_BASE"
node --import tsx memory/x2/cohorts.ts --benchmark --repair-arm --fits memory/x2/fits --fold 0 --count 5000 --out memory/x2/perf
python3 memory/x2/verification/summarize-perf.py
node --import tsx memory/x2/verification/interleaved-perf.ts
python3 memory/x2/verification/summarize-interleaved.py
```

Run timing alone. The configured experiment rotates A/B/C/D through each position, warms each factory, and records traced and untraced timings separately for every profile and target condition. The normal default-API comparison uses fresh Node processes and ten alternating rounds.
