# Fitted suffixes

English chooses each suffix to suit its root. *Happy* often takes -er, -est and -ness, and
*activate* takes -ed or -ing. *Ceiling*, *native* and *artist* take neither of those two.
`morphology.fittedSuffixes` holds the counts. Leave it out to draw each suffix by its
`frequency` alone.

## How it chooses

1. Draw a suffix by its `frequency`, before there is a root. If the root can't host it,
   draw [another](morphological-hiatus.md#which-roots-take-an-affix).
2. Look up how much more or less often than average such roots take each suffix. The rows go
   from broad to narrow: the root's length, its last stress, its last sound, its last vowel
   and coda, and its last syllable. Each row leans on the one before it, more so if it has
   many different suffixes (`priorPerSuffix`).
3. Multiply each suffix's `frequency` by that, and by its `balance`. Generated roots are not
   quite the dictionary's, and without `balance` -s came out too common. `never` lists the
   suffixes that an ending rules out.
4. Keep the drawn suffix, unless the root takes it less often than it was drawn. Move only
   that excess to the suffixes that fall short. Most words keep their suffix this way.

A suffix that the table lacks keeps its weight. The choice reads sounds and stress, never
parts of speech. The trace records it in `morphology.suffixChoice`, with the planned
suffix's share before and after.

## The English table

`npm run fit:suffixes` builds the
[table](../src/config/data/american/fitted-suffixes-v1.json) from 20,778 suffixed words of
the [dictionary roots](cmu-root-reference.md). It needs the tag `archive/pr-568`.

- A row needs 3 words, or 20 for a whole syllable.
- An ending with 20 words or more and no -ed or -ing rules both out. About 2% of words
  held out of the fit break that.
- Suffixes with fewer than 20 words (-tion, -sion, -ery, -ial and -ian) are not in it.

The command prints how well the table predicts words that it did not see, in bits for each
word. Lower is better. It gives 2.21 with the table and 2.54 without.

`balance` is fitted together with [second suffixes](second-suffixes.md).

## Root lengths depend on it

`rootLengths` is solved so that finished words are as long as ordinary English words. Each
suffix adds its own syllables, so solve the lengths again after a change to the suffixes
([how](cmu-root-reference.md#fit-and-gates)).
