# Vowels and the consonants around them

`phonology.codaConstraints` says which vowels and consonants a root never puts together.
The engines, the repairs and the checks all read it. Affixes are free of it, so *over-* can
stand before an "r".

| Setting | Bans |
| --- | --- |
| `bannedNucleusCodaCombinations` | These consonants anywhere in the coda of these vowels. With `followingOnset`, only right after the vowel, in its coda or in the next syllable. |
| `bannedOnsetRimeCombinations` | These vowels or coda sounds after an onset that ends in one of these sounds |
| `wholeOnsetRimes` | Every vowel but these after these whole onsets, and these coda sounds |
| `allowedFinal` | Every other sound at the end of a root |
| `voicingAgreement` | A coda that mixes voiced and voiceless stops, fricatives or affricates |
| `homorganicNasalStop` | A nasal before a stop that is made elsewhere in the mouth |

What English does with them, in `src/config/english-roots.ts` and `english.ts`:

- "ng" follows only short vowels: *bang*, *sing*, *song*.
- The vowel of *book* never stands before an "n" or "m" in its own syllable. *Woman* is fine.
- "er" never stands right before an "r". The two sounds are one there: *furry*.
- A consonant and "y" take only the vowels of *cute*, *cure* and *document*.
- "gw" follows only an "ng", as in *language* and *penguin*.

A `wholeOnsetRimes` entry needs a vowel that can carry stress before every coda sound it
allows, or the generator can get stuck. `src/core/sound-sequences.test.ts` checks that for
English, and lists real words that the rules must allow.

## When a vowel has to go

A stress, an affix or a dropped consonant can leave a vowel where it may not stand. The
generator then draws another that fits everything around it. With a dictionary's counts, it
prefers the vowels that some root has before the same coda. `trace.repairs` names what
happened:

| Rule | The old vowel |
| --- | --- |
| `repairStressedNuclei` | could not carry the root's main stress |
| `repairFinalStressedNuclei` | could not carry the stress an affix gave it |
| `repairNucleusWordPositions` | may not stand at that edge of the word |
| `repairNucleusRime` | did not go with the consonants beside it |

If nothing fits, the word starts again with another root.
