# Fitted roots and stress

English draws a root's stress before its sounds, and then draws each sound to suit the
stress. Both come from counts of dictionary roots: `root.fittedStress` and
`root.fittedRoots`. The engine is `joint-rime-onset`. A language without such counts uses
the [`phonotactics` engine](../README.md#two-ways-to-draw-roots) and a fixed stress rule.

## Stress

First the engine plans how many consonants open and close each syllable. Then it draws one
stress pattern for the whole root, such as `UPU` for a root with its main stress in the
middle (`P` primary, `S` secondary, `U` unstressed). A pattern's weight is

```
roots with the pattern × share(level 1, syllable 1) × … × share(level n, syllable n)
share(level, syllable) = (same + 0.5) / (all + 1)
```

`all` counts the dictionary's syllables with this level in this position: first, last or
between. `same` is the part of them that ends as the plan has this syllable end: with a
consonant, with a vowel before a consonant, or with a vowel before a vowel. A root of one
syllable has main stress and draws nothing.

`trace.stress` gives the pattern and its chance among all the patterns.

After the sounds are drawn, `phonology.stressBans` still applies. English lets no stress
fall on "uh", and no secondary stress on "er". A main-stressed vowel that can't carry it is
replaced. A banned secondary stress is dropped.

To let "er" carry secondary stress:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  phonology: { ...englishConfig.phonology, stressBans: { primaryBan: ["ə"], secondaryBan: ["ə"] } },
});
```

## Sounds

Each syllable is drawn from left to right: the onset for the sound before it, the vowel for
the onset, and the coda from the rimes that start with the vowel. Counts at the exact place
come first, and broader ones help where those are few. Everything below is a correction to
that, because one draw alone forgets something that English keeps.

| Without it | The correction | Table |
| --- | --- | --- |
| A stressed syllable takes weak vowels | The vowel's share at this stress and ending | `nuclei` |
| Long vowels end up before two consonants, as in *ostrutz* | How often the vowel takes one consonant, or more | `rimeByPosStress` |
| Short words end like long ones, in "ayt" and "eyez" | Last rimes by root length: two, three, or four syllables and more | `finalRimesByLength` |
| "kw" takes vowels like any "w" | The vowels of the whole onset | `onsetVowels` |
| "ee-ee" is as common as "ee-uh" | The second of two vowels by the first | `vowelPairs` |
| Weak last syllables open like strong ones | How often each consonant opens a weak last syllable, and what comes before it, as in *station* | `finalSingleOnsets`, `finalOnsetsByContext` |
| *-shun* is no more likely than *-shup* | The last consonant by the first, around "uh" | `finalSchwaCodas` |

The code is in `src/core/engines/`: `fitted-onsets.ts`, `fitted-vowels.ts` and
`fitted-rimes.ts`. The constants there say how strongly few counts lean on broader ones.
Dictionary roots held out of the fit chose most of them.

Corrections keep as many seeds as they can on the sound they had.

### The end of a long root

Long English words share their endings, like *-ation* and *-ology*. Drawn one sound at a
time, a root seldom arrives at one. So roots of three syllables or more usually take
everything from the last vowel but one as a single piece, from `rootEndings`. Each context
(root length, stress and planned clusters) keeps a share for endings that it never saw.
Those are drawn sound by sound, and so is an ending that would repeat a sound too much. The
code is in `root-endings.ts`, and the trace records a `rootEnding`.

## The tables

```sh
npm run fit:stress-table    # fitted-stress-v1.json
npm run fit:engine-tables   # e2-engine-tables-v2.json
```

Both need the tag `archive/pr-568`, which holds the roots, and write to
`src/config/data/american/`, or to `--out-dir`. Two runs on one commit give the same bytes.
Run them again when the roots or the rules that leave roots out change.
`src/core/fitted-stress-data.ts` and `src/core/engines/fitted-data.ts` describe the format.

Each root has one vote. The stress table comes from 17,009 of the 20,848
[aligned roots](cmu-writer-alignment.md):

| Left out | Roots | Why |
| --- | ---: | --- |
| [Misread roots](fitted-writer.md#roots-left-out) | 97 | They are left out of the spelling tables too |
| One syllable | 3,515 | They have one pattern |
| No main stress | 9 | The dictionary marks none, as for *tonsil* |
| Several main stresses | 218 | A generated root always has one |

## Known limit

Stress is planned before the vowel. Where the onset leaves few vowels, one can land on a
level that it seldom has in English.
