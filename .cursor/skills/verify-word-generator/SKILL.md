---
name: verify-word-generator
description: Verify the installed @unglish/word-generator Node API after changes to seeded generation, morphology, traces, root engines, or npm packaging. Capture a reproducible consumer run.
---

# Verify the word generator

Exercise the package a Node consumer installs. Choose the user action in the [feature map](features/README.md). For a change to the browser demo, see the [demo worker check](../../../scripts/check-demo-worker-sync.mjs). For the separate anonymous review app, use its [browser and database verification guide](../../../docs/human-review.md#verification).

## Launch

From the repository root, install the locked dependencies in a fresh checkout. Use a Node version supported by the build, such as Node 24, with npm on PATH.

```sh
npm ci
.cursor/skills/verify-word-generator/verify replay
```

The second command builds the current working tree, packs it, installs the tarball in an empty temporary consumer, and imports it by package name. The `doctor` record with a spelling and pronunciation means the installed package can generate a word. The requested check runs immediately afterward. The library needs no port, account, database, or seed files. npm needs its cache and access to any missing dependencies.

Each launch owns its consumer and starts a new Node process per scenario. Concurrent builds need separate checkouts because `npm run build` replaces the checkout's compiled output and demo worker.

## Doctor

Run `.cursor/skills/verify-word-generator/verify doctor` to diagnose packaging. Inside the fresh consumer, the read-only check resolves the package name, checks the entry against its installed manifest, and generates a word with seed 42. Inspect `entry`, `packageVersion`, `nodeVersion`, and `word` in its JSON record. If installation failed before the probe ran, use the npm error in the transcript.

## Drive

```sh
.cursor/skills/verify-word-generator/verify
.cursor/skills/verify-word-generator/verify trace morphology
```

With no arguments, the helper exercises every mapped feature. Arguments select specific features in one build. The [post-merge test workflow](../../../.github/workflows/tests.yml) runs the full helper. In the same consumer, the [package smoke test](../../../scripts/package-engine-smoke.mjs) replays shipped-engine goldens and compiles and runs a strict TypeScript consumer.

## Evidence

The first output line names a fresh directory under `tmp/verify-word-generator/`. Keep its `run.log` and `exit-code` together. The header records HEAD and lists staged, unstaged, and untracked paths, or says `clean`. For a dirty run, the tarball hash identifies the package you tested. Reproducing it requires the local changes too.

Each feature prints one JSON record with its options and what it saw, after its checks pass. A witness search names the seed it found, or fails with the range and options it tried. A passing run has a record for every requested feature, `package smoke OK`, and exit code `0`. The first failure stops the run. Rerun any later features by name.

The observable effect of generation is the returned word or batch. Check its spelling, pronunciation, and any trace fields named in the feature recipe. For installation, check the resolved entry inside the temporary consumer. Both paths use the real package. Use the [quality baselines](../../../docs/quality-baselines.md) for distribution claims and the [attempt model](../../../.agents/skills/verify-root-attempts/SKILL.md) for bounded retry accounting.

## Cleanup

The helper removes the consumer and tarball on success, on an assertion failure, or after an interrupt. Run directly, `npm run smoke:package-engines` leaves its consumer behind after an interrupt. Read `exit-code` for the result, including 130 for SIGINT and 143 for SIGTERM sent to the helper. The transcript names the removed directory. Use `test ! -e` on that exact path to confirm removal, then reopen `run.log`. The checkout keeps its npm dependencies and build outputs for the next run. SIGKILL can prevent cleanup. In that case, identify the scratch directory from the run's `consumer:` line before removing it.

## Helpers

Run [verify](verify) from the checkout. It captures stdout, stderr, and the exit status. It names the features to the package smoke test, which copies [drive.mjs](drive.mjs) into the installed consumer and runs them there. Use `.cursor/skills/verify-word-generator/verify doctor` to run just the identity check before the standard package smoke checks, which cover engine selection.
