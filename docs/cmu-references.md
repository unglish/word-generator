# Building the CMU references

One command counts the pinned CMU dictionary four ways. Each run writes one
versioned JSON file to a new path.

```sh
node --import tsx evaluation/corpus/cmu-references.ts length \
  --source /absolute/path/to/cmudict.dict --out /absolute/path/to/new-reference.json
```

| Reference | What it counts |
| --- | --- |
| `length` | Letters, phones and syllables per word, and letters and phones for each syllable count |
| `phoneme` | Every phone: as CMU writes it (`native`), without stress (`base`), and in the legacy IPA mapping (`comparison`) |
| `transition` | Every phone with the one before it, with stress (`native`) and without (`base`) |
| `score` | The log2 score of every word under the scorer in `src/phonotactic`, and the averages |

The dictionary must be CMU revision `74790861f652b15e4ac49015a90074ad62a27690`,
SHA-256 `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`.
`npm run build:cmu-phonemes -- --source … --out …` is short for `phoneme`. An
existing file is never overwritten.

No reference replaces a file that the generator, the tests or the demo read.
They keep their older baselines, which count other populations.

## The words

All four count the 117,485 spellings that `cmu-ascii-first-v1` selects: the
first supported pronunciation of each lowercase ASCII spelling, without
labelled alternatives and words without a vowel. See the
[corpus contract](cmu-corpus-contract.md). Before it writes anything, the
command rebuilds the whole [matched reference](cmu-matched-reference.md) from
the dictionary and compares it with the published one.

Each file names its source, population, units, parent and licence. The same
dictionary and code give the same bytes.

## Reading the numbers

- **Entries and events.** The lengths count words, 117,485 per table. The phones
  count occurrences, 742,333 in all, so a long word counts for more.
- **Syllables** are the vowels that carry a stress mark.
- **Lengths by syllable count** do not say how letters and phones go together
  within a syllable count.
- **Transitions.** `#` is the edge of a word. A word of *n* phones has *n* + 1
  transitions, 859,818 in all. There are none between words. They are counts,
  not probabilities, and a pair that occurs can still be a name or a loanword.
- **Scores** use add-one probabilities from the older table in
  `src/phonotactic/arpabet-bigrams.ts`, with 40 labels and log base 2, never the
  new transitions. `perTransition` divides a word's `total` by *n* + 1. The
  averages weigh every word equally and are the scorer's own: the median of an
  even number of words is the upper middle one. `max` is added here.

The dictionary may overlap with the data behind the scorer's table, so the
scores describe the dictionary. They do not test the scorer.

## Evidence

The protocols, the independent Python recounts and the acceptance results are
kept at the tag `archive/evidence-pre-cleanup`, under
`evaluation/experiments/cmu-score-reference/` and
`evaluation/experiments/cmu-transition-builder/`. The verifiers
(`evaluation/corpus/verify-*.py`) check files with the source code embedded, as
the builders at that tag write them, so run both from a checkout of the tag.
