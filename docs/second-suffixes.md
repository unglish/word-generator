# Second suffixes

American English words can take one suffix on another, as in *painters*, *organized* and
*carefully*. About 4% of ordinary words do. `morphology.secondSuffixes` holds the chance of
each second suffix after each first one:

```ts
const secondSuffixes = {
  er: { s: 0.35, ed: 0.03 }, // painters, lettered
};
```

Leave it out to give every word one suffix at most. A name that `suffixes` does not have is
never added.

## How it works

1. The word gets its first suffix.
2. One random number decides whether a second follows, and which. If the word's last
   syllable can't host it, none does.
3. The second suffix joins the whole word by the same rules as the first: *realize* becomes
   *realized*, and *reality* becomes *realities*. Where both have the same consonant, one is
   said, as in *finally*.
4. Stress is checked again. Adding *-ity* to *-al* can move the main stress onto *-al*, which
   then takes the vowel in its `stressedNucleus`: *national*, *nationality*.

`trace.morphology.secondSuffix` names it. British English has none yet, because its tables
have no counts for them.

## The English table

`npm run fit:stacked-suffixes` builds the
[table](../src/config/data/american/stacked-suffixes-v1.json). It needs the tag
`archive/pr-568` and takes a few minutes, because it makes 800,000 words.

- `pairs` counts ordinary words that are a suffixed word and one more suffix. It leaves out
  pairs with fewer than 3 words, and first suffixes with fewer than 20.
- `rootSyllables` counts the same 1,854 words by the length of their roots, so that enough
  roots of each length take a suffix.
- `balance` corrects the [first suffix](fitted-suffixes.md), so that words use each as often
  as the dictionary does.

The balance depends on the [root lengths](cmu-root-reference.md#fit-and-gates), and they
depend on this table. After a change, rebuild the table and solve the lengths in turn until
neither moves.
