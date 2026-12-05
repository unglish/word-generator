# Testing the chooser on sound-first

The question in [issue 589](https://github.com/unglish/word-generator/issues/589) is whether a second spelling can preserve a good root while meeting the English written-length target. All three arms use the sound-first engine at `413d69c3f0764da4ed902553be8bff8316aa3944`. The earlier 20-pair human ballot compared the fitted and sound-first engines. It supplies the choice of engine for this experiment.

| Arm | Root selection and spelling |
| --- | --- |
| Control | Sound-first with the existing root chooser, English letter bands, and relaxation schedule. |
| Written target off | Accept the first retained root that hits the phoneme target. Write it once. Disable the length bands and their schedule throughout, including the length check on final medial consonant doubling. |
| Respell, then veto | For a retained root that hits the phoneme target, try the ordinary writer once. If its spelling misses the written target, try up to two fresh spellings of the same root. Move to the next root if all three fail. Use the control's length bands and schedule. |

Each arm receives the same word key, planned morphology, syllable target, and phoneme target. The writers use the same grapheme rules, pronunciation rules, and syllabification. The original spelling uses the control's writer stream. Alternate spellings have separate deterministic streams. The sound-first tables are fixed across all three arms.

## What counts as a retry

Each new root costs one of the twenty available proposals. A root that misses the sound target and a root whose writer vetoes all three spellings each consume one proposal. Spelling retries have their own three-candidate limit inside that proposal. On exhaustion, prefer the smallest phoneme-count error, then the smallest spelling-length penalty, then the earliest root and earliest spelling. When every root misses the sound target, only the closest ties can win. In the target-off arm the earliest such root can be returned after a single spelling. The trace records both the returned root's zero-based index and the number of roots actually tried.

For a bare word, count root letters after an applicable exact whole-word spelling override. For an affixed word, score the retained root before written affix attachment. Resolve the affixes, phoneme changes, and final stress once per root. Pass the chosen suffix to the writer, including its effect on root spelling. After choosing a spelling, apply written attachment and final edits. For example, the written suffix can change from `s` to `es` with the same phonemes and allomorph choice. Track both the root at the scoring point and the finished word.

## Measurement

Use the five development streams assigned to each quality profile. Text bare reuses the text-mode default seeds. Each stream has 10,000 sequential word keys. Compare the policies within each key and profile, reporting lexicon and text with morphology disabled and enabled. The enabled profile includes words that happen to be bare. The matched-English references and short-word classifications follow issues [561](https://github.com/unglish/word-generator/issues/561) and [562](https://github.com/unglish/word-generator/issues/562). A familiar spelling and an exact spelling-plus-pronunciation match are separate outcomes.

For the blinded comparison, take two pairs per arm contrast and profile, sampling only distinct final spellings. In the morphology-enabled profiles, require an actual affix on both sides. Select by a fixed hash of the key, put each arm on each side once per stratum, then shuffle the rows by a second fixed hash. The selected 24 pairs illustrate the changes people would see when policies disagree. Paired stream counts measure how often that occurs across all outputs. The earlier human votes are excluded from the new chooser comparison.

Measure throughput separately with tracing off. Warm all three generators before timing. Within each profile run all six orderings of the three policies, with identical word keys for the three timed arms in a block. Report median rates and median paired rate ratios. Store individual timings so another machine can repeat the comparison.
