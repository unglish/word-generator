# Dictionary form and spoken form

A word keeps two sets of sounds. `word.lexical` is the form a dictionary would give.
`word.syllables` and `word.pronunciation` are what a speaker says.

```ts
import { generateWord } from "@unglish/word-generator";

const word = generateWord({ seed: 42 });
word.lexical?.root;      // the bare root
word.lexical?.syllables; // the root with its affixes
word.syllables;          // the same, as it is said
```

The root starts at syllable `lexical.rootSyllableStart` of both. The three lists share no
objects, so you can change one without the others. `lexical` is optional in the `Word`
type for callers who build their own words. The generator always sets it.

## What differs

`generatePronunciation` makes the spoken form from a copy, in this order:

1. **Puffs of air.** A voiceless stop that starts a syllable gets one with the chance that
   `pronunciation.aspiration` gives for its place. The first that applies counts: after an
   "s", at the start of the word, before a stressed vowel, after a stressed syllable, or
   anywhere else. The phoneme gets `aspirated: true`, and its `sound` stays the same.
2. **Weak vowels.** An unstressed vowel can change as `vowelReduction.rules` say, unless the
   coda starts with a sound in `keepBefore`. The chance is the rule's `probability` times
   the multiplier for its place. At the end of the root or the word, `finalProbability`
   takes its place. A tense vowel changes only there. A change that would put one vowel in
   three root syllables in a row is a fifth as likely. Words of one syllable keep their vowel.
3. **Dropped sounds.** `prevocalicOnly` lists sounds that are said at the end of a syllable
   only when a vowel follows, like the "r" of a British *car* and *starry*.

Leave any of these out of `pronunciation` and nothing changes.

## Which form the spelling reads

The dictionary form. So a weak vowel keeps its letter, and a British *car* keeps its "r".
Fitted spelling writes the bare root with the root's own stress, and then the affixes go
on. A root is therefore spelled the same with any affix, except for the changes that the
join makes.

There is one exception. When an affix stresses a root vowel that can't carry it, such as
"uh", the generator replaces the vowel in the root too, and the root is spelled with the
new vowel and its stress.

## Stress

Every root of one syllable carries main stress inside, and its IPA leaves the mark out. In
a language with `root.stress: "none"`, nothing has stress, whatever its affixes say.
