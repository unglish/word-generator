# Affixes and the root beside them

What the generator does where a prefix or suffix meets the root. The settings are fields
of `Affix` in `src/config/language.ts`, and English sets them in
`src/config/english-suffixes.ts`.

## Which roots take an affix

English rarely puts *-ous* or *-ity* on a root that ends in an open vowel. `hostCondition`
says so. It lists conditions on the root syllable beside the affix, and the root has to
meet one of them:

```ts
import type { SyllableCondition } from "@unglish/word-generator/core";

// A closed syllable, or one that ends in "er".
const hostCondition: readonly SyllableCondition[] = [{ coda: {} }, { nucleus: { sounds: ["ɚ"] } }];
```

The affixes are drawn before the root. If the root can't host one, another is drawn by
`frequency` from those that it can host. Affixes with the same `hostGroup` come first. If
none fits, the planned one stays. `trace.morphology.hostRedraws` records it. A suffix then
goes through the [fitted choice](fitted-suffixes.md).

English uses a group for *-tion*. Bare *-tion* follows "k" or "p" (*action*, *option*),
and bare *-sion* follows "n" or "l" (*tension*). Other roots get *-ation*, *-ition* or
*-ution*, which bring a vowel of their own.

## Forms of an affix

An affix can have other forms in `allomorphs`, as *in-* has *im-* before a "b" or "p", and
*-s* has *-es* after a hiss. Each form can name the root sound beside it (`neighbor`), the
root syllable beside it (`syllable`), or both. **The first form that fits wins**, so list
the special ones first. If none fits, the affix keeps its own spelling and sounds.

If the suffix moves the root's stress, the form is chosen again for the new stress. That is
how *documentary* gets the ending of *binary* and *military* keeps a full vowel.

The chosen form shows in `trace.morphology.parts`, while `prefix` and `suffix` there keep
the affix's own name.

## Stress

`stressEffect` says what a suffix does to the stress of the word:

| Kind | Effect | Example |
| --- | --- | --- |
| `none` | Nothing | *walking* |
| `attract-preceding` | Stresses the syllable before the suffix. With `skipLight`, passes over a light one. | *parental*, but *personal* |
| `pull-distant` | The same, but only if the main stress is more than `beyond` syllables away | *documentary*, but *momentary* |
| `primary` | Stresses the affix. With `clearBefore`, the syllable before it loses its stress. | *-ation* |
| `secondary` | Gives the affix a secondary stress | *re-* |

A syllable is heavy if its vowel is in `longVowels`, or if two consonants stand between it
and the next vowel. A vowel in `rhoticVowels` counts as one of those consonants.

## Two vowels that meet

*Show* and *-ing* keep both vowels: "SHOH-ing". The generator puts nothing between a root
and its affix. Inside a root, `hiatusPolicy.fallbackBridgeOnsets` can part two vowels that
the plan did not put together.

Before some suffixes, a weak "uh" or an open "ah" at the end of a root changes instead.
`openFinalNucleusReplacements` lists the vowels it can become, each with its weight and any
consonants that come with it. So *sofa* and *-ing* would give something like *sofering*. English uses it on
*-ed*, *-er*, *-est*, *-ery*, *-ing* and *-able*.

## Changes to the root

`soundRules` change the root's last sound (`target: "edge"`) or the vowel of its last
syllable (`target: "nucleus"`), and its spelling with it: *opaque*, *opacity*. A change that
would break the language's own clusters does not happen.

`boundaryTransforms` change only the spelling: *happy*, *happiness*. They apply in order.
`blockedBy` names earlier ones that rule a transform out. `finalE` limits one to roots whose
last written e is silent, softens a c or g, spells the vowel, or belongs to an *-re*.
`src/core/morphology/suffix-words.test.ts` lists what should come out.
