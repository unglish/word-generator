# The stages of a word

How a word is made, in order, and which file does each step. `src/core/generate.ts` runs
them all.

## Plan

1. **Size.** Draw how many sounds and syllables the root has (`root-lengths.ts`).
2. **Affixes.** Draw the template, prefix and suffix from how common they are
   (`morphology/plan.ts`).
3. **Edges.** With a dictionary's counts, draw the first onset's length, the last coda's
   length and which vowels touch (`engines/joint-rime-onset.ts`).

These hold for every root that is tried for the word.

## Find a root

A root engine draws a root for the plan, up to 20 times, until one has the planned number
of sounds. There are two engines, and the config picks one:

- `engines/joint-rime-onset.ts` draws from a dictionary's counts.
- `engines/phonotactics.ts` draws from the inventory's weights and the rules alone.

Both give back a finished root: sounds, joins, repairs and stress. They see the plan, the
root section of the config and the language's sounds and rules (`phonology.ts`). They know
nothing of spelling.

| Stage in the trace | What it does | File |
| --- | --- | --- |
| `engineDraws` | Plans each syllable's consonants and draws the sounds | `shape-planner.ts`, `engines/` |
| `generateSyllables` | Settles the joins: shortens codas, and parts vowels that should not touch | `syllable-joins.ts` |
| `repairClusters` | Drops sounds that `boundaryRules` and `medialOnsetDrops` ban | `syllable-joins.ts` |
| `applyStress` | Puts on the planned stress | `root-engine.ts` |
| `repairStressedNuclei` | Replaces a stressed vowel that can't carry stress | `nucleus-repair.ts` |
| `repairNucleusWordPositions` | Replaces vowels that the changes left in the wrong place | `nucleus-repair.ts` |
| `alternateUnstressedRootNuclei` | Gives a weak last syllable its usual vowel, as `unstressedFinalNuclei` says | `nucleus-repair.ts` |
| `alternateMedialOnset` | Swaps an onset after certain codas, as in *function* | `syllable-joins.ts` |

The `phonotactics` engine draws only sounds that fit, so it has no `repairClusters` or
`alternateMedialOnset`. A language without `unstressedFinalNuclei` has no
`alternateUnstressedRootNuclei`.

A new engine belongs in `engines/` and needs a case in `createRuntime`. It can't be plugged
in from outside the package.

## Attach the affixes

| Stage in the trace | What it does | File |
| --- | --- | --- |
| `assembleMorphology` | Fits the affixes to the root and joins them by sound, with their stress | `affixed-word.ts`, `morphology/attach.ts` |
| `repairFinalStressedNuclei` | Replaces a vowel that can't carry its new stress. Runs again after a second suffix. | `nucleus-repair.ts` |

If no vowel fits, the search starts again with another root. Bare words skip both stages.

## Spell it

The writer gives every sound of the root its letters (`writers/`). Then the affixes' own
spellings go on, with the changes that each join makes (`morphology/spell-join.ts`).
Direct spelling writes the whole word by its sounds instead. Spelling has no entry in
`stages`, because it changes no sound. Its choices are in `graphemeSelections`.

## Say it

`generatePronunciation` adds puffs of air, weakens vowels and drops sounds such as the
British "r" (`pronounce.ts`). It works on a copy. `word.lexical` keeps
[the sounds before it](lexical-realization.md).
