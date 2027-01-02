# Design: shared rules for suffixes

Written for the engine before 0.6.0; names and files have changed since.

Status: **built, except -ive in step 5.** Written 2026-12-22.

## The problem

Each suffix in the English config used to carry its own copy of every rule.

- **Copies drift.** English had 22 spelling rules for the join, listed 157 times
  across 28 suffixes. #672 is a bug this caused: -ist, -ism, -ian and -ial have a
  different silent-e rule from -ive and -ity.
- **Stress could not look at the root.** An affix picks one of five `stressEffect`
  values, so -al treated *personal* and *parental* the same.
- **Sound changes belonged to one suffix.** "k" became "s" before -ity, but not
  before -ize, -ism or -ist (*criticize*).

## What is built

Rules have names and are written once. A suffix joins a **family** and inherits
its settings. It can replace any of them. The rules are in
`src/config/english-suffixes.ts`.

```ts
const suffixFamilies = (variety) => ({
  native: { stressEffect: "none", spelling: [/* rule names */] },
  latin:  { stressEffect: "attract-preceding", hostCondition: [/* a final consonant or "er" */], spelling: [/* rule names */] },
});

{ family: "native", written: "ing", /* sounds, syllables */ }
{ family: "latin",  written: "ize", stressEffect: "none", /* ... */ }
{ family: "latin",  written: "ity", sounds: ["soften-k", "shorten-igh", /* ... */], /* ... */ }
```

- **Spelling rules** apply in the order they are written. A rule can say which
  affixes a family passes it to: y-to-i goes to every suffix that doesn't start
  with "i". A suffix can name its exact rules instead, with `spelling`, or leave
  some out, with `withoutSpelling`.
- **Stress** can depend on the root. `skipLightSyllable` lists the language's long
  vowels. With it, -al and -ous pass over a light last syllable, which then loses
  any stress (*personal*), and stress a heavy one (*parental*). A root already
  stressed on its last syllable stays that way (*referral*). -ary and -ory keep
  the root's stress unless it is three or more syllables back
  (`pullDistantStress`), and then place it the same way (*documentary*).
- **Sound rules** are named too. A rule can ask for a kind of root syllable: any
  "k" softens before -ity (*opacity*), but only a weak "-ic" does before -ize,
  -ism and -ist (*criticize*, but *monarchist*).
- **`expandAffixes`** in `src/config/affix-families.ts` turns families into the
  plain affixes the engine already reads. The engine, custom configs and corpus
  tools don't know about families, and there is no cost per word.

Prefixes keep their own entries. They have no rules to share.

## What English needs next

I tested stress rules on ordinary words in the CMU dictionary. "Same words" are
those whose base word is also in the list, with two or more syllables.

| Suffix | Rule | English words it gets right | Alternative, same words |
|---|---|---|---|
| -al | weight | 92% of 581 | weight 92%, keep 78% (264 words) |
| -ous | weight | 89% of 304 | weight 99%, keep 56% (77 words) |
| -ary | weight | 90% of 120 | weight 86%, keep 80% (51 words) |
| -ize, -ism, -ist | keep | 97%, 95%, 94% | weight 71%, 62%, 72% |
| -ity, -tion, -sion | before | 98% each | |
| -ial, -ian | before | 99%, 100% | |
| -ive | see below | weight 75% of 280 | weight 67%, keep 76% (129 words) |
| -ory | see below | weight 78% of 83 | weight 69%, keep 69% (35 words) |

"Weight" stresses the syllable before the suffix if it has a long vowel or is
closed, otherwise the one before that. Two refinements, counting "er" plus a
consonant as closed and keeping a root's own final stress, raise -al from 92% to
97% on the same 264 words. -ous has too few such words to judge. "Keep" is today's
`none`. "Before" is today's `attract-preceding`.

- **-ary and -ory rarely follow a distant stress.** With roots of three or more
  syllables, stress is three or more back in 2 of 58 -ary words and none of 13
  -ory words. Words in -atory are the exception (14 of 35, *regulatory*).
  "Keep, but pull a distant stress" gets 92% of the 51 -ary pairs right, against
  80% for keep and 82% for weight.
- **-ive needs the right roots first.** It follows "t" or "s" in 279 of 280
  English words. Leaving out -ative, a light syllable ending in "t" puts stress
  one further back (26 of 26, *positive*) and one ending in "s" takes it (20 of
  20, *aggressive*). Only 29% of generated -ive roots end in "t" or "s", so a
  stress rule would mostly act on words with no English model.
- **"k" to "s" is shared.** It happens before -ity, -ize, -ism and -ist in 29 of
  31 words. Before -ize, -ism and -ist, those roots all end in a weak "-ic". It
  does not happen before -al (*musical*, 0 of 72) or native endings (*panicking*).
- **Vowel shortening belongs to -ity.** *Divine/divinity*, *serene/serenity*,
  *sane/sanity*. "oo" stays long (*community*). -al, -ive, -ize and -ist keep
  long vowels.

## Steps

Each is its own pull request.

1. **Move English suffixes to named rules and families.** Done, with no change to
   the English config the engine reads.
2. **-al and -ous use the weight rule.** Done. Changes 538 words per 200,000.
   Roots in a weak "-le" take "-ul-" (*fable*, *fabulous*).
3. **Share "k" to "s"** with -ize, -ism and -ist, and spell it with "c". Done.
   Changes 59 words per 200,000: 40 in -ity and 19 in the others.
4. **-ity shortens "ee", "ay" and "oh"** as well as "igh", and writes them with one
   letter (*vain*, *vanity*). Done. Changes 129 words per 200,000. The rule also
   covers a long vowel that stress repair puts there.
5. **-ary and -ory pull a distant stress** (#631). Done. Changes 31 words per
   200,000. -ive waits until it joins roots ending in "t" or "s" (#658).

## Other varieties

**British English** was the check for this design (#555). It adds four spelling
rules and no second copy of the shared ones. Two double an "l" (*travelling* and
*marvellous*, but *finalist*), one drops the "u" of "-our" (*humorous*), and one
writes a single "l" (*skilful*). Each names the suffixes it goes before, in
`suffixSpelling` in `src/config/british-english.ts`. `englishVariety` in
`src/config/english-variety.ts` builds the config of any variety from its own
vowels, rules and dictionary counts.

**Other languages are out of scope.** Each needs its own sound-pattern and
spelling tables (`fittedRoots` and `fittedSpellings`), so morphology is not what
stands in the way. A short trial of Turkish endings on the current joining code
got vowel matching and stacking right. It lacked a shared "p" to "b" rule
(*kitabım*) and left old stresses behind.

Which suffix goes with which root is a separate question (#658). -ize stress that
sits too close belongs there: -ize already keeps the root's stress, but lands on
too many one-syllable roots (34%, English 3%).

## Evidence and limits

- English counts come from 45,904 ordinary CMU spellings. Bases were found by
  spelling, so a few pairs are false. Some samples are small.
- "ee" and "oo" count as heavy unless a vowel follows directly.
- The British rules were checked against the British spellings in VarCon.
