# Rejection and fallback accounting

`generateWord({ trace: true })` records `trace.selection` for the complete search,
while the existing stages, repairs, and grapheme selections describe only the
returned attempt. This is instrumentation: candidate generation, acceptance,
fallback selection, and RNG consumption are unchanged.

`attemptsExecuted` is a count, and `selectedAttempt` is a zero-based index. An
accepted first attempt therefore reports 1 and 0. Exhaustion can report 20 attempts
executed while returning, for example, attempt 4. `status` distinguishes accepted
outputs from best-candidate fallbacks; `acceptedBy` distinguishes exact matches
from the existing relaxed acceptance after warmup. Fallback has no acceptance
criterion. `rejectedAttempts` includes every unsuccessful check, including the
returned candidate when it is a fallback.

The legacy `trace.attempts` field continues to mean zero-based retries: it equals
`attemptsExecuted - 1`. Its fallback value is corrected to count all retries;
previous releases could report the best candidate's index instead. Historical
traces without `selection` cannot reveal whether search exhausted, how many
attempts ran, or why other candidates were rejected. Treat those facts as unknown.

The root selection result supplies both the winning attempt and the executed
count. Run `npm run test:root-attempts:model` to check that the generator's
selector and trace agree on every sequence in the model's four-attempt bound.

Rejection reasons count failed global conditions on rejected attempts and can overlap:

- `phonemeTarget`: the root phoneme count differs from its target.
- `letterLength`: the letter penalty exceeds the relaxed limit.
- `warmup`: a nonzero letter penalty occurs before relaxed acceptance is allowed.

Selection scores roots before any planned affixes are attached, so every
recorded length describes a root attempt. The trace records the global
thresholds, selected root lengths/score, and a compact histogram of all proposed
root lengths; the root phoneme target is `trace.targetPhonemeCount`. Bins contain
syllables, phonemes, letters, and multiplicity. For an affixed word, the selected
root lengths differ from the returned word's lengths. A bare word can gain a
letter after selection through medial-onset doubling. The audit reconciles its
final spelling with the selected length using the edits in `trace.baseSpelling`.
English sets no letter-length band, so an English root is accepted on its
first attempt that matches the phoneme target, with `acceptedBy: "exact"`,
or the best attempt is kept as a fallback. The other fields matter for a
config that sets a band.

