# Fitted suffixes

Default English chooses each suffix by the root it attaches to. A two-syllable
root in -y like *happy* takes -er, -est and -ness about as often as dictionary
roots do, and a root like *activate* takes -ed or -ing about as often as they
do. `morphology.fittedSuffixes` holds the counts.

Set `fittedSuffixes: undefined` when copying `englishConfig.morphology` to draw
every suffix from its configured frequency alone. Do the same before setting
[`fittedInflections`](fitted-inflections.md), an older choice that can only
exchange -ed or -ing with -s. A config can use one of the two.

## How it chooses

1. Draw the suffix from the configured frequencies, and redraw it if its
   `hostCondition` rejects the root, as before.
2. Look up how much more or less often than average roots like this one take
   each suffix. The rows go from broad to specific: root length, length and
   final stress, last sound, rime (the last vowel and any consonants after it),
   rime by length, then last syllable by length. Each row borrows
   `priorPerSuffix` forms from the one before for every different suffix it
   holds, so an ending that takes few suffixes relies on its own counts.
3. Multiply each suffix's `frequency` by that factor and by its `balance`, among
   the suffixes the root can host. Generated roots are not quite the dictionary's,
   so without `balance` -s came out too common and -ed and -ing too rare.
   `never` lists suffixes an ending rules out.
4. Keep the drawn suffix unless the root takes it less often than it was drawn.
   Move only that excess to the suffixes that fall short.

A suffix without a total keeps its configured weight. The choice reads sounds
and stress, never parts of speech. It does not change the root, prefix or
template. `trace.morphology.suffixChoice` records the planned and selected
suffix, the rows used, and the planned suffix's share before and after.

## The English table

With the tag `archive/pr-568` available locally, `npm run fit:suffixes` rebuilds
[the table](../src/config/data/american/fitted-suffixes-v1.json) from the 20,778
suffixed forms behind the [inflection reference](inflection-reference.md). Every
suffix count must match the
[lexicon reference](../src/config/data/american/lexicon-reference.ts).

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

`balance` is built along with [second suffixes](second-suffixes.md), which
follow the suffix chosen here.

## Root lengths depend on it

[Root lengths](cmu-root-reference.md#fit-and-gates) are solved so that finished
words match the lengths of ordinary English words under this suffix choice. Each
suffix adds its own number of syllables, so solve them again after changing the
table or the suffix frequencies.
