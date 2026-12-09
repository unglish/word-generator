# Pre-merge gate

boat.dev sandbox, verify mode, commit 3603adf0f5fda48d69d24601a05bae1d37518596. Verdict: **pass**. Sandbox: deleted.

## `npm ci` — exit 0, 44 s

```
added 193 packages, and audited 194 packages in 44s

60 packages are looking for funding
  run `npm fund` for details

23 vulnerabilities (1 low, 11 moderate, 7 high, 4 critical)

To address all issues, run:
  npm audit fix

Run `npm audit` for details.
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.27.3 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
```

## `npm run check` — exit 0, 330 s

```
put  313ms
   ✓ explicit score-reference CLI and unchanged input protection > executes aliases and reports help/failure statuses through both TS runners from unrelated cwd  1182ms
 ✓ evaluation/review/syllabified-reference-builder.test.ts (5 tests) 29ms
 ✓ evaluation/review/stage-reference.test.ts (1 test) 8ms
 ✓ evaluation/review/uci-root-counts.test.ts (4 tests) 38ms
 ✓ evaluation/review/cli.test.ts (6 tests) 2577ms
   ✓ review CLI JSON input > rejects malformed exports without printing private comment text or creating output  470ms
   ✓ review CLI JSON input > preserves useful file-read errors  452ms
   ✓ review CLI JSON input > preserves safe validation errors for valid JSON  389ms
   ✓ wordlikeness CLI JSON input > rejects malformed exports without printing private comment text or creating output  384ms
   ✓ wordlikeness CLI JSON input > preserves useful file-read errors  364ms
   ✓ wordlikeness CLI JSON input > preserves safe validation errors for valid JSON  478ms

 Test Files  22 passed (22)
      Tests  393 passed (393)
   Start at  16:23:37
   Duration  21.33s (transform 2.17s, setup 0ms, collect 5.78s, tests 48.75s, environment 4ms, prepare 1.52s)
```
