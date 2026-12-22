# Fitted inflections

Set `morphology.fittedInflections` to choose among compatible suffixes
using the last syllable of the lexical root. The setting is optional.
Default English uses twelve rows to redirect -ed and -ing to -s after
[endings that rarely take them](english-inflections.md#default-english),
such as *music* and *station*.
Set `fittedInflections: undefined` when copying `englishConfig.morphology`
to keep the original suffix plan after host checks. A custom table replaces
the English table.

## Try a custom table

This example uses illustrative counts for multisyllabic roots ending in
unstressed /l/. The two numbers in each counts row are observations of
the target group and the alternative, in that order. The example gives
-ed and -ing together one observation and -s 128 observations.

```ts
import { createGenerator, englishConfig, generateWord } from "@unglish/word-generator";

const candidate = createGenerator({
  ...englishConfig,
  morphology: {
    ...englishConfig.morphology!,
    fittedInflections: {
      targets: ["ed", "ing"],
      alternative: "s",
      separateStress: true,
      counts: { "final U l": [1, 128] },
      oddsByFinal: {},
    },
  },
});
const options = { seed: 312, trace: true };
const word = candidate.generateWord(options);
console.log(generateWord(options).written.clean, word.written.clean); // lumbled lumbles
console.log(word.trace?.morphology?.inflection);
```

The public types are `FittedInflections` and `InflectionTrace`. Counts
are nonnegative integers with a positive sum. Odds multipliers must be
finite and positive except for the explicit zero described below.
A transfer must connect two different targets with
a probability strictly between zero and one.

Use the same keys for counts and calibration. For a two-syllable root
ending in primary-stressed /t eɪ t/, the context keys in order are
`length 2`, `stress 2 P`, `final P t`, `rime P eɪ t`, `rime 2 P eɪ t`,
`syllable P t eɪ t` and `syllable 2 P t eɪ t`. The `2` keys separate two-syllable
roots from longer ones (`3+`). Monosyllables do not have them.
Use the sounds from the configured phonemes. Missing rows leave the
previous estimate unchanged.

Use `onlyContexts` to restrict a table to a nonempty list of `rime` and
`syllable` keys present in its counts. Broader rows still smooth the estimate for matching
roots. Other roots keep their suffix and have no inflection trace.
Omit the list to let any context contribute.

For a key listed in `onlyContexts`, setting its `oddsByRime` or
`oddsBySyllable` multiplier to zero forces the alternative for all
participating suffixes. This takes precedence over smoothing, and a zero
rime takes precedence over any syllable multiplier. The trace reports
`fitted: 0` and a switch probability of one for a planned target or zero
for the alternative. A zero observation count alone still allows exceptions.

## Choice and trace

1. The planner draws the usual template and affixes. For a participating
   suffix, it takes one extra roll from `plan_morphology` and reuses it on
   every attempt. Each word still uses two caller draws.
2. During `preview_morphology`, the existing host checks run first. A suffix
   redrawn by a host check keeps that outcome. The fitted choice applies
   only when the original suffix and all its competitors fit. All members
   must be distinct, positive-weight, stress-neutral suffixes. With
   `skipIfIncomplete: true`, as in English, removing a competitor or
   setting its weight to zero disables the choice for that group.
   By default a missing or zero-weight competitor is a configuration error.
3. Start with the target group's share of the competing weight. Update it
   in order by root length (five or more pooled), length and final stress,
   last sound, rime, rime by length, then whole final syllable. The example sets
   `separateStress: true`. In the trace, `M` means a monosyllable. For longer
   roots, `P`, `S` and `U` mean primary, secondary and unstressed respectively.
   The generator reads the lexical root before attachment. Tables that omit the flag or
   set it to false still pool both stresses under `S`. Each update blends the two
   observed counts with 32 observations at the preceding probability.
4. Apply one calibrated odds multiplier. Use the whole final syllable
   if the table has a multiplier for it. Otherwise use the rime (the last
   vowel and its coda, grouped by stress) or the final sound.
   The multipliers never stack. If the estimate
   falls from `p` to `q`, move a planned target to the alternative with
   probability `(p - q) / p`. If it rises, move the alternative to a target
   with probability `(q - p) / (1 - p)`. Call this probability `groupSwitch`.
5. A `transferByFinal` entry moves a fraction of one target's weight to
   another. For an incoming alternative, rescale the roll within the switched
   interval to pick a target by the adjusted weights. For an existing
   target, only the portion of the roll that stayed in the group can
   transfer. The chance of changing a planned donor suffix is
   `groupSwitch + (1 - groupSwitch) × fraction`. Without an entry the
   configured relative frequencies apply. This uses the same roll.
6. The selected suffix goes through the existing boundary repairs, allomorph
   selection and spelling. These can change the winning attempt.
   `trace.morphology.inflection` records the planned and selected spellings,
   supported contexts, prior, fitted probability, switch probability and roll
   for that attempt. Its optional `calibration` field gives the context and
   multiplier actually used. Its optional `transfer` field records the final
   sound context, source and destination suffixes, fraction and `groupSwitch`,
   even when the planned suffix stays. `trace.morphology.suffix` names the selected suffix.
   Read `realization` for the form actually attached.
