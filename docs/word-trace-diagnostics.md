# WordTrace Diagnostics Guide

Use `trace: true` as the default for n-gram outlier diagnosis.

## Why

Surface strings only tell you what appeared. `WordTrace` tells you why.
Without trace evidence, root-cause claims are guesswork.

## Minimal Usage

```ts
import { generateWord } from "@unglish/word-generator";

const word = generateWord({ trace: true, seed: 42 });
console.log(word.trace);
```

## Field Mapping

Use these fields to answer specific diagnostic questions:

- `stages`
  - Question: Where did the structure change in the pipeline?
  - Typical signal: a cluster appears after generation but before write.
  - `alternateUnstressedRootNuclei` shows lexicon root-edge vowel choices made
    before spelling. Later changes in `generatePronunciation` are surface
    reduction and do not rewrite the base spelling.
- `syllableCount`
  - Root syllable target, excluding affixes. Compare `word.syllables.length` for
    the completed word; affixes can increase it beyond the 1–7 root range.
- `targetPhonemeCount`
  - Question: What root phoneme budget did top-down planning choose?
  - Typical signal: very small targets explain missing short-word shapes before grapheme selection even starts.
- `syllablePlans`
  - Question: How did the planner distribute the root consonant budget across syllables?
  - Typical signal: an onsetless VC target is visible here before any later repairs.
- `selection`
  - `criteria.maxAttempts` is the search limit. `attemptsExecuted` counts
    all proposals. `selectedAttempt` gives the zero-based index of the winner.
    A fallback can return an earlier attempt after all proposals miss.
  - `rejectionReasons.phonemeTarget` counts misses. Letters appear in
    `selected` and `proposedLengths` for diagnostics. See
    [rejection and fallback accounting](./rejection-accounting.md).
- `graphemeSelections`
  - Question: Is the written trigram caused by grapheme weighting/conditioning?
  - Typical signal: low-probability grapheme repeatedly selected for the same phoneme context.
  - The fitted writer records `selected` and `emitted` for each phone.
    A letter group spanning two phones belongs to the first choice and
    leaves the second empty. Check `weights` and `roll` for the chosen path.
- `structural`
  - To [trace a root coda](./coda-extensions.md), compare `engineDraws` with
    `generateSyllables` in `stages`. Look for `boundaryDrop`, `risingCodaBoundaryDrop`,
    `sspBoundaryDrop` or `junctionBoundaryDrop` at the affected syllable.
  - Schema: typed per-event payloads. Example:
    `vowelHiatusFallback.inserted`, `boundaryDrop.equalSonority`,
    `aspirationDecision.ruleId/probability/roll`,
    `aspirationDecision.evaluated/applied/targetPhoneme`.
  - Two vowels in a row that `syllablePlans` asks for (no coda, then no onset)
    stay open and record no hiatus event.
  - Any other root hiatus is bridged only with an onset the configured root repairs
    keep. `vowelHiatusKept` marks a boundary where they would drop every
    bridge (default `/h/` after an open `/ʌ/` or `/ʊ/`), so the hiatus stays.
- `repairs`
  - Question: Did a repair rule create/preserve/remove the pattern?
  - Typical signal: frequent rule + before/after strings touching the target pattern.
- `morphology`
  - Question: Is the pattern base-form or affix-driven?
  - Typical signal: non-bare template with prefix/suffix creating the sequence.
  - `syllableReduction` is a legacy name for the planned baseline affix count;
    it is no longer subtracted from the root. Actual selected allomorph counts
    are in `realization`. Root selection scores the phoneme count before
    affix attachment. `alternations` records actual spelling or sound
    changes during attachment. A rewrite that changes neither is omitted.
- `random`
  - Question: Which random streams produced this word?
  - `scheme` is the stream derivation version and `key` the word's 64-bit
    stream key as 16 hex digits, `hi` then `lo`. To regenerate the word, pass
    a `rand` that returns `hi / 2**32` and then `lo / 2**32` (the key's first
    and last eight hex digits), with the same config, options and package
    version. The derivation itself is internal; see
    [Per-stage random streams](./stage-random-streams.md). Absent in traces
    from before #556.
- `summary`
  - Question: Quick sanity check for trace volume and repair density.

## Root-Cause Buckets

When writing diagnostics, categorize each traced instance into one bucket:

1. Cluster generation / phonotactics
2. Grapheme realization / spelling
3. Structural events
4. Repair side effects
5. Morphology
6. Mixed / unknown

Use percentages by bucket to choose the fix level.

## Boundary Structural Events (0.6.0)

Boundary diagnostics now emit dedicated structured events:

- `boundaryDrop`
  - Equal-sonority policy drop.
  - Includes: `dropped`, `beforeOnset`, `equalSonority`, `probability`.
- `risingCodaBoundaryDrop`
  - Rising-coda policy drop.
  - Includes: `dropped`, `preDropCoda`, `remainingCoda`, `onset`,
    `probability`.
- `sspBoundaryDrop`
  - Hard SSP safety drop loop.
  - Includes: `dropped`, `preDropCoda`, `remainingCoda`, `onset`,
    `violation` (`rule1 | rule2 | rule3 | multi`).
- `junctionBoundaryDrop`
  - A junction constraint or [medial coda rule](./phoneme-edge-contexts.md#medial-coda-drops)
    removed a consonant. Check `dropped`, `preDropCoda`, `remainingCoda` and
    `onset`. A medial coda rule also records its `probability`.

## Recommended Workflow

1. Run canonical analysis (`node scripts/analyze-cmu-trigrams.mjs`).
2. Pick one extreme pattern (highest ratio or largest negative ratio).
3. Generate a focused sample and trace a subset.
4. Assign every traced example to a root-cause bucket.
5. Choose one lever class for the fix PR.
6. Re-run analysis and compare before/after.

## Evidence Standard

For n-gram tuning PRs:

- include the target pattern counts/frequencies before and after,
- include a short trace-based root-cause summary,
- include at least one concrete trace excerpt in the diagnostic notes.

## Trace Signatures Seen In Lexicon Outliers

Earlier lexicon-mode tuning found these examples. Recheck their frequency
on the current generator before drawing conclusions.

- `ea`/`eat` over-representation
  - Signature: `graphemeSelections` dominated by `/ɛ/>ea` and `/i:/>ea`.
- `ern`/`rn` over-representation
  - Signature: `graphemeSelections` dominated by `/ɚ/>er` + `/n/>n`.
- `dis` over-representation
  - Signature: `morphology.prefix === "dis"` in a large share of hits.
- `ion`/`tio` under-representation
  - Signature: low `morphology.suffix === "tion"` incidence rather than a repair failure.
- `ns` under-representation
  - Signature: scarcity aligns with coda cluster weighting, not grapheme repair.

## Focused common-word probes

Run `npm run analyze:common-words` to measure coverage and inspect missing
words. For a specific root, compare the [fitted writer's initial choices](./fitted-writer.md#initial-spellings)
with `trace.graphemeSelections`.

## Exact base-word edit provenance

`trace.baseSpelling` records the root before morphology. The version-1
snapshot links phones to spelling units and cells. Compare its `surface`
with `trace.morphology.realization.assembledParts` and `emittedParts`
for a word with affixes. See the [writer interface](./writer-seam.md#what-a-writer-must-supply)
for the surface check.

Older traces may contain `orthography`, `spellingBudgets` and certified
unit replacements. These fields have been retired. The
[spelling coverage policy](./spelling-coverage-policy.md) explains the
current treatment of consonant-letter limits.
