# Dictionary score for sounds

`src/phonotactic/` scores how well a word's sounds follow each other, by how often each
follows the one before it in the CMU dictionary. `npm test` uses it as a cheap alarm for
sounds that English would never put together.

1. `ipa-to-arpabet.ts` turns each sound into the dictionary's symbol. Some symbols stand for
   two sounds: both "uh" vowels are `AH`, and both "er" vowels are `ER`. Stress and puffs of
   air are lost.
2. `score.ts` adds up `log2((count + 1) / (total + V))` over each pair of neighbors, with the
   start and end of the word as `#`. `V` is the number of symbols. Dividing by the number of
   pairs gives the score per pair, which long and short words can share.

Scores are below zero, and higher is more like the dictionary.

| | Mean per pair | Worst |
| --- | ---: | ---: |
| Dictionary (123,892 words) | -3.89 | -7.92 |
| Generated (5,000 words, 2026-12-27) | -3.87 | |

`phonotactic.test.ts` scores 5,000 words, seeds 42 to 5041. It fails if their mean falls more
than 0.25 below the recorded one, or if any word scores under -8.5. Both limits are loose, so
a pass says little. For real comparisons, use the [pronunciation review](uci-review-packet.md)
and the [phoneme limits](../TUNING.md#6-keep-it).

The counts are in `arpabet-bigrams.ts` and the recorded means in `english-baseline.json`. Which
dictionary entries the counts came from is no longer known. To count them again, see
[CMU references](cmu-references.md). New counts give new scores, so compare both on the same
words before you use them in the test.