When the selected root needed a letter-length schedule to qualify,
`selection.scheduledRelaxedAfter` records its zero-based opening index.
For example, under the schedule English used before its band was removed
(`src/test-support/banded-english.ts`), bare two- and three-letter
monosyllables open together at index 0 (80%) or 1 (20%). A two-letter root
with a planned affix opens at index 5. For a bare two-syllable word, five
letters open at index 1 or 2, four at index 2 or 3 and three at index 3 or 4.
The trace records the integer index chosen for that word. For instance, on
that config seeds `4983` and `1670` with morphology enabled produce
five-letter words at indices 1 and 2 respectively. The opening can precede
the winning attempt.
See [root letter-length acceptance](../README.md#root-letter-length-acceptance).

The [short-word test](../evaluation/quality/short-word-lengths.test.ts)
compares bare monosyllables with the 3,544 one-syllable stems in the
[audited root reference](./cmu-syllabified-reference.md). To reproduce
the counts, take one `source.spelling` per row of
[`mapped-roots.jsonl.gz`](https://github.com/unglish/word-generator/blob/archive/pr-568/evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz)
with exactly one vowel token in `phones`, then count letters. Finished
monosyllables use all 6,846 one-syllable ordinary dictionary spellings,
including inflections. Using that larger group for bare roots understates
how often a short spelling should occur before affix attachment.

When a [selected vowel replay](stage-random-streams.md#replaying-a-selected-vowel)
shortens a root, the collector counts the accepted attempt once at its revised
length. It retains the original length of each rejected proposal, even when
that length matches the winner. The selected score and retry count stay fixed.

These bins include both rejected and selected candidates. They allow comparison of
proposal and output distributions without retaining rejected words or their large
traces.

An attempt whose root misses the phoneme target, and whose phoneme penalty alone
already matches or exceeds the best score so far, can be neither accepted nor
selected as the fallback. It is rejected before spelling, which saves the spelling
work and its RNG draws. Such attempts appear in `prunedLengths` (syllables,
phonemes, multiplicity) instead of `proposedLengths`, and count toward
`attemptsExecuted`, `rejectedAttempts`, and the `phonemeTarget` reason only:
their letter length was never measured. `proposedLengths` and `prunedLengths`
together account for every executed attempt. The morphology template is available in `trace.morphology`; a `bare` plan
is not an actually affixed word even when `summary.morphologyApplied` is true.

## Letter-length selection and stress

This section applies to configs that set a letter-length band. English no
longer does.

The letter penalty scores the written root, and spelling depends on stress. So
the length check also chooses between stress patterns. The returned words'
stress distribution is therefore not the distribution the stress stage produces
in a single attempt
([#393](https://github.com/unglish/word-generator/issues/393)).

#393 measured the coupling with the `legacy` writer, which #669 deleted. It
ran through legacy's consonant doubling. With `doubling.unstressedModifier` at
0, doubling was possible only in syllables with primary or secondary stress.
An extra secondary stress therefore made a doubled consonant more likely, and
the extra letter often lifted a short root into the target's peak range. The
length check made its choice during the warmup, when only a zero penalty is
accepted. Returned three- to five-syllable roots had more secondary stresses
than the stress stage produced, and fewer roots with none. Legacy's
multi-letter grapheme discount treated secondary and unstressed syllables
alike, so it didn't add to this. Vowel reduction happens after spelling, so it
doesn't either.

The coupling was kept on purpose:

- It didn't measurably change agreement with CMU stress patterns.
- Scoring the length without doubling's added letters broke the phoneme
  distribution. Total variation from CMU rose from about 1.4% to about 1.8% on
  three seeds, past the phoneme gate's limit, and /ʃ/ became over-represented.
  The phoneme weights were tuned with doubling counted in the length.

The measurements are in the #393 discussion, and that option's code is at tag
`archive/issue-393`.

To measure the stress rules themselves, set both
`syllableStructure.letterLengthTargets` and
`syllableStructure.letterLengthRelaxedAfter` to `undefined` before creating the
generator. Returned stress patterns then follow the stress rules because
phoneme-count matching doesn't read stress.
Stress changes measured on default output also include this selection effect.

## Preregistered verification

The primary requirement is **zero output and RNG changes**. Run the public-API
probe against the unchanged generator and this branch using the same evaluator:

```sh
npm run audit:rejections -- --generator-root /path/to/unchanged-checkout --out memory/rejection-before.json
npm run audit:rejections -- --out memory/rejection-after.json --compare memory/rejection-before.json
```

The `rejection-accounting-v2` probe draws 15,000 words. It runs five fixed
seeds for each of three profiles (ordinary words, bare roots, and bare
monosyllables), with 1,000 consecutive draws per seed. When measuring a
generator that supports both modes, the probe requests lexicon explicitly.
Before inspecting these results, acceptance requires matching per-stream output
hashes (excluding traces), RNG call counts, and the next RNG value. For historical
traces the old attempt index must match the new selected index. New captures must
also show consistent attempt/rejection totals and histogram multiplicities.

Reports retain per-stream fallback/exact/relaxed counts, rejection reasons,
attempt and selected-index histograms, and attempted-versus-selected length bins
stratified by actual morphology and returned syllable count. This measures the
selection mechanism; it does not claim better wordlikeness. Historical unknown
search outcomes remain unknown instead of being reported as zero fallbacks.
In probe reports, `proposedLengths` keys (`syllables/phonemes/letters`) describe
root attempts, while `selectedLengths` keys describe returned words, including
any affixes. Compare them directly only in bare strata, and normalize each
distribution by its own observation count. A proposal contributes once per
attempt; a selected word contributes once per search. Strata use the returned
word's morphology and syllable count, so proposals within a stratum can have
different syllable counts.
The probe records source and evaluator fingerprints, configuration, and traced
witnesses; it refuses to overwrite an existing report. Frozen v1 quality-baseline
metrics cannot retrospectively recover the missing rejection history.

Public-API tests cover exact acceptance, relaxed acceptance, impossible targets,
an early selected fallback, trace/no-trace output and RNG parity, and bookkeeping
across default bare and affixed words. Instrumentation is allocated only when
tracing is enabled. No complete rejected-word payload is stored.

## Measured evidence

The [2026-10-04 evidence report](./rejection-accounting-evidence.json) used the
v1 protocol, which included a fourth profile for text. It records all 20
stream hashes, RNG counts and next values, source/evaluator fingerprints,
search summaries, morphology/length strata, and traced witnesses. It compares
this branch with the unchanged generator at its base commit, after root-only
length selection (#305). Every output hash, selected-index hash, RNG call count,
and next RNG value matched. Archives captured before #305 record different
outputs, so they are not a parity reference for this generator.

These newly observable counts describe the unchanged generator:

| Profile | Words | Attempts executed | Exact | Relaxed | Fallback | Previously omitted retries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| lexicon-default | 5,000 | 13,214 | 4,410 | 523 | 67 | 1,074 |
| lexicon-bare | 5,000 | 13,825 | 4,408 | 494 | 98 | 1,351 |
| monosyllables-bare | 5,000 | 49,918 | 2,965 | 443 | 1,592 | 22,019 |
| text-default | 5,000 | 14,049 | 4,239 | 737 | 24 | 384 |

Previously omitted retries are the difference between actual retries and the
selected root's zero-based index. Across these draws, the legacy field omitted
24,828 retries from fallback searches. That is an accounting correction, not a
change to selection behavior or an improvement in wordlikeness.

Validation passed: 574 unit tests (one skipped), 12 quality tests, project and
probe strict type checks, and both performance gates. The performance run measured
6,407 words/second against a 4,500 floor and median batch variance 1.14× against
the 3× limit. These are local gate results, not a paired performance improvement.
