# X2 longer-root rhythm on X5

**Trial 02 matched the dictionary frequency bands in development and confirmation. It missed the default-profile UCI gate on fresh seeds.**

Trial 02, **place secondary stress after lexical vowel alternation**, reached the development target bands and passed the original quality and operational gates. It keeps C's early primary template and nucleus eligibility. After the root repairs and C's unstressed edge-vowel alternations, it selects among realized nonprimary nuclei eligible for secondary stress. Dictionary counts condition selection by root length, realized primary slot and open or closed rime. A separate per-attempt RNG address keeps the original segment stream and the lexical alternation draws aligned.

The decision uses the archived X5 audited-min3 split for both populations, with one vote per distinct dictionary root. In this comparison the inferred and supplied generator lengths and secondary presence agree. Development has 10,000 keys per fold, five folds, two profiles, and two letter-target conditions. Per condition the same keys pair the new experiment with saved A, B, and original C outputs. Each development fit omits its scoring fold. The dictionary is fixed at 20,851 roots. No prior validation words were used to tune this round.

## Development results

| Population | 2 syllables | 3 syllables | 4 syllables |
| --- | ---: | ---: | ---: |
| Dictionary | 27.22% (7,583 roots) | 40.73% (5,342) | 61.58% (2,957) |
| A incumbent | 28.07% | 33.07% | 36.88% |
| Original C early primary | 21.22% | 22.91% | 20.07% |
| Trial 01, before alternation | 36.39% | 41.87% | 63.62% |
| Trial 02, after alternation | 27.77% | 41.19% | 63.42% |

Each generator row has 26,586 / 8,699 / 2,969 bare roots at these lengths. Trial 02's absolute gaps are 0.55 / 0.46 / 1.84 percentage points. It beats A on the three- and four-syllable gaps and advances over original C by 39.67 points on the larger gap. All five paired folds improved at four syllables.

| Trial | Production UCI Δ bare / default | No-target UCI Δ bare / default | Failed gates |
| --- | ---: | ---: | --- |
| 01 | −0.821 / −0.282 | −0.993 / −0.427 | Production UCI, bare control UCI, production UCI vs B |
| 02 | +0.573 / +0.510 | +0.535 / +0.403 | None |

Trial 02 gained in all five production folds in both profiles. It retained 12.63 and 12.69 points more raw rimes at the delivered surface than B, clearing the +2-point gate. Its production UCI was 0.254 and 0.100 points below B, within the 0.5-point guardrail. Relative to A, production fallback changed by −0.036 and −0.010 points. Mean executed attempts changed by +0.030% and +0.157%. Spelling uniqueness changed by −0.152 and −0.046 points, and pronunciation uniqueness by −0.204 and −0.072. The audit found zero unaccounted writer violations, with all 13 root-edge flags traced to assembled-word repair. Production mean written length changed from 6.750 to 6.741 letters bare and from 7.836 to 7.822 with affixes enabled. Paired root lengths and morphology plans aligned.

The development runner saved 480 full trace replays per trial, with slot counts and survival at first, all executed, and selected stages. All identified affixed first-attempt winners were replayed for the realized-surface census. See [Trial 01 scores and sources](trial-01-eligible/summary.json), [Trial 02 scores](trial-02-after-alternation/summary.json), and the [hypothesis ledger](LEDGER.md).

## Where the rhythm still differs

C planned secondary stress on 28.85%, 32.46%, and 35.06% of selected 2-, 3-, and 4-syllable bare roots. The lost planned marks were attached to /ə/ or /ɚ/. C's four-syllable template rate would have fallen short even with full survival. Trial 01 rescued placements but also blocked lexical vowel alternations. For example, on key `5c5211191c629d4f`, C's final /ɛ/ became /ɪ/ in the unstressed alternation. When Trial 01 placed secondary stress earlier, the surface kept /ɛ/. On keys where Trial 01 added stress, schwas fell and UCI fell. Trial 02 allows that lexical alternation and places the mark on the resulting /ɪ/. [Original C replay](verification/trace-origC-5c5211191c629d4f.json) · [Trial 02 replay](verification/trace-trial02-5c5211191c629d4f.json)

