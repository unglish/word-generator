# English root engines

English selects `joint-rime-onset`. Select `legacy-weighted` explicitly to replay the previous English engine. A language config that omits `rootEngine` uses `legacy-weighted`.

The experimental IDs `independent`, `vowel-neighbor`, and `joint-rime` were retired after the comparison. The archive contains the five engine implementations, their tests, the fitting tools, and instructions for replaying the comparison. [Five-engine archive](https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff/evaluation/experiments/issue-555-e3)

Run `npm run smoke:package-engines` to replay the two shipped engines in a fresh npm consumer. After a build, `npm run demo:check-worker-sync` replays the English default through the demo worker. The main-branch test workflow runs both checks before deploying the demo.
