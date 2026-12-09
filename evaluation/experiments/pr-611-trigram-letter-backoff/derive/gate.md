# Gate on boat.dev at 44d598fb

Handle `boat:bx_qhj3wake`, verdict **pass**, sha `44d598fb03a10a0521ee03d2e4aa8b3651eb2141`, sandbox deleted.

## `npm ci`
exit 0

```
added 193 packages, and audited 194 packages in 37s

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

## `npm run check`
exit 0

```
t > rejects redigested summary corruption  870ms
   ✓ complete externally expected score artifact > rejects redigested population corruption  797ms
   ✓ complete externally expected score artifact > rejects redigested model corruption  717ms
   ✓ complete externally expected score artifact > rejects redigested projection corruption  686ms
   ✓ complete externally expected score artifact > rejects redigested forged closure corruption  754ms
   ✓ complete externally expected score artifact > rejects redigested extra field corruption  786ms
   ✓ explicit score-reference CLI and unchanged input protection > executes aliases and reports help/failure statuses through both TS runners from unrelated cwd  661ms
 ✓ evaluation/review/stage-reference.test.ts (1 test) 2ms
 ✓ evaluation/review/cli.test.ts (6 tests) 1599ms
   ✓ wordlikeness CLI JSON input > preserves safe validation errors for valid JSON  338ms

 Test Files  22 passed (22)
      Tests  392 passed (392)
   Start at  17:12:42
   Duration  13.16s (transform 1.24s, setup 0ms, collect 3.28s, tests 30.44s, environment 2ms, prepare 986ms)
```

## `npx tsc --outDir /tmp/dh && cd /tmp/dh/core/writers/data && for f in *…`
exit 0

```
head fitted-pair-bigram-v1.json 54254 15954
head fitted-pair-trigram-v1.json 248200 60696
head fitted-writer-v1.json 8904 2902
```

## `mkdir -p /tmp/m && curl -sfL https://codeload.github.com/unglish/word-…`
exit 0

```
main fitted-pair-bigram-v1.json 54254 15954
main fitted-pair-trigram-v1.json 248200 60696
main fitted-writer-v1.json 8904 2902
dist-trigram-identical
```