| Audited-min3 secondary slots | Dictionary | A | Original C | Trial 02 |
| --- | ---: | ---: | ---: | ---: |
| 2 syllables, final | 93.3% | 86.9% | 85.0% | 93.2% |
| 3 syllables, final | 60.6% | 61.9% | 63.1% | 51.6% |
| 3 syllables, heavy | 79.6% | 66.1% | 68.4% | 58.4% |
| 3 syllables, adjacent to primary | 33.0% | 62.6% | 62.5% | 51.7% |
| 4 syllables, first | 57.9% | 17.4% | 22.1% | 18.9% |
| 4 syllables, final | 15.7% | 0.0% | 0.0% | 28.5% |
| 4 syllables, heavy | 52.6% | 18.6% | 22.1% | 39.1% |
| 4 syllables, adjacent to primary | 14.2% | 45.3% | 41.3% | 23.4% |

Heavy includes a coda or at least two declared nuclear moras. Unresolved open-nucleus weight is counted separately. Initial primary stress occurs on 59.4% of C's four-syllable roots and 21.1% of the dictionary's, restricting where a secondary can be initial while primary stays fixed. Trial 02 improves the rate, heavy share at four syllables, and adjacency, with a remaining first-position deficit and a heavier concentration of light secondary syllables at length three. The [inferred rime scores](trial-02-after-alternation/rime-fit.json) preserve coverage, length and position strata, and supplied-boundary results separately. The blinded sheets contain stimuli, with no preferences collected.

The selected before/after counts show where the change happens.

| Bare root length | Original marks planned | Roots with a mark after repair | Roots with a mark after adaptive placement | Roots retaining a mark at writer |
| --- | ---: | ---: | ---: | ---: |
| 2 | 7,581 | 5,557 | 7,383 | 7,383 |
| 3 | 2,802 | 1,976 | 3,583 | 3,583 |
| 4 | 1,048 | 606 | 1,883 | 1,883 |

The rime fit scores inventory-resolved stressed rimes against the dictionary phone-sequence fold they were held out from. The following rows weight the inferred slots by the dictionary counts in length-by-position cells shared by A, original C and Trial 02. Lower bits indicate higher probability in the fitted dictionary distribution. Four-syllable final secondaries have support in Trial 02 and the dictionary, and are absent from A and C. The complete fit file counts those separately.

| Length and mark | Shared dictionary slots | Dictionary bits | A | Original C | Trial 02 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2 primary | 7,384 | 6.462 | 6.916 | 6.867 | 6.861 |
| 2 secondary | 2,005 | 7.409 | 8.500 | 8.540 | 8.545 |
| 3 primary | 5,215 | 5.637 | 6.035 | 5.892 | 5.886 |
| 3 secondary | 2,141 | 6.402 | 7.684 | 7.665 | 7.613 |
| 4 primary | 2,916 | 4.780 | 5.739 | 5.387 | 5.398 |
| 4 secondary | 1,587 | 5.100 | 5.287 | 5.337 | 5.338 |

## Verification

- Lint, repository type checks, the root-attempt model across 6,561 proposal sequences, and the review-continuation model across 12 states and 85 transitions passed.
- All 1,413 generator and evaluation tests passed. The sandbox denied local socket creation in the review suite. A review-only rerun with local IPC and loopback enabled passed all 347 tests. [Initial check log](verification/check.log) · [Review rerun](verification/review-loopback.log)
- The rhythm runner passed its TypeScript check. The parity run matched 20,000 default traces against the pristine export and checked 8,000 traced/untraced outputs, 58,441 aligned segment rolls, and 5,120 matched candidate proposals against original C for their shape, raw segments and primary assignment. The 2,000 sampled candidate placement stages retained the primary and selected only secondary-eligible vowels. [Parity results](verification/finalist-parity.json)
- Archived scorecard, reference, patch, lockfile and development stream hashes matched their prior pins. [Archive verification](verification/old-pins.log)

