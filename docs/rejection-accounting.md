# Rejection and fallback accounting

`generateWord({ trace: true })` records the whole root search in
`trace.selection`. The stages, repairs and grapheme selections describe the
returned attempt. The target in `trace.targetPhonemeCount` applies to the
root before affixes. If a suffix gives the root's last vowel an "r", neither
the target nor the lengths below count it.

The first exact phoneme count wins (`status: "accepted"`, `acceptedBy: "exact"`).
If all `criteria.maxAttempts` proposals miss the target, the earliest closest
root wins (`status: "fallback"`, `acceptedBy: null`). The limit is 20.
`selected` records syllables, phonemes, letters and the score. Its
`score.phonemeDistance` is the absolute difference from the target and
`score.total` is twice that distance. Written length has no effect on the choice.

- `attemptsExecuted` counts every proposal. `trace.attempts` counts retries,
  so it is one less than `attemptsExecuted`.
- `selectedAttempt` is the zero-based index of the returned proposal. A
  fallback can select attempt 0 after all 20 attempts ran.
- `rejectedAttempts` counts every miss, including a fallback winner. It equals
  `rejectionReasons.phonemeTarget` and is one less than `attemptsExecuted`
  for an exact match, or equal to it for a fallback.
- `proposedLengths` groups spelled roots by syllables, phonemes and letters.
  `prunedLengths` groups roots discarded before spelling by syllables and
  phonemes. Sum the `count` fields across both lists to get `attemptsExecuted`.

Run `npm run test:root-attempts:model` to check acceptance, ties, retry counts
and fallback selection for all sequences in the four-attempt model.

The [short-word test](../evaluation/quality/short-word-lengths.test.ts)
compares bare monosyllables with the 3,544 one-syllable stems in the
[audited root reference](./cmu-syllabified-reference.md). To reproduce
the counts, take one `source.spelling` per row of
[`mapped-roots.jsonl.gz`](https://github.com/unglish/word-generator/blob/archive/pr-568/evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz)
with exactly one vowel token in `phones`, then count letters. Finished
monosyllables use all 6,846 one-syllable ordinary dictionary spellings,
including inflections. Using that larger group for bare roots understates
how often a short spelling should occur before affix attachment.

A [selected vowel replay](stage-random-streams.md#replaying-a-selected-vowel)
can change the pronunciation of the opening vowel. It preserves the root's
spelling and lengths. The original score, retry count and histograms stay
fixed, and the replay adds no proposal.

A root that misses the target and cannot beat the best score so far can be
discarded before spelling. This saves the spelling work and its random draws.
A `bare` template in `trace.morphology` means no affix was attached even when
`summary.morphologyApplied` is true.

## Letter-length selection and stress

Earlier versions also scored written length. With the legacy writer, a stress
pattern that triggered consonant doubling could help a short root reach the
preferred length. [Issue #393](https://github.com/unglish/word-generator/issues/393)
measured this effect. The experiment is preserved at `archive/issue-393`.
The current selector has no letter band, warmup or relaxed acceptance.
See [root letter-length acceptance](../README.md#root-letter-length-acceptance).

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

The report keeps a `relaxed` counter for earlier generators. Current runs
produce exact matches and fallbacks. Reports also include rejection reasons,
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

Public-API tests cover exact acceptance, impossible targets,
an early selected fallback, trace/no-trace output and RNG parity, and bookkeeping
across default bare and affixed words. Instrumentation is allocated only when
tracing is enabled. No complete rejected-word payload is stored.

## Measured evidence

The 2026-10-04 evidence report
(`archive/evidence-pre-cleanup:docs/rejection-accounting-evidence.json`) used the
v1 protocol, which included a fourth profile for text. It records all 20
stream hashes, RNG counts and next values, source/evaluator fingerprints,
search summaries, morphology/length strata, and traced witnesses. It compares
this branch with the unchanged generator at its base commit, after root-only
length selection (#305). Every output hash, selected-index hash, RNG call count,
and next RNG value matched. Archives captured before #305 record different
outputs, so they are not a parity reference for this generator.

The archived run recorded the following counts.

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
