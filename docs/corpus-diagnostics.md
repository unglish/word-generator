# Corpus diagnostics

Two analyzers compare many generated words with [ordinary English](../data/cmu/ordinary/README.md):
one by sounds, one by letter trigrams.

```sh
npm run analyze:phonemes -- --count-per-seed 20000 --output my-phonemes
npm run analyze:trigrams -- --count-per-seed 20000 --output my-trigrams
```

Each writes `memory/<output>.json` and `.md`. Without options they make 400,000 bare words
from each of five seeds. `--seeds 42,123` picks others, and `--morphology true` adds affixes.
`npm run test:diagnostics` tests the analyzers.

## The numbers

Every sound or trigram that either side has is counted, so a missing one can't hide.

| Number | Meaning |
| --- | --- |
| Total variation | The share of all sounds that would have to change to match English |
| Jensen–Shannon distance, in bits | 0 for the same shares, 1 for nothing in common |
| Missing | The share of English made of units that were never generated |
| Generated only | The share of generated units that English lacks |
| Pearson correlation | Close to 1 for almost anything, so don't rely on it |
| Ratio | A unit's generated share over its English share |

The rankings leave out units that are rare in English, because their ratios jump around.
The JSON has every unit, also those with a share of 0.

Sounds are compared coarsely: without stress or puffs of air, and with the two "uh" vowels
as one (`data/cmu/phoneme-normalization.json`). So a good score says nothing about stress or
about how well the spelling fits.

The report also keeps traced words for the units that stand out, each with its seed and its
place in the stream, so that you can [see why](word-trace-diagnostics.md).

## Seeds

Each seed gives one continuous stream. The default seeds are so far apart that no word's key
repeats between them. Seeds you choose are not checked for that.

These are measurements. They don't say that readers like the words better.
