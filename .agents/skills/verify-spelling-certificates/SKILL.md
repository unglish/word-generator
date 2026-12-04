---
name: verify-spelling-certificates
description: Check whether spelling-evidence replay accepts only complete writer certificates. Use when changing licensed respelling, ledger replay, or the spelling trace format.
---

# Verify spelling certificates

Run `npm run test:spelling-certificates:model` from the repo root with Node 24 and the locked dependencies (`npm ci`). The script uses the repo’s TypeScript runner and calls the production verifier directly. A mismatch means the verifier accepted a trace with missing or incorrect evidence, or rejected a valid writer history.

## What must hold

A verified certificate accounts for every listed replacement exactly once, in one uninterrupted group, in the writer’s right-to-left order. Every output cell in that group must carry its license. The spelling must match the certificate when the group ends. An ordinary edit can legitimately change the word afterward. A replacement can also change the selected inventory entry while keeping the same letters.

## What the check covers

The checker obtains certificates from the real planner and writer. Its independent oracle groups the supplied edit history by certificate and compares each group with the list of required unit IDs. It rebuilds final cells, spelling, and references for each history so a stale final spelling cannot explain a rejection. The original history must reconstruct the writer’s trace exactly.

The six fixtures cover public English seed 156, single certificates of one, two, and three replacements, a same-spelling inventory change, and two certificates separated by a word rule. For each fixture the checker tries every subset of its licensed edits in original order, inserts one ordinary append/remove pair at each gap, and also tries each single duplication, each adjacent licensed swap, and a lasting ordinary edit after completion. Five more histories keep the final spelling intact. They change the writer phase or rule, remove the license from either output cell, or point the second cell at a nonexistent certificate while the first still points to the real one. Together the fixtures exercise 135 histories, with 26 expected accepts and 109 expected rejections. Broader spelling quality, planner search optimality, arbitrary corruptions and legacy v1 replay are outside the bound.

## Investigate a failure

- An expected rejection that succeeds is a false certificate. Read the reported fixture, edits and spelling. For seed 156 the real certificate applies `tch → ch` and then `or → er`. Ending after the first edit leaves `atheatorch`. The complete certificate produces `atheaterch`.
- For the same-spelling fixture, `ph → f` produces `af` before the required `a → a` inventory change. Compare the recorded unit IDs even when the spelling already matches.
- For an expected acceptance that fails, replay the unmodified writer trace first. A fixture-shape or reconstruction error means the checker’s assumptions need review. Compare the actual writer’s edit order and cells before changing the oracle.
- Run `npm test -- src/core/spelling-coverage.test.ts src/core/base-spelling.test.ts` for adjacent planner, closure and legacy behavior.

## Reproduce the historical finding

At `c4695e5c` the verifier counts a certificate on its first licensed cell. The check reports 55 false accepts on that revision. To reproduce after a repair, use a disposable checkout containing this skill and replace only the verifier there with `git show c4695e5c:src/core/spelling-evidence.ts > src/core/spelling-evidence.ts`. Run the check, then restore the verifier from that checkout’s HEAD and rerun it. Keep both runs on the same checker and package lock.

## Keep the check aligned

| Source | Obligation |
| --- | --- |
| `src/core/base-spelling.ts`, `BaseSpelling.commitLicensedPlan` | Emits one whole-unit edit per replacement, right to left, then records the certificate. |
| `src/core/spelling-coverage.ts`, `createSpellingCoveragePlanner` | Derives the replacements and writer context from the actual inventory choices. |
| `src/core/spelling-evidence.ts`, `createBaseSpellingEvidenceVerifier` | Replays edits, checks provenance and returns the verified certificate count. |
| `evaluation/quality/verification/check-spelling-certificates.ts` | Generates histories and compares them with the independent oracle. |

Last compared the writer and verifier with commit `c4695e5c`. Recheck their correspondence and the bounds when a covered function changes. Run the check on a scratch change that permits an incomplete group, restore the real code, and rerun before advancing the sync commit. Use `/maintain-formal-verification-skill` to refresh the coverage record after an unchecked change.
