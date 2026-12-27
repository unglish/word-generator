# Tuning Process — Word Generator

How we identify, diagnose, and fix phonotactic and orthographic outliers.

## Overview

```
Baseline → Analyze (phonemes first) → Diagnose → Fix → Verify → Guardrails → Ship
```

## #250 Closure Checklist

- Boundary policy keys use `generationWeights.boundaryPolicy` only:
  - `equalSonorityDrop`
  - `risingCodaDrop`
- Junction validation is centralized in `src/core/junction.ts` via
  `validateJunction`.
- SSP Rule-1 detection scans the full coda (`hasRisingCodaTowardBoundary`).
- Structural tracing includes `risingCodaBoundaryDrop` plus enriched
  `sspBoundaryDrop` payloads (`violation`, `preDropCoda`).
- `scripts/trace-audit.mjs` reports SSP drops by violation and per-boundary
  rates.

## Phoneme-First Policy (active)

- Primary optimization target: **phoneme distribution alignment**
- Primary merge gates: **phoneme guardrails** (`src/config/phoneme-thresholds.json`)
- Trigram analysis remains important, but is **observational/non-blocking** during this phase unless catastrophic regressions appear.
- The n-gram gates in `src/core/phoneme-quality.test.ts` follow `STRICT_NGRAM_QUALITY` by default (strict unless explicitly set to `0`). `NGRAM_GATES_BLOCKING` can still override for backwards compatibility. The trigram under-representation gate is the exception: it runs only with `NGRAM_TRIGRAM_UNDERREP_BLOCKING=1`, because the rarest common trigram (e.g. `ugh`, ~6 per 200k words) varies across seeds by more than the ratchet margin.
- Allowed levers for this cycle:
  - phoneme inventory weights (`src/elements/phonemes.ts` for vowels, `src/elements/english-inventory.ts` for consonants)
  - generation probabilities (`src/config/weights.ts`, `src/config/english.ts`)
- Frozen levers for this cycle:
  - grapheme/spelling tuning

The `cc` under-representation ratio is report-only. All traced hits on main
and in the initial #491 candidate came from a root-final `c` doubled before
`-able`. The former floor required about six hits per 200,000 words, against
a ten-seed mean of 9.6. Even an ideal Poisson model would put the chance of
five or fewer at about 8%. The shared bigram floor still applies to every
other eligible bigram.

Surface `ia` and `ian` are reported separately in the morphology test. On
main (seed 2028, 30,000 words), 480 of 486 `ia` hits and all 191 `ian` hits
come from affixes or their joins. The measured `-ian` and `-ial` counts
replace those artificial source rates. The root-only `ia` test checks
reachability through the trace, independently of those affix rates.
The `-sion` realization test forces the suffix because five corpus
attestations imply about 0.6 hits per 5,000 words. A zero-hit sample is
ordinary at that rate. Coverage of the rarer forms stays with #462.

## Canonical Run Defaults

Use this default profile unless a specific experiment needs otherwise:

- **Total sample size:** 2,000,000 words
- **Seed policy:** `42, 123, 456, 789, 1337` (400k words per seed)
- **Morphology:** `false`
- **Primary analyzer:** `node scripts/analyze-cmu-trigrams.mjs`
- **Canonical outputs:** `memory/trigram-2m-analysis.json` and `memory/trigram-2m-analysis.md`

For the phoneme-first track, add:

- **Primary analyzer:** `node scripts/analyze-cmu-phonemes.mjs`
- **Canonical outputs:** `memory/phoneme-2m-analysis.json` and `memory/phoneme-2m-analysis.md`
- **Normalization source of truth:** `data/cmu/phoneme-normalization.json`

## Non-CMU Phoneme Handling (required)

The generator can emit phoneme symbols that are not present in the CMU-mapped baseline.
Handle them explicitly; do not silently drop them.

- Compute and report `generatedOnlyPhonemes` (symbol + generated frequency)
- Shared-key Pearson uses only `shared` keys by definition
- Always report:
  - `nonCmuMassPct` (total generated mass on generated-only phonemes)
  - `coverageAdjustedR = sharedPearsonR * (1 - nonCmuMassPct / 100)`
- Escalation rule:
  - if `nonCmuMassPct > 1.5%`, prioritize generated-only contributors before other gaps
- Bucketed reporting is mandatory:
  - `shared`, `generatedOnly`, `cmuOnly`

## Phase 1: Baseline

**Goal:** Establish a reference corpus that matches what we're generating.

- Use **lexicon-based** n-gram frequencies (CMU Pronouncing Dictionary), not prose corpora
- Prose corpora (Norvig, Google Books) skew toward function words and don't reflect word-internal structure
- Durable CMU baselines stored in `data/cmu/`
- Generated reports stored in `memory/`
- Regenerate baselines if the reference dictionary changes
- Keep demo baseline parity with:
  - `node scripts/sync-demo-cmu-baselines.mjs --check` (verify)
  - `node scripts/sync-demo-cmu-baselines.mjs` (update)