## Cost and progress

Trial 01 generated 200,000 traced candidate words in 32 seconds and benchmarked 400,000 untraced words in 62 seconds. Trial 02 generated 200,000 traced candidate words in 60 seconds. Its first timing pass overlapped the repository checks. A separate timing repeat after those checks took 90 seconds, with all 40 arm-by-block checksums, seeds and arm order matching. In that repeat the median paired production throughput changes were −1.85% bare and +0.49% default, both within the −10% gate. Median production rates were 3,868 and 3,729 words per second for the candidate, alongside 3,941 and 3,710 for A. Per-phase logs record completed shards or timing blocks and process exits. [Trial 01 progress](trial-01-eligible/progress.jsonl) · [Trial 02 progress](trial-02-after-alternation/progress.jsonl) · [Timing repeat](trial-02-after-alternation/quiet-timing/checks.json)

## Fresh confirmation

Trial 02 used a locked source and fit digest, the fit trained on all five development folds, and ten frozen fresh seeds. A and Trial 02 returned 400,000 words at 200,000 paired keys. The frequency result held at all three lengths. The production default profile missed the +0.5 UCI gate by 0.164 points. It improved in all five folds, as did production bare. Every other confirmation gate passed. The B-relative survival and UCI checks use the development pairs, as planned.

| Bare roots | Dictionary | Fresh A | Fresh Trial 02 | Trial 02 gap |
| --- | ---: | ---: | ---: | ---: |
| 2 syllables (26,583 keys) | 27.22% | 27.76% | 27.93% | 0.71 points |
| 3 syllables (8,728 keys) | 40.73% | 32.79% | 41.30% | 0.57 points |
| 4 syllables (2,902 keys) | 61.58% | 37.22% | 61.47% | 0.11 points |

| Condition | Polysyllabic UCI Δ vs A | Positive folds | Paired throughput Δ | Retained raw-rime survival A → Trial 02 |
| --- | ---: | ---: | ---: | ---: |
| production/lexicon-bare | +0.757 | 5/5 | +2.15% | 74.91% → 86.24% |
| production/lexicon-default | +0.336 | 5/5 | +0.96% | 78.23% → 89.67% |
| control/lexicon-bare | +0.812 | 5/5 | +1.96% | 74.28% → 85.43% |
| control/lexicon-default | +0.277 | 5/5 | -0.38% | 78.03% → 89.40% |

| Production change vs A | Bare | Default |
| --- | ---: | ---: |
| Fallback | -0.048 points | -0.010 points |
| Mean executed attempts | -0.167 % | +0.396 % |
| Spelling uniqueness | -0.194 points | -0.034 points |
| Pronunciation uniqueness | -0.184 points | -0.030 points |

Root syllable lengths and morphology plans aligned on all 200,000 confirmation keys. Production mean written length was 6.726 → 6.715 bare and 7.832 → 7.819 default. The audit found zero unaccounted writer violations and traced all 34 edge flags across both arms to assembled-word repair. The secondary slot mismatch repeated. Of four-syllable secondary slots, 21.2% were first, 26.0% last and 38.4% heavy. Confirmation generated its traced words in 56 seconds and benchmarked 400,000 untraced draws in 58 seconds. It recorded 40 paired full-trace replay cases.

Development tuning stopped at the first variant to pass all three target bands and the original gates. The single locked confirmation ended with the default-profile production UCI miss. **Trial 02 is the development best and does not advance.** The round took about 13.6 minutes from the first generation shard launch through confirmation auditing, including the verification and timing repeat.

[Confirmation scores](confirmation/summary.json) · [Rhythm and gate metrics](confirmation/metrics.json) · [Confirmation progress](confirmation/progress.jsonl) · [Source and fit lock](finalist-lock.json) · [Blinded development pairs](trial-02-after-alternation/blind.md) · [Reproduction and trace replay](REPRODUCE.md)
