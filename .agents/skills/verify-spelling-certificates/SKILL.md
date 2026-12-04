---
name: verify-spelling-certificates
description: Check whether spelling-evidence replay accepts only complete writer certificates. Use when changing licensed respelling, ledger replay, or the spelling trace format.
---

# Verify spelling certificates

Run `npm run test:spelling-certificates:model` from the repo root with Node 24 and the locked dependencies (`npm ci`). The command calls the production verifier. It exits with status 1 for a wrong verdict, a fixture that no longer exercises its case, or a missing live example. Run this command separately from `npm run check`.

## What must hold

A certificate licenses every listed replacement exactly once. Each output letter must cite the correct certificate, and the resulting spelling must match at the moment the group completes. A later word rule may consume a licensed letter. Two different inventory entries may spell a phone identically, so matching the promised spelling alone cannot prove completion.

The v2 writer emits the replacements as an uninterrupted group of whole-unit edits, from right to left. The checker enforces that convention for v2 records. A change to the edit format or ordering calls for a compatibility decision about existing traces. Root selection, search, weights, randomness, and which word a seed generates can evolve independently.

## What the check covers

Eight writer fixtures exercise one to three replacements per certificate, two successive certificates with group sizes `[2, 1]` and `[2, 2]`, a same-spelling inventory change, and an insertion before a later selection. For each fixture the checker reconstructs the original trace exactly, then tries every subset of licensed edits in original order. It places an ordinary append/remove pair at each gap, duplicates each licensed edit once, swaps adjacent licensed edits, and appends a lasting letter after completion. An independent oracle compares the history with the units each certificate requires.

Two English records use the phones and grapheme choices recorded at the writer boundary. The planner and writer recreate the certificates from these inputs. On the two-replacement record, 12 additional histories alter the phase, rule, or one output letter’s license on either replacement. Two positive cases replay a completed certificate immediately before and after a word rule consumes its licensed `i`. In total, 240 histories have 39 expected accepts and 201 expected rejections.

The command also generates a genuine certificate through each public English generator (`legacy-weighted`, `joint-rime-onset`, and the opt-in `sound-first` engine). It uses a tight spelling budget and searches seeds 0–255 per engine. Replay must return the number of certificates the writer actually emitted. A missing example means the search bound or the reachability of licensed respelling needs investigation. These live cases are additional to the 240 histories. The check does not establish overall spelling quality, planner optimality, arbitrary-history correctness, or v1 compatibility.

## Investigate a failure

| Reported case | What to inspect |
| --- | --- |
| `tch → ch` produces `atheatorch` | The same certificate also requires `or → er` to produce `atheaterch`. A verifier that accepts the first edit alone counted the certificate too early. |
| The second of two certificates ends at `ffarhr` | The first group is complete. The second still owes one `rh → r` to produce `ffarr`. |
| A repeated `a → a` leaves `af` | The duplicate consumes the live output of the first inventory change and writes a fresh cell. The certificate licenses the change once. |
| A word rule changes `canschi` to `canschy` | The certificate already completed at `canschi`. Both records must verify, even though the licensed `i` is gone from the final word. |
| The original record fails reconstruction | Compare the actual offsets, IDs and origins. An insertion consumes zero cells, and the writer may allocate an edit’s output IDs before selecting a later letter. |

Run `npm test -- src/core/spelling-coverage.test.ts src/core/base-spelling.test.ts` for adjacent planner, closure, and legacy behavior.

## Reproduce the historical finding

With the verifier from `c4695e5c`, this checker reports 75 mismatches. To reproduce after a repair, use a disposable checkout containing this skill and replace only the verifier there with `git show c4695e5c:src/core/spelling-evidence.ts > src/core/spelling-evidence.ts`. Run the check, then restore the verifier from that checkout’s HEAD and rerun it. Use the same checker and package lock for both runs.

## Keep the check aligned

| Source | Obligation |
| --- | --- |
| `src/core/base-spelling.ts`, `BaseSpelling.commitLicensedPlan` | Emits one whole-unit edit per replacement, right to left, then records the certificate. |
| `src/core/spelling-coverage.ts`, `createSpellingCoveragePlanner` | Derives the replacements and writer context from actual inventory choices. |
| `src/core/spelling-evidence.ts`, `createBaseSpellingEvidenceVerifier` | Replays edits, checks provenance and returns the verified certificate count. |
| `evaluation/quality/verification/check-spelling-certificates.ts` | Rebuilds histories and compares verifier verdicts with the group and per-cell requirements. |
| `evaluation/quality/verification/spelling-certificate-records.ts` | Recreates the historical writer inputs independently of the default engine. Review these fixtures if the English spelling inventory changes. |
| `evaluation/quality/verification/live-spelling-certificates.ts` | Exercises each supported English root engine through the public generator. Review the engine list when one ships. |

Last compared the writer and production verifier with commit `c4695e5c`. Recheck their correspondence and the bounds when a covered function changes. Before advancing the sync commit, run the check against a scratch verifier that accepts an incomplete group and one that rejects a valid later word rule, then restore the correct implementation and require zero mismatches. Use `/maintain-formal-verification-skill` to refresh the coverage record after an unchecked change.