**Lesson learned:** We initially used prose-based baselines and got misleading results (e.g., "of" appearing under-represented because it's a function word, not a word-internal pattern). Switching to CMU lexicon baselines made outlier analysis meaningful.

### Improvement opportunity
- **Frequency-weighted lexicon baseline**: Weight CMU entries by word frequency (Zipf scale) so common words ("the", "about") count more than obscure ones ("syzygy"). Raw CMU treats all 117k words equally.
- **Separate baselines by word length**: Short words have different n-gram distributions than long ones. Consider stratified analysis.

## Phase 2: Analyze

**Goal:** Generate a large sample and compare to baseline to find outliers.

1. Generate **2M words** (5 seeds × 400k each; canonical run)
2. Extract **phoneme** frequencies
3. Compare to CMU lexicon phoneme baseline using ratio (generated freq / baseline freq)
4. Rank by ratio and absolute gap
5. Track generated-only mass and coverage-adjusted Pearson

**Tools:** `scripts/analyze-cmu-phonemes.mjs` (canonical 2M phoneme analysis)

**Output:** Saved to `memory/phoneme-2m-analysis.{json,md}`

### Standard report fields

Each canonical phoneme report should include:

- `generatedAt` timestamp
- Config: seeds, words-per-seed, total words, mode, morphology
- Aggregate metrics: shared-key count, Pearson r
- Top over-represented phonemes (ratio, gap, generated freq, baseline freq)
- Top under-represented phonemes (ratio, gap, generated freq, baseline freq)
- Top absolute-gap phonemes
- Generated-only phonemes + non-CMU mass
- Coverage-adjusted Pearson
- Per-seed worst over/under entries

### Improvement opportunities
- **Compare against main per change**: Run the lexicon comparison for a change and record top outliers and deltas in the PR description. (A per-PR CI comment was considered and rejected: PR CI is kept to fast deterministic checks; see "Continuous Integration" in CONTRIBUTING.md.)
- **Track trend over time**: Maintain a `memory/outlier-history.json` showing how top outliers change across PRs
- **Combined score**: Instead of just ratio, weight by absolute frequency × ratio to prioritize high-impact outliers
- **Under-representation analysis**: We've mostly focused on over-representation. Under-represented patterns (missing k-clusters, "ngs", "rry") deserve equal attention

## Phase 3: Diagnose

**Goal:** Trace the root cause of an outlier through the generation pipeline.

1. Generate **50k words** (enough for statistical patterns, fast enough for tracing)
2. Extract all words containing the target pattern
3. **Sample 10%** of instances for detailed tracing (or all if <500)
4. For each traced word, identify:
   - Phoneme sequence that produced the pattern
   - Syllable position (onset, nucleus, coda, cross-syllable)
   - Whether it's base-form, morphological, or cross-syllable
   - Which config/rule allowed it
5. **Categorize** instances by root cause (percentages)
6. Identify the specific config entry, weight, or missing constraint

### WordTrace requirement (mandatory)

For n-gram root-cause claims, use `trace: true` evidence by default.
Do not conclude a cause from surface strings alone.

### WordTrace field-to-question mapping

- `stages`: Where in the pipeline did the syllable structure shift?
- `graphemeSelections`: Did grapheme weighting/conditioning create the written trigram?
- Check `structural` for [boundary drops](./docs/coda-extensions.md) and `onsetNeighborRedraw` when adjacent syllables change.
- `repairs`: Did a repair rule create or preserve the pattern?
- `morphology`: Is the pattern affix-driven vs base-form generation?

**Key questions during diagnosis:**
- Is this phonotactically valid in English? (Check CMU dictionary for real examples)
- Is this a base-form issue or morphological? (e.g., "asked" = ask + -ed is valid)
- Is this a phoneme issue or a spelling issue? (e.g., "dse" was a spelling bug)
- Can real English words contain this pattern? (Always check before eliminating)

**Output:** Saved to `memory/{pattern}-diagnostic.md`

### Improvement opportunities
- **CMU validation step**: Automatically check if the pattern exists in CMU dictionary and list real English examples before recommending elimination
- **Pipeline stage tagging**: Tag each instance with which pipeline stage created it (phoneme selection → cluster validation → repair → grapheme → spelling) to pinpoint where intervention should happen
- **Prevention over repair**: Always prefer preventing invalid patterns during generation over repairing them after. The `bannedNucleusCodaCombinations` pattern is the right model.

## Phase 4: Fix

**Goal:** Implement the minimal, targeted fix at the right level.

**Fix hierarchy (prefer higher):**
1. **Config correction** — Remove invalid entries (e.g., `["m","f"]` from attestedCodas)
2. **Phonotactic constraint** — Prevent at generation time (e.g., `bannedNucleusCodaCombinations`)
3. **Grapheme constraint** — Constrain spelling rules (e.g., `rightContext`/`notRightContext`)
4. **Weight adjustment** — Tune frequencies (e.g., `phonemeLengthWeights`)
5. **Repair rule** — Fix after generation (last resort)
6. **Spelling rule** — Post-hoc orthographic fix (absolute last resort)

**Principles:**
- Fix at the **source**, not downstream
- Prefer **declarative config** over imperative code
- Make fixes **reusable** (new constraint types benefit future fixes)
- Check if the fix affects **other patterns** before committing
- One fix per PR when possible (easier to track impact)

### Improvement opportunities
- **Fix impact preview**: Before committing, generate a quick 100k sample to preview the fix's effect on the target AND other patterns
- **Dry-run mode**: Add a `--dry-run` flag to constraint changes that reports what would be filtered without changing output
- **Config validation**: Add CI checks that validate attestedCodas entries against known English phonotactics

## Phase 5: Verify

**Goal:** Confirm the fix works and quantify improvement.

1. Generate **100k-500k words** with the fix applied
2. Count target pattern instances (before → after)
3. Calculate reduction percentage
4. If instances remain, **trace them** to confirm they're legitimate (cross-syllable, morphological)
5. Document: before count, after count, reduction %, remaining instance analysis

**Thresholds:**
- **>95% reduction** for invalid patterns (should be near-zero)
- **Within 2× of CMU baseline** for valid-but-overweighted patterns

**Output:** Saved to `memory/{pattern}-fix-verification.md`

## Phoneme-Length Acceptance (#223)

Top-down phoneme targeting is now the supported English generation model.
When tuning phoneme-length behavior, verify against the configured target tables
instead of depending on a raw local CMU dictionary file.

Normal verification:

- `npm run analyze:phoneme-length`
- `npm test`
- `npm run audit:trace`
- `npm run analyze:trigrams`

Acceptance thresholds for `scripts/phoneme-length-dist.ts`:

- all phoneme-length buckets within `1.0pp` of the configured lexicon target
- 6-phoneme bucket within `1.5pp`
- `morphology=false`

### Improvement opportunities
- **Automated verification script**: `scripts/verify-fix.ts <pattern> <before-count> <sample-size>`
- **A/B comparison**: Generate same-seed samples with and without fix for direct comparison

## Phase 6: Guardrails (Primary)

**Goal:** enforce phoneme distribution quality as the merge gate.

1. Run phoneme quality tests (`src/core/phoneme-quality.test.ts`)
2. Validate thresholds in `src/config/phoneme-thresholds.json`:
   - maximum total variation from CMU (shared Pearson r is report-only)
   - maximum non-CMU generated mass
   - maximum over-representation ratio among common phonemes
   - minimum under-representation ratio among common phonemes
   - maximum absolute-gap among common phonemes
3. Run build + existing core tests
4. Run trigram report for monitoring (non-blocking during phoneme-first cycle)

**Output:** Saved to `memory/phoneme-2m-analysis.{json,md}` + scout diffs

### Improvement opportunities
- **Quality benchmark expansion**: The frozen quality harness (`docs/quality-baselines.md`) could include n-gram gates (e.g., "no trigram >500× over-represented")
- **Snapshot testing**: Store n-gram frequency snapshots and diff against them in CI
- **Regression budget**: Allow small regressions (<10%) in non-target patterns if the target improvement is >50%

## Phase 7: Ship

**Goal:** Merge, deploy, and document.

1. Push branch, create PR with clear description (what, why, results)
2. Wait for CI tests to pass
3. Merge with `--squash --delete-branch`
4. Rebuild demo: `cd demo && npm run build`
5. Deploy: `sudo cp -r dist-demo/* /var/www/html/`
6. Update `MEMORY.md` with significant findings

### Improvement opportunities
- **Auto-deploy on merge**: GitHub Action that rebuilds and deploys demo on merge to main
- **Release notes**: Auto-generate from PR descriptions
- **Changelog entries**: Track which n-gram outliers were fixed in each version

---

## Session Workflow

A typical tuning session:

```
1. Run canonical lexicon analysis (2M sample) → "What's broken?"
2. Pick biggest outlier                       → "What hurts most?"
3. Check CMU dictionary for real examples     → "Is this even valid English?"
4. Run word trace (`trace: true`, 50k sample, 10% traced) → "Why is this happening?"
5. Identify fix level and implement           → "How do we fix it?"
6. Verify (100k-500k sample)                 → "Did it work?"
7. Check regressions (full test suite + comparison) → "Did we break anything?"
8. Ship (PR → CI → merge → deploy)           → "Let's go"
9. Repeat from step 1                         → "What's next?"
```

## Tools

| Script | Purpose |
|--------|---------|
| `scripts/analyze-cmu-phonemes.mjs` | Canonical 2M phoneme analysis and report generation |
| `scripts/phoneme-length-dist.ts` | Manual acceptance check for top-down phoneme-length targeting |
| `scripts/build-cmu-phoneme-baseline.mjs` | Create a new versioned phone reference from explicit pinned source/policy/units; see [builder contract](docs/cmu-phoneme-builder.md) |
| `scripts/analyze-cmu-trigrams.mjs` | Trigram monitoring report (non-blocking for phoneme-first cycle) |
| `scripts/sync-demo-cmu-baselines.mjs` | Sync/check `demo/cmuBaselines.js` against `memory` baselines |
| `src/core/phoneme-quality.test.ts` | Phoneme guardrail test gates |

## CMU Tooling Audit (2026-03-07)

The raw CMU dictionary remains local-only and ignored. Normal verification
should rely on committed baselines and config, not on `data/cmudict-0.7b.txt`.

| Script | Classification | Notes |
|--------|----------------|-------|
| `scripts/phoneme-length-dist.ts` | keep and repair | Normal verification; now compares generated output to committed top-down targets. |
| `scripts/build-cmu-phoneme-baseline.mjs` | explicit source-regeneration | Requires pinned raw source and a fresh output path; no fallback or overwrite. Existing analyzer/demo baselines are not migrated. |
| `scripts/build-cmu-baseline.ts` | explicit source-regeneration | Creates a fresh versioned length reference from pinned source/policy/entry units; see [builder contract](docs/cmu-length-builder.md). Existing analyzer inputs are not migrated. |
| `scripts/generate-bigram-table.ts` | explicit reference construction | Requires pinned CMU source, policy, units and a fresh output path; creates a versioned native/base phone-transition artifact. Does not download or replace the active scorer table. See `docs/cmu-transition-builder.md`. |
| `scripts/generate-baseline.ts` | explicit score-reference construction | Requires pinned source, policy, base projection, historical scorer profile and fresh output; preserves the active score baseline and gates. See `docs/cmu-score-reference.md`. Not required for normal verification. |
| `scripts/full-cmu-baseline.ts` | remove | Stale duplicate of the phonotactic baseline flow with no active references. |

## Phoneme Guardrail Ratchet

The test suite includes phoneme quality gates (`src/core/phoneme-quality.test.ts`)
that compare bare lexicon roots to the length-matched audited root counts and finished
lexicon words to [ordinary English words](data/cmu/ordinary/README.md).
Gates cover both representation shape and coverage:

- total-variation ceiling: the share of all phoneme mass misplaced relative to CMU
- non-CMU generated mass ceiling
- over-/under-representation ratio bounds for common phonemes
- absolute-gap ceiling for common phonemes
- root-final coda length total variation against the fitted root mix
- root phone and syllable count total variation against the fitted root lengths
- finished syllable-count total variation and absolute mean error

Thresholds are in `src/config/phoneme-thresholds.json` and follow a **ratchet** pattern.
Each limit is calibrated from how much the metric varies across seeds on the
current generator, not from a flat percentage of one seed:

```sh
npm run calibrate:phonemes -- --stage roots
npm run calibrate:phonemes -- --stage finished --output calibration.json
# Apply the same stage references to another generator checkout.
npm run calibrate:phonemes -- --stage finished --generator-root /path/to/baseline
npm run calibrate:phonemes -- --stage finished --root-engine joint-rime-onset
```

The ordinary phoneme and spelling gates exercise the fitted English engine (`joint-rime-onset`).

The script runs the selected gate’s exact measurement (sample size,
stage-specific morphology and reference, shared normalization and
`computePhonemeQualityMetrics`) on seed 42 plus 29
seeds whose Mulberry32 streams start evenly spaced around the RNG cycle, so no two
runs reuse draws. It reports min, max, mean and sample SD per metric and proposes:

- upper-bound limits: worst observed + 3·SD, rounded up
- lower-bound limits: worst observed − 3·SD, rounded down
- fixed inventory requirements (generated-only mass, missing CMU phonemes): 0

Inventory coverage is a policy requirement, independent of observed spread. If
any seed has non-CMU generated mass, missing CMU phonemes, or rejected phoneme
tokens, calibration reports the seed and violation and fails before emitting
proposals or writing an output file. An intentional inventory-policy change
requires an explicit policy adjustment; recalibration cannot authorize it.

We use k = 3 past the *worst* seed as a conservative engineering margin. Changes
to RNG consumption can shift the gate's sample, so limits need headroom for seed
variation. The margin accounts for observed variation but does not establish a
particular false-failure probability. Seeds spaced along the RNG cycle give the
runs distinct word keys, so no word key repeats between runs. They do not keep the
runs' draws apart: each word's stage streams are other windows on the same
Mulberry32 cycle, and words in different runs can share a stretch of draws,
offset ([Per-stage random streams](docs/stage-random-streams.md#stage-streams)).
Neither proves statistical independence, and extrema across phonemes need not
be normally distributed.

In the first calibration
([record](evaluation/diagnostics/phoneme-threshold-calibration/)), all 10 held-out
runs passed, including one outside the calibration range on three metrics. This
supports headroom beyond the observed extremes; it does not establish that three
SD is uniquely warranted or that false failures are rare. A stronger reliability
claim would require a defined acceptable failure rate and substantially more
independent validation. Metric-specific spread replaces the old flat ×1.10 margin.

The [2026-11 recalibration](https://github.com/unglish/word-generator/tree/9aec729ecb7a31f964a2287e3c6bc957132a1f9e/evaluation/diagnostics/phoneme-threshold-calibration-2026-11)
replaced the shared Pearson floor with the total-variation ceiling. Pearson r is
dominated by common phonemes, ignores scale, and sits so close to 1 that seed
noise rivals real changes. Inside the per-phoneme limits it can only fall to about
0.991, so it adds nothing as a backstop; and after #309 and #310 the 0.9983 floor
failed unchanged main on 5 of 30 seeds. Total variation catches what the
per-phoneme limits miss: small shifts spread over many phonemes, which those
limits allow to misplace up to about 4.7% of phoneme mass. Pearson r is still
printed for comparison with earlier records. The other limits were remeasured
and left unchanged.

### Phase 2 stage calibration (#491)

Thirty disjoint 200,000-word streams per stage use the same seeds on unchanged
main and the candidate, with both scored against the final pinned references.

| Metric | Roots main → PR | Finished main → PR |
|---|---:|---:|
| TV | 6.904 → 7.142 | 5.981 → 6.591 |
| ʃ ratio | 0.799 → 0.695 | 1.159 → 0.767 |
| t pp | -1.569 → 0.247 | -0.048 → 1.421 |
| ŋ ratio | 2.007 → 0.708 | 1.106 → 1.419 |
| ə ratio | 0.913 → 0.753 | 1.158 → 0.824 |
| z ratio | 2.675 → 2.220 | 1.495 → 1.674 |

The complete-coda plan reduces root-final /t/ from 8,572 in the initial PR to
6,776 in a 40,000-word trace. Main contributes 2,560 and the length-matched
audit predicts 6,946. The corresponding revised /ʃ/ count of 552 matches the
audited 550. The larger finished /ʃ/ decrease comes from measured `-tion/-sion`
frequencies. Suffix /ŋ/ rises with `-ing` while root-final /ŋ/ falls. Shorter
roots and less prefixation also reduce /ə/. The remaining /z/ excess includes
the `-s` allomorph. The broad finished reference is a different population from
the common-word strata used to estimate affix rates.

The revised corpus and coda limits reduce pseudo-plural roots and align word
and coda lengths with their intended populations. The width of the phoneme
limits still reflects the remaining mismatches. The largest over-representation
limits move with /z/. Its bare ratio improves against unchanged main on the
same length-matched root reference. Its finished ratio rises with the measured
plural frequency. Joint host and suffix calibration is tracked in #462.

| Stage | Metric | Min | Max | Mean | SD | Limit |
|---|---|---:|---:|---:|---:|---:|
| roots | Phoneme TV (pp) | 7.04981 | 7.25179 | 7.14200 | 0.04602 | 7.39 |
| roots | Worst over-representation (×) | 2.19075 | 2.24361 | 2.22007 | 0.01289 | 2.283 |
| roots | Worst under-representation (×) | 0.68084 | 0.70678 | 0.69363 | 0.00632 | 0.661 |
| roots | Worst phoneme gap (pp) | 2.15091 | 2.25765 | 2.20605 | 0.02271 | 2.326 |
| roots | Root-final coda length TV (pp) | 0.01079 | 0.36914 | 0.11155 | 0.06747 | 0.58 |
| fullCmu | Phoneme TV (pp) | 6.51825 | 6.65974 | 6.59148 | 0.03277 | 6.76 |
| fullCmu | Worst over-representation (×) | 1.66199 | 1.68743 | 1.67353 | 0.00618 | 1.706 |
| fullCmu | Worst under-representation (×) | 0.75341 | 0.77810 | 0.76685 | 0.00652 | 0.733 |
| fullCmu | Worst phoneme gap (pp) | 1.72013 | 1.78624 | 1.75011 | 0.01606 | 1.835 |
| fullCmu | Finished syllable TV (pp) | 0.14159 | 0.45041 | 0.28093 | 0.07898 | 0.69 |
| fullCmu | Finished mean syllable gap | 0.00023 | 0.00514 | 0.00181 | 0.00133 | 0.0092 |

### Root schwa gap after #523 (2026-11-23)

`roots.maxAbsoluteGapPct` 2.326 → 2.47. The worst root gap is /ə/ under-representation, which #523 (fewer same-vowel triples in roots, most of them schwa) widens on every stream. Thirty paired 200,000-word streams (`npm run calibrate:phonemes -- --stage roots --count 30`), main f6dab1f0 vs #523 rebased on 9c29ebbe:

| Roots metric | Main mean (max) | #523 mean (max) | #523 SD |
|---|---:|---:|---:|
| Worst phoneme gap, /ə/ (pp) | 2.247 (2.281) | 2.338 (2.393) | 0.0255 |
| Phoneme TV (pp) | 7.116 (7.193) | 7.017 (7.128) | 0.0468 |
| Worst under-representation, /ʃ/ (×) | 0.681 | 0.697 | 0.0053 |

The /ə/ shift is real (+0.09 pp, about 4 SD), not seed noise. It is accepted because #523 moves total variation, the /ʃ/ floor and the #498/#503 repetition rates toward CMU, and because the schwa deficit is pre-existing (2.20 before #522) and has its own fix in #532. The new limit is the k = 3 value from the #523 run (max 2.39256 + 3 × 0.02553). Other limits are unchanged; all #523 extrema are inside them. Tighten this limit again when #532 lands.

### Root schwa gap after the writer switch (#604 W6, 2026-12-10)

`roots.maxAbsoluteGapPct` 0.806 → 0.903. Roots are chosen partly by written length, so making the pair trigram English's writer changes which attempt wins and with it the root sounds. Thirty paired 200,000-word streams (`npm run calibrate:phonemes -- --stage roots --count 30`), main f2149f57 against the switch:

| Roots metric | Main mean (max) | Switch mean (max) | Switch SD |
|---|---:|---:|---:|
| Worst phoneme gap (pp) | 0.691 (0.734), /ɪ/ on 28 streams | 0.805 (0.839), /ə/ on every stream | 0.0212 |
| /ə/ share (CMU 8.93%) | 9.56% | 9.74% | |
| Phoneme TV (pp) | 3.833 (3.954) | 3.559 (3.682) | 0.0459 |
| Worst over-representation (×) | 1.264, /ʃ/ | 1.144, /z/ or /ʃ/ | 0.0093 |
| Worst under-representation, /j/ (×) | 0.461 | 0.439 (min 0.423) | 0.0078 |

The /ə/ excess grows by 0.18 pp, about 8 SD. It is accepted with the writer switch because total variation and the /ʃ/ excess move toward CMU on every stream. The new limit is the k = 3 value from the switch run (max 0.83860 + 3 × 0.02124). Other limits are unchanged; all extrema of the switch run are inside them.

### Stress-keyed engine tables and `/ŋ/` over-representation (#640 ST4, 2026-12-16)

Thirty 200,000-word streams per stage (`npm run calibrate:phonemes -- --stage roots --count 30` and `--stage fullCmu --count 30`) on `e2-engine-tables-v2.json` (distinct root weighting, primary-only `mono:P`, `CODA_ZERO_WEIGHT_MID_WORD = 18000`) tighten every gate except `/ŋ/` over-representation:

| Stage | Limit | Old | New | Min | Max | Mean | SD |
|---|---|---:|---:|---:|---:|---:|---:|
| roots | `maxTotalVariationPct` | 4.11 | 2.48 | 2.24477 | 2.37562 | 2.31418 | 0.03286 |
| roots | `maxOverRepresentation` (/ŋ/) | 1.299 | 1.47 | 1.38147 | 1.43150 | 1.40709 | 0.01264 |
| roots | `minRepresentation` (/j/) | 0.418 | 0.424 | 0.44544 | 0.47202 | 0.45774 | 0.00695 |
| roots | `maxAbsoluteGapPct` (/s/) | 0.903 | 0.671 | 0.52094 | 0.60647 | 0.56557 | 0.02137 |
| roots | `maxRootFinalCodaTV` | 0.38 | 0.38 | 0.01860 | 0.20739 | 0.11725 | 0.05439 |
| fullCmu | `maxTotalVariationPct` | 9.47 | 8.12 | 7.82672 | 8.00036 | 7.92784 | 0.03731 |
| fullCmu | `maxOverRepresentation` (/ŋ/) | 1.682 | 1.753 | 1.69446 | 1.72607 | 1.70994 | 0.00891 |
| fullCmu | `minRepresentation` (/j/) | 0.395 | 0.403 | 0.42356 | 0.44865 | 0.43567 | 0.00665 |
| fullCmu | `maxAbsoluteGapPct` (/s/) | 1.901 | 1.374 | 1.24958 | 1.31690 | 1.28531 | 0.01892 |
| fullCmu | `maxFinishedSyllableTV` | 0.83 | 0.58 | 0.08008 | 0.36413 | 0.20383 | 0.07106 |
| fullCmu | `maxFinishedMeanSyllableGap` | 0.0093 | 0.0086 | 0.00026 | 0.00531 | 0.00176 | 0.00108 |

Why `/ŋ/` moves from `1.299` to `1.47` (`roots`) and `1.682` to `1.753` (`fullCmu`):
1. `e2-engine-tables-v2.json` weights one vote per distinct aligned root (matching `fitted-stress-v1` and `fitted-writer`), whereas `stage-references.json` is surface-weighted; distinct roots carry more `/ŋ/` than the surface reference (0.643% vs 0.578% in `roots`, including 4.70% vs 3.18% `-ɪŋ` in closed `final:U`).
2. The retired `letterLengthTargets` setting retained one-phone `/ŋ/` spelled as two-letter `ng` roughly +7% more often than with letter bands disabled (seed-42 `roots`: 0.7906% vs 0.7391%).
3. Raising `CODA_ZERO_WEIGHT_MID_WORD` from `6000` to `18000` halved `/ŋ/` over-representation relative to `6000` (`1.738×` → `1.407×` on `roots` mean) while tightening `roots` total variation from `3.56%` to `2.31%`.

Both `roots` and `fullCmu` limits are updated to the `k = 3` calibrated values so the tightened TV, absolute-gap, `/j/`, and finished-syllable bounds hold while `/ŋ/` reflects distinct-root weighting.

### Root total variation after the stress and short-word changes (2026-12-19)

`roots.maxTotalVariationPct` 2.48 → 2.65. The limit was the `k = 3` value for #643, whose 30-stream mean was 2.314. Later merges each passed at seed 42 while the mean rose. On main e15afe33 the thirty streams (`npm run calibrate:phonemes -- --stage roots --count 30`) give min 2.37120, max 2.53511, mean 2.48038 and SD 0.03822, so about half of all seeds failed the old limit on unchanged code.

The same first eight streams (`--seeds` 42, 2315973202, 336979066, 2652952226, 673958090, 2989931250, 1010937114, 3326910274, with `--generator-root` at each commit) show where the mean moved:

| After | Eight-stream mean | Seed 42 |
|---|---:|---:|
| #643 | 2.309 | 2.296 |
| #644, #645 | 2.309 | 2.296 |
| #651 | 2.293 | 2.276 |
| #652 | 2.439 | 2.406 |
| #653 | 2.363 | 2.334 |
| #654 | 2.354 | 2.352 |
| #657 | 2.417 | 2.422 |
| #664 | 2.464 | 2.477 |

#652 to #654 fit final-syllable onsets and codas to planned stress. #657 and #664 let short bare roots pass the letter-length band on earlier tries. Only the total-variation limit failed, so only it changes. The run proposes tighter values for the other root limits; they are left as they are.

### English without the letter-length band (2026-12-19)

`roots.maxTotalVariationPct` 2.65 → 3.00, `roots.maxAbsoluteGapPct` 0.671 → 0.717 and `fullCmu.maxFinishedMeanSyllableGap` 0.0086 → 0.0159. English stopped choosing roots by written length, so about a fifth of words change sounds. Thirty 200,000-word streams per stage (`npm run calibrate:phonemes -- --stage roots --count 30` and `--stage fullCmu --count 30`, with `--generator-root` for main c0fe43b9):

| Stage | Metric | Main mean (max) | Band off mean (max) | Band off SD |
|---|---|---:|---:|---:|
| roots | Total variation (pp) | 2.480 (2.535) | 2.759 (2.882) | 0.03733 |
| roots | Worst absolute gap (pp) | 0.519 (0.575), /s/ on every stream | 0.649 (0.675), /i:/ on every stream | 0.01382 |
| roots | Worst over-representation (×) | 1.283 | 1.239 | 0.01159 |
| roots | Worst under-representation (×) | 0.512 | 0.521 | 0.00777 |
| fullCmu | Total variation (pp) | 7.886 (7.967) | 7.694 (7.745) | 0.03799 |
| fullCmu | Worst absolute gap (pp) | 1.321 | 1.268 | 0.01823 |
| fullCmu | Finished syllable TV (pp) | 0.266 (0.470) | 0.312 (0.549) | 0.09791 |
| fullCmu | Finished mean syllable gap | 0.00281 (0.00813) | 0.00441 (0.00952) | 0.00212 |

The root cost is two vowels. /i:/ rises from 3.47% to 3.70% of root sounds against the reference's 3.05%, and /ɜ/ falls from 2.68% to 2.51% against 2.99%. The band had been hiding part of these engine gaps. The reference counts each root once per dictionary word built on it. Counting each audited root once instead (`archive/pr-568` `mapped-roots.jsonl`, pooled to the generator's syllable mix), band off is closer: 3.60% against 3.74%. Letter lengths move much closer to the dictionary: bare two-syllable roots fall from 17.7% to 4.2% total variation against audited stems. Finished words move closer on total variation and both representation extremes.

The new limits are the `k = 3` values from the band-off runs. Main's own finished-syllable mean gap peaked at 0.00813 against its 0.0086 limit. Other limits are unchanged; all extrema of the band-off runs are inside them.

### Two vowels in a row inside roots (#685, 2026-12-21)

`roots.maxTotalVariationPct` 3.00 → 3.41. Roots of two or more syllables now have two vowels in a row about as often as audited roots do, so 29% of words change. Thirty 200,000-word streams per stage (`npm run calibrate:phonemes -- --stage roots --count 30` and `--stage fullCmu --count 30`, with `--generator-root` for main 07e734f5):

| Stage | Metric | Main mean (max) | Vowel pairs mean (max) | Vowel pairs SD |
|---|---|---:|---:|---:|
| roots | Total variation (pp) | 2.911 (3.010) | 3.202 (3.280) | 0.04061 |
| roots | Worst absolute gap (pp) | 0.515 (0.547), /ɜ/ on every stream | 0.566 (0.595), /i:/ or /s/ | 0.01429 |
| roots | Worst over-representation (×) | 1.274 | 1.284 | 0.01304 |
| roots | Worst under-representation (×) | 0.522 | 0.557 | 0.00760 |
| fullCmu | Total variation (pp) | 7.763 (7.860) | 7.542 (7.605) | 0.03271 |
| fullCmu | Worst absolute gap (pp) | 1.237 (1.272) | 1.302 (1.333) | 0.01809 |
| fullCmu | Worst under-representation (×) | 0.497 | 0.531 | 0.00728 |
| fullCmu | Finished syllable TV (pp) | 0.259 | 0.259 | 0.10441 |

The root shift is real: it shows on every stream. /s/ rises from 6.45% to 6.63% of root sounds and /i:/ from 3.43% to 3.55%, against 6.08% and 3.05% in the reference. Schwa falls from 8.52% to 8.31% against 8.93%. /ɜ/ and /j/ move closer. The reference counts each root once per dictionary word built on it. Counting each audited root once instead, /i:/ belongs at 3.52% and schwa at 8.40%, and total variation by root length goes from 1.4, 5.0, 2.8 and 4.9 at one, two, three and four or more syllables to 1.4, 5.1, 2.3 and 3.3. Two-syllable roots carry the /s/ excess, in onsets between vowels. At the generator's own mix of lengths that same comparison is slightly worse, 2.68 to 2.81, because the errors of short and long roots used to cancel. Finished words move closer on total variation and under-representation.

Main's own maximum was already past the old limit of 3. The new limit is the `k = 3` value from the vowel-pair runs. Other limits are unchanged; all extrema of these runs are inside them.

### Rare -ed and -ing endings (#658, 2026-12-21)

`fullCmu.maxFinishedSyllableTV` 0.58 → 1.32, `fullCmu.maxFinishedMeanSyllableGap` 0.0159 → 0.0255 and `fullCmu.maxAbsoluteGapPct` 1.374 → 1.471. Roots ending like *music*, *native*, *artist*, *pyramid*, *student*, *album* and *station* now take -ed and -ing about as often as dictionary roots do, so 1.4% of words change, all from -ed or -ing to -s. Thirty 200,000-word streams (`npm run calibrate:phonemes -- --stage fullCmu --count 30`), and the same seeds with only the *ceiling* row of main daf59d22:

| Metric, `fullCmu` | Main mean (max) | Branch mean (max) | Branch SD | New limit |
|---|---:|---:|---:|---:|
| Finished syllable TV (pp) | 0.26 (0.49) | 0.79 (1.00) | 0.10300 | 1.32 |
| Finished mean syllable gap | 0.005 (0.010) | 0.014 (0.019) | 0.00219 | 0.0255 |
| Worst absolute gap (pp) | 1.30 (1.34), /t/ or /s/ | 1.37 (1.41), /s/ | 0.02169 | 1.471 |
| Total variation (pp) | 7.51 (7.59) | 7.45 (7.53) | 0.03939 | 8.12 |

The length shift is real: every stream is past the old total-variation limit. After most of these roots -ed and -ing add a syllable and -s does not, so two-syllable words go from 46.2% to 46.7% (dictionary 46.0%) and four-syllable words from 9.9% to 9.7% (10.0%). It is accepted because each of these endings had taken -ed or -ing in 33% to 40% of suffixed words, against 0% to 8% in the dictionary. Those extra suffixes had hidden a shortage after one-syllable and *activate* roots. Restoring that shortage as well brings the suffix shares closer but moves finished lengths further away (1.15 against 0.85 on seed 42), so it is left alone.

The /s/ gap widens because -s after /k/ and /t/ is /s/. The gate runs only seed 42, where the old gap and mean-length limits still held, but 16 of the 30 streams were past the old gap limit and 7 past the old mean-length limit.

The new limits are the `k = 3` values. Other limits are unchanged; all extrema of these runs are inside them.

### Suffixes chosen by root (#658, 2026-12-22)

`fullCmu.maxFinishedSyllableTV` 1.32 → 0.87 and `fullCmu.maxFinishedMeanSyllableGap` 0.0255 → 0.0145. English now chooses among all suffixes by the root's length, stress and ending, and root lengths are solved again for that choice. This undoes most of the loosening recorded above. Thirty 200,000-word streams (`npm run calibrate:phonemes -- --stage fullCmu --count 30`):

| Metric, `fullCmu` | Mean (max) | SD | Old limit | New limit |
|---|---:|---:|---:|---:|
| Finished syllable TV (pp) | 0.34 (0.55) | 0.10665 | 1.32 | 0.87 |
| Finished mean syllable gap | 0.003 (0.007) | 0.00235 | 0.0255 | 0.0145 |
| Worst absolute gap (pp) | 1.34 (1.37), /s/ or /t/ | 0.01890 | 1.471 | unchanged |
| Total variation (pp) | 7.44 (7.51) | 0.03259 | 8.12 | unchanged |

The new limits are the `k = 3` values. The `roots` stage was measured the same way. Its total variation is 3.08 (max 3.15) against a limit of 3.41. All its extrema are inside their limits, so none changes.

### Finished sounds against ordinary words (2026-12-24)

Only the reference changed. No generated word did. The finished-word gate now compares sounds with [ordinary English words](data/cmu/ordinary/README.md), as the bigram and trigram gates already did. Before, it compared them with every selected CMU entry, about 60% of which are not on the ordinary-word list. Many of those are surnames and place names. The stage is now called `finished`. The records above call it `fullCmu`.

Thirty 200,000-word streams (`npm run calibrate:phonemes -- --stage finished --count 30`) against the new reference:

| Limit, `finished` | Old limit | New limit | Min | Max | Mean | SD |
|---|---:|---:|---:|---:|---:|---:|
| `maxTotalVariationPct` | 8.12 | 2.8 | 2.53755 | 2.68417 | 2.62243 | 0.03841 |
| `maxOverRepresentation` (/ɑ/ or /u/) | 1.753 | 1.167 | 1.12032 | 1.14629 | 1.13131 | 0.00662 |
| `minRepresentation` (/ɜ/ or /v/) | 0.403 | 0.813 | 0.82613 | 0.84328 | 0.83471 | 0.00405 |
| `maxAbsoluteGapPct` (/s/, /ɪ/ or /ɜ/) | 1.471 | 0.639 | 0.53566 | 0.59938 | 0.57694 | 0.01302 |
| `maxFinishedSyllableTV` | 0.87 | unchanged | 0.15360 | 0.55517 | 0.33491 | 0.10815 |
| `maxFinishedMeanSyllableGap` | 0.0145 | unchanged | 0.00001 | 0.00738 | 0.00312 | 0.00229 |

The new limits are the `k = 3` values. Scored against the old reference, the same thirty samples have a mean total variation of 7.21. Finished syllable counts still compare with full CMU, because root lengths are solved against it. All thirty streams are inside those two limits.

### Root lengths fitted to ordinary words (2026-12-24)

No limit changes. Root lengths are now solved so that finished words have the syllable counts of [ordinary English words](data/cmu/ordinary/README.md), and the finished syllable gate compares with the same words. Before, both used every selected CMU entry, about 60% of which are not on that list. Those entries have two syllables more often (46.0% of all entries, 37.5% of ordinary words). Thirty 200,000-word streams per stage (`npm run calibrate:phonemes -- --stage roots --count 30` and `--stage finished --count 30`), main 624a6060 against the change. Finished words are scored against ordinary words in both columns. Roots are scored against the root reference solved with the same lengths:

| Stage | Metric | Main mean (max) | New mean (max) | SD | Limit |
|---|---|---:|---:|---:|---:|
| finished | Finished syllable TV (pp) | 8.74 (8.93) | 0.32 (0.60) | 0.09218 | 0.87 |
| finished | Finished mean syllable gap | 0.149 (0.154) | 0.003 (0.007) | 0.00226 | 0.0145 |
| finished | Total variation (pp) | 2.62 (2.68) | 2.48 (2.59) | 0.04080 | 2.8 |
| finished | Worst absolute gap (pp) | 0.577 (0.599) | 0.510 (0.549), /ə/ | 0.02121 | 0.639 |
| roots | Total variation (pp) | 2.85 (2.94) | 2.56 (2.63) | 0.04732 | 3.41 |
| roots | Worst over-representation (/ŋ/) | 1.298 (1.317) | 1.350 (1.371) | 0.01223 | 1.47 |

Every other extremum is inside its limit too. The `k = 3` values would be tighter for sounds, for example 2.72 for finished total variation. They are left for the next sound change, which will move them again.

Words of four or more syllables already had too many /ə/ and /ʒ/ sounds, and now there are more of those words. So /ə/ goes from 0.26 points under English to 0.51 over, and /ʒ/ from 2.5 to 3.1 times English (0.24% of sounds against 0.08%). In four-syllable words, /ə/ and /ʌ/ together go from 1.29 to 1.31 a word (English 1.20), and /ʒ/ from 34 to 38 per 1,000 words (English 7).

### Second suffixes (#754, 2026-12-25)

No limit changes. American words can take a [second suffix](docs/second-suffixes.md), each first suffix is balanced against the dictionary, and root lengths are solved again. Thirty 200,000-word streams per stage (`npm run calibrate:phonemes -- --stage finished --count 30` and `--stage roots --count 30`). The roots column for main is from the entry above:

| Stage | Metric | Main mean (max) | New mean (max) | SD | Limit |
|---|---|---:|---:|---:|---:|
| finished | Finished syllable TV (pp) | 0.32 (0.60) | 0.27 (0.46) | 0.07714 | 0.87 |
| finished | Finished mean syllable gap | 0.003 (0.007) | 0.003 (0.007) | 0.00183 | 0.0145 |
| finished | Total variation (pp) | 2.48 (2.59) | 2.02 (2.13) | 0.04496 | 2.8 |
| finished | Worst absolute gap (pp), /ə/ | 0.510 (0.549) | 0.312 (0.356) | 0.02156 | 0.639 |
| roots | Total variation (pp) | 2.56 (2.63) | 2.55 (2.66) | 0.04967 | 3.41 |
| roots | Worst over-representation (/ŋ/) | 1.350 (1.371) | 1.344 (1.367) | 0.01268 | 1.47 |

Every other extremum is inside its limit too. The `k = 3` values would be tighter, for example 2.27 for finished total variation. They are left for a change that only tightens limits.

### Legacy threshold changes before the stage split

2026-11-13: minRepresentation and maxAbsoluteGapPct loosened after forbidOpenCheckedFinal removed open-final /ɪ ɛ æ ʌ ʊ/ (issue #398); /ɪ/ under-rep and abs gap moved while TV/over-rep stayed within prior limits (5-seed recalibration).

2026-11-17: maxOverRepresentation loosened 1.066→1.08 after #440 banned illegal joins /z.ʃ/, /ʃ.h/, /k.tʃ/ (drop-coda repairs); seed-42 /u/ over-rep 1.063→1.068 and 30-stream worst 1.0679 (SD 0.0040). Other limits unchanged (observed extrema still inside prior bounds). Recalibrated on #451 head (pre-#443 revert) via `npm run calibrate:phonemes`.

2026-11-21: maxTotalVariationPct 1.78→1.88 to match the documented k=3 rule on main 81df038c (30 streams: min 1.6157, max 1.7714, mean 1.7084, SD 0.0342; max + 3 SD = 1.874). Main's TV drifted up through reviewed changes since 1.78 was set (2026-11 record on 30466c3: mean 1.5722, max 1.6531; now mean 1.7084, max 1.7714), leaving the limit 0.25 SD above the 30-stream worst, so spelling-only branches that merely reshuffle the seed-42 stream failed it (1.7825; paired 30-seed difference mean -0.0034, no shift). This re-applies the documented rule to that drift; other limits unchanged (all observed extrema inside them).

When to re-run:

1. After an intentional distribution change (tuning PR), re-run calibration on
   that branch. Recalibration measures a change; it does not justify it. For each
   loosened limit, identify the affected phonemes, quantify the shift against
   unchanged main across seeds, and explain the linguistic benefit that warrants
   the tradeoff. Commit only the justified limit adjustments; leave unaffected
   limits unchanged. Passing newly calibrated limits is not sufficient rationale.
2. If a PR fails the gate, run `npm run calibrate:phonemes -- --count 10` on it. If
   the metric moved on most seeds, it is a real shift to review, not noise. Do not
   loosen limits just to pass it.
3. Keep `seed`, `sampleSize` and `minCommonBaselinePct` fixed. Changing them
   invalidates the calibration.

## Reference Data

| File | Contents |
|------|----------|
| `data/cmu/cmu-lexicon-letters.json` | CMU letter frequencies |
| `data/cmu/cmu-lexicon-bigrams.json` | CMU bigram frequencies (638 unique) |
| `data/cmu/cmu-lexicon-trigrams.json` | CMU trigram frequencies (8,190 unique) |
| `data/cmu/cmu-lexicon-phonemes.json` | Historical whole-word CMU phoneme frequencies |
| `data/cmu/ordinary/phonemes.json` | Phoneme counts of ordinary English words, for the finished-word gate, the phoneme analyzer and the demo chart |
| `data/cmu/ordinary/lengths.json` | Letter, sound and syllable counts of ordinary English words, for the root length fit, the finished-word gate and the demo's length charts |
| `evaluation/corpus/stage-references.json` | Length-matched root phonemes and final coda lengths. Pinned in `stage-reference-pins.json`. |
| `evaluation/corpus/stage-transitions.json` | Finished syllable counts for 30,000 measured draws at each root length 1–8 |
| `data/cmu/phoneme-normalization.json` | Shared normalization policy (analyzer + demo) |
| `data/cmu/cmu-length-baseline.json` | Historical written-length and syllable-count baseline in pronunciation-line units; retained for existing consumers |
| `data/cmu/cmu-lexicon-baseline.md` | Human-readable baseline report |

## History

| Date | Fix | Pattern | Reduction |
|------|-----|---------|-----------|
| 2026-02-15 | PR #199 | dse (monosyllable position bug) | 96.5% |
| 2026-02-15 | PR #200 | ts/ns/ds (position-based cluster weighting) | 99%+ |
| 2026-02-15 | PR #202 | mf (invalid attestedCodas) | 99.3% |
| 2026-02-15 | PR #202 | whu (grapheme constraints) | 99.9% |
| 2026-02-15 | PR #202 | skt (invalid attestedCodas) | 98.9% |
| 2026-02-15 | PR #202 | rng (bannedNucleusCodaCombinations) | 100% |
| 2026-02-26 | codex/ngram-outlier-remediation | `ea`/`ern`/`dis` over-representation, `io`/`ion`/`tio`/`ns` under-representation | multi-knob retune + `-ian` suffix |

## 2026-02-26 N-gram Outlier Retune Notes

Trace-first diagnosis identified dominant root causes:

- `ea` and `eat` skew: over-weighted `/ɛ/ -> ea` and `/i:/ -> ea`
- `ern`/`rn` skew: over-weighted `/ɚ/ -> er`
- `dis` skew: high `dis-` prefix frequency
- `io`/`ion`/`tio` deficit: low `-tion` suffix incidence relative to CMU
- `ns` deficit: over-suppressed coda cluster weights from earlier hard clamp
- `ian` severe deficit: missing `-ian` morphology inventory

Implemented retune strategy:

- Lower `ea` mapping pressure (`/ɛ/`, `/i:/`)
- Lower `/ɚ/ -> er` pressure
- Reduce `dis-` prefix frequency
- Increase `-tion` suffix frequency
- Relax selected `coda.final` and `coda.nonFinal` cluster multipliers (`n,s`/`t,s`/`d,s` families)
- Add `-ian` suffix to morphology inventory

## Post-Tuning Documentation Ratchet

After each successful tuning cycle:

1. Update this file with new strategy patterns that worked.
2. Update `docs/word-trace-diagnostics.md` with new trace signatures and anti-patterns.
3. Record concrete threshold/process changes (with dates) in `memory/` artifacts.
