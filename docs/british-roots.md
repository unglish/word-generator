# British roots

The British tables count the same 20,851 dictionary roots as the American ones,
with British spellings and British sounds. Britfone, an open British dictionary,
has 7,967 of them. The other 12,884 are read from their American sounds, using
what Britfone shows about similar words.

## Rebuild the tables

You need the tag `archive/pr-568`, which holds the American roots, and two files:

| File | Get it from | Licence |
| --- | --- | --- |
| `britfone.main.3.0.1.csv` | [JoseLlarena/Britfone](https://github.com/JoseLlarena/Britfone/tree/1062be14adc96c358f2087ac5449d72130c7a6f4) | [MIT](../data/british/BRITFONE-LICENSE.txt) |
| `varcon/varcon.txt` | [en-wl/wordlist](https://github.com/en-wl/wordlist/tree/5ef55f9c42730ebe4394a78b77855468a6f15dd2/varcon) | [Free to use with its notice](../data/british/VARCON-LICENSE.txt) |

```sh
npm run fit:british -- --britfone britfone.main.3.0.1.csv --varcon varcon.txt
```

The command takes about three minutes and overwrites the seven files in
`src/config/data/british/`. Two runs give the same bytes. It stops if either file
differs from the pins in `evaluation/corpus/british-sources.ts`. Add
`--roots-out roots.jsonl` to see each root's spelling and sounds, and whether
Britfone had it.

Britfone's README says that it started from CMUdict, and that its British
pronunciations come from Wiktionary, Wikipedia, and the Collins, Oxford,
Cambridge and MacMillan dictionaries.

## How a root becomes British

1. **Spelling.** VarCon pairs American spellings with British ones. A root
   changes only when the word changes in every sense, so *color* becomes *colour*
   and *program* stays. *Among* stays too, because VarCon marks it as equal to
   *amongst* in Britain. Senses that it marks as rare, such as *gray* the unit of
   radiation, do not count. 399 roots change.
2. **Sounds, when Britfone has the word.** Britfone writes what a speaker says,
   so its *star* has no "r". The generator needs the dictionary form, with the
   "r" that comes back in *starring*. Matching each entry to its American
   pronunciation shows where the "r" goes. A word with a strong and a weak form,
   such as *just*, gets the strong one.
3. **Sounds, when Britfone lacks the word.** 7,941 matched words show how each
   American sound corresponds to British ones, given its letters and its
   neighbours. *Lot* and *start* share a vowel in American English, and what
   follows it tells the British vowels apart. These roots keep their American
   stress, except on a vowel that Britain weakens to "uh", such as the "o" of
   *acrimony*.
4. **Tidying.** "ear", "air" and "oor" stand only before an "r", so *idea* ends
   in "ee" and "uh". There is no "y" sound in *rude*, *chew* or *blue*.

Then the same code that fits the American tables splits the roots into
syllables, matches their letters to their sounds, and counts them.

## How often the readings are right

The command reads each matched word again without learning from its tenth of the
list. It gets 98.2% of sounds and 91.2% of whole roots as Britfone has them.

## Limits

- A root that Britfone lacks keeps its American main stress. *Cremate*, *vacate*
  and *gateau* are stressed as in America.
- Nine roots that end in *-ile*, such as *docile*, *servile* and *tactile*, keep
  their weak American ending.
- Sixteen words keep their American form, such as *airfoil*, *estrogen* and
  *flutist*. VarCon's British words for them, such as *aerofoil*, *oestrogen*
  and *flautist*, sound different, and Britfone lacks them.
- Britfone does not mark every secondary stress. About 280 roots lack one that
  CMUdict has.
- Fourteen roots have no main stress, because their dictionary gives none. Seven
  are from Britfone, such as *cascade*, and seven from CMUdict, such as *tonsil*.
  The stress table leaves them out.
- Seven roots have a typing error in Britfone: *adventurous*, *deflection*,
  *hasten*, *lantern*, *lordship*, *soften* and *thyroid*.
- The share of roots with each number of syllables, the word templates, and how
  often English uses each affix are the American figures. They were solved from
  spellings and forms that the two varieties share.
  The shares date from before American words took
  [second suffixes](second-suffixes.md). British words don't take them yet, so
  add both at once, or British words will be too short.
- The word list is the American one. It has *lorry* and *fortnight*, but not
  *courgette*, *pram* or *nappy*.
