# X5b follow-up: how much does letter-length selection reshape the sounds?

**Question.** The root chooser accepts an attempt partly on its spelled length
(`src/core/generate.ts:1014-1020`). How much does that filter change the sound
distribution that E2 would fit against the CMU reference?

**Context.** The maintainer has decided that the letter-length band is a proxy
that happened to help, not a requirement. This measurement sizes what removing
it would change.

## Method

- [`probe-letter-filter.ts`](probe-letter-filter.ts) generates the five
  `lexicon-bare` development streams (10,000 words each) twice through the
  public API:
  - **filtered:** `createGenerator(englishConfig)`.
  - **unfiltered:** the same config with `letterLengthTargets` and
    `letterLengthRelaxedAfter` set to `undefined`
    (`docs/rejection-accounting.md`). Attempts are then accepted on the
    phoneme target alone.
- The word plan (syllable and phoneme targets) is drawn before the attempt
  loop, so the two arms are paired word for word. Syllable counts are
  identical in both arms, and phoneme counts differ by a total variation
  of 0.02%.
- The probe asserts parity with the default `generateWord` on the first 200
  words of each seed.
- Split-free tables (X5b option C: vowel→next sound, previous sound→vowel,
  vowel-to-vowel interlude) and phoneme, stress and length distributions are
  compared between the arms and against the X5 CMU root reference.
  - The reference is surface-weighted as in X5b.
  - Reference ER vowels map to ɚ, the X5b recommendation.
- The output is [`letter-filter-results.json`](letter-filter-results.json)
  (sha256 `6e72d8ae…f1e6`). Two runs were byte-identical. No validation seeds
  were used, and `src/` is unchanged.

## Results

**Selection today (filtered arm, 50,000 words)**

- 51.5% of words accept their first attempt; the mean is 2.96 attempts.
- 2.9% fall back after 20 attempts.
- Rejected attempts tripped the letter-length check 23,038 times and the
  warmup letter check 32,026 times. They missed the phoneme target 61,993
  times. Reasons overlap.

**What the filter changes**

- 28.0% of words (14,004) come out different. 98.9% keep the same
  consonant–vowel shape, so the filter mostly re-picks segments rather than
  structure.

| Distribution | Filtered vs unfiltered (TV) | Filtered vs CMU | Unfiltered vs CMU |
| --- | --- | --- | --- |
| Phonemes | 1.7% | 6.6% | 7.2% |
| Vowel → next sound | 6.5% | 40.9% | 42.0% |
| Previous sound → vowel | 5.1% | 35.8% | 36.5% |
| Vowel-to-vowel interlude | 8.4% | 58.9% | 58.8% |
| Stress pattern | 1.2% | 25.4% | 25.9% |

**The largest single effect is word-final /ɚ/.**

- Unstressed final /ɚ/ makes up 1.93% of vowel→next-sound events with the
  filter and 1.00% without it; CMU has 2.74%.
- /ɚ/ is always spelled with an r, so it lengthens short words toward the
  letter target.
- Final /ə/ and /i/ lose share to it, and /ɑ/ falls overall.

**The filter also favours codas.** A lone medial consonant goes to the coda
34.3% of the time with the filter and 31.5% without it. A coda after a
stressed vowel can double, which adds a letter.

- The filtered count, 12,842, is X5b's figure. X5b's 22.3% divides it by all
  57,561 medial boundaries rather than by the 37,424 lone-consonant ones.

**Letter lengths spread without the filter.** For two-syllable roots, the
letter-count standard deviation rises from 1.04 to 1.43, and the mean falls
from 6.53 to 6.31.

## Reading

1. **The filter moves the generator toward CMU on most measures.** This
   agrees with #393: the phoneme weights were tuned with the filter in place.
   Removing it costs about 0.6 points of phoneme TV and about 1 point on the
   anchored tables, before any re-fit.
2. **The filter's effect is small next to the gap E2 has to close.** The
   anchored tables sit 36–59% TV from CMU. The filter moves them 5–8%.
3. **The effect is still large enough to matter for fitting.** If E2 fits
   tables while the filter stays on, the returned distribution will differ
   from the fitted one by roughly the arms' gap. That is about 5–8% TV on the
   anchored tables, concentrated in word-final rhotics and stressed /ɑ/
   interludes.
4. **This favours fitting with the filter off.** Given the maintainer's
   decision that the band is a proxy, fit E2 against the unfiltered generator
   and let the fitted tables take over the filter's useful effect, mainly the
   final-/ɚ/ share. Then decide whether any letter-length band survives as a
   writer veto (see `archive/pipeline-redesign-sketch`).

## Reproduce

```sh
git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz | gunzip > /tmp/x5b/mapped-roots.jsonl
node --import tsx evaluation/experiments/x5b-syllable-convention/probe-letter-filter.ts \
  --rows /tmp/x5b/mapped-roots.jsonl --out /tmp/x5b/letter-filter.json
```
