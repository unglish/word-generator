# Fitted suffixes

Set `morphology.fittedSuffixes` to choose each suffix by the root it attaches
to. A two-syllable root in -y like *happy* then takes -er, -est and -ness about
as often as dictionary roots do. Without it the generator draws the suffix
before it has a root. The setting is optional and default English does not use
it. It replaces [`fittedInflections`](fitted-inflections.md), which can only
exchange -ed or -ing with -s, so set that to `undefined`.

```ts
import { createGenerator, englishConfig } from "./src/index.js";
import fittedSuffixes from "./evaluation/corpus/english-suffixes-v1.json" with { type: "json" };

const generator = createGenerator({
  ...englishConfig,
  morphology: { ...englishConfig.morphology!, fittedInflections: undefined, fittedSuffixes },
});
```

## How it chooses

1. Draw the suffix from the configured frequencies, and redraw it if its
   `hostCondition` rejects the root, as before.
2. Look up how much more or less often than average roots like this one take
   each suffix. The rows go from broad to specific: root length, length and
   final stress, last sound, rime (the last vowel and any consonants after it),
   rime by length, then last syllable by length. Each row borrows
   `priorPerSuffix` forms from the one before for every different suffix it
   holds, so an ending that takes few suffixes relies on its own counts.
3. Multiply each suffix's `frequency` by that factor, among the suffixes the
   root can host.
   `never` lists suffixes an ending rules out.
4. Keep the drawn suffix unless the root takes it less often than it was drawn.
   Move only that excess to the suffixes that fall short.

A suffix without a total keeps its configured weight. The choice reads sounds
and stress, never parts of speech. It does not change the root, prefix or
template. `trace.morphology.suffixChoice` records the planned and selected
suffix, the rows used, and the planned suffix's share before and after.

## The English table

With the tag `archive/pr-568` available locally, `npm run fit:suffixes` rebuilds
[the table](../evaluation/corpus/english-suffixes-v1.json) from the 20,778
suffixed forms behind the [inflection reference](inflection-reference.md). Every
suffix count must match the
[lexicon reference](../src/config/lexicon-reference.ts).

- Rows with fewer than 3 forms are left out, or 20 for a whole syllable.
- A rime or syllable with at least 20 forms and no -ed or -ing rules both out.
  This covers roots like *ceiling*, *native*, *artist* and *pyramid*. About 2% of
  held-out forms with such endings break the rule.
- Short and long roots have separate rows because they behave differently: 31% of
  suffixed forms take -ed or -ing after two-syllable roots like *caution*, and 4%
  after longer ones like *celebration*.
- Suffixes with fewer than 20 forms (-tion, -sion, -ery, -ial and -ian) are left
  out, so they keep their usual weight.

The command prints held-out scores in bits per suffixed form, over five folds
that keep each pronunciation together. Lower is better: 2.54 with no context and
2.21 with the table.

## Before it becomes the default

[Root lengths](cmu-root-reference.md#lexicon-stage-references-phase-2) are set so
that finished words match the dictionary's lengths under the current suffix
choice. This setting changes how many syllables suffixes add, so turning it on
alone makes too many two-syllable words. Solve the root lengths again with
`evaluation/corpus/sample-stage-transitions.ts` and `stage-reference.py` first.
