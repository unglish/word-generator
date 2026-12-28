# Second suffixes

American English words can take one suffix on another, as in *painters*,
*organized* and *carefully*. About 4% of ordinary words do.
`morphology.secondSuffixes` holds how often each suffix takes a second one:

```ts
secondSuffixes: {
  er: { s: 0.35, ed: 0.03 }, // painters, lettered
}
```

Set it to `undefined` when copying `englishConfig.morphology` to give every word
at most one suffix. A second suffix that `suffixes` does not have is never added.

## How it works

1. The word gets its first suffix as before.
2. One draw from the `plan_second_suffix` stream decides whether a second suffix
   follows, and which. It is skipped if the word's last syllable breaks its
   `hostCondition`.
3. The second suffix joins the finished word by the same sound and spelling rules
   as the first, as if the word were its root: *realize* + *-ed* is *realized*, and
   *reality* + *-s* is *realities*. When the two share a consonant, one is heard,
   as in *finally*.
4. The generator checks stress again after the second suffix. It replaces a
   vowel that cannot take its new primary stress and clears secondary stress
   from vowels that cannot carry it. For example, adding *-ity* to *-al* can
   move primary stress onto *-al*. A previously stressed /ɚ/ in the English
   root then loses its stress.

`stressedNucleus` on a suffix is its vowel once a second suffix stresses it, as
in *nation-al* and *nation-AL-ity*. `trace.morphology.secondSuffix` names the
second suffix.

British English has none yet, because its tables have no counts for them.

## The English table

With the tag `archive/pr-568` available locally, `npm run fit:stacked-suffixes`
rebuilds [the table](../src/config/data/american/stacked-suffixes-v1.json). It
takes a few minutes.

- `pairs` counts the ordinary words that the
  [root reference](cmu-root-reference.md) leaves out and that are one of its
  suffixed forms plus one more suffix, by both suffixes. Pairs with fewer than 3
  words are left out, and so are first suffixes with fewer than 20 forms.
- `rootSyllables` counts the same 1,854 words by the length of their roots, so
  that enough roots of each length take a suffix.
- `balance` multiplies the weight of each first suffix in the
  [fitted choice](fitted-suffixes.md), so that words use it as often as the
  dictionary does.

The balance depends on the root lengths, and the
[root lengths](cmu-root-reference.md#fit-and-gates) depend on this table. After a
change, rebuild the table, solve the lengths, and repeat until neither moves.
