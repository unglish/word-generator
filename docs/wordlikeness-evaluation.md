# Scores for how English a word looks

`evaluation/review/wordlikeness/` scores the frozen words of the [human review](human-review.md),
and compares the scores with the ratings that people gave. It changes nothing in the generator, and
no score is a limit or a "percentage English".

## The scores

| Score | What it measures |
| --- | --- |
| `paper` | The sum of the log chances of each onset and each rime, by place in the word and stress, after [Frisch, Large and Pisoni (2000)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3129706/) |
| `typicality` | `paper` divided by twice the number of syllables. This is our own addition. |
| `spelling` | The mean log chance of each letter, and of the word's end, after the two letters before it. Also our own. |
| `spelling_total` | The same as a sum |
| `bigram`, `per_bigram` | The [dictionary score for sounds](phonotactic-scoring.md) |
| `written_length`, `syllable_count` | To check whether a score does better than "short words look fine" |

Higher is more like the dictionary. The first four use natural logarithms and the bigram scores use
base 2, so don't compare them with each other.

A word with an onset or rime that the dictionary never has there gets no `paper` score, and not a very
low one. Of the 200 frozen words, 49 have none for that reason. Compare scores on the words that have
them all.

## The reference

Sounds come from a pinned version of the CMU dictionary: the first pronunciation of each spelling made
of plain letters, one vote each. That includes names. The dictionary marks no syllables, so each group
of consonants gives the next syllable the longest part that starts some word. Letters come from
[ordinary English spellings](../data/cmu/ordinary/README.md), or from the whole dictionary with
`--historical-full-cmu`, as in the first version.

Sounds are the ones saved with each word. No word is made again. A word whose sounds have no dictionary
symbol, or whose spelling has anything but plain letters, gets no score.

## Run it

```bash
curl -fL https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict \
  -o /tmp/cmudict.dict
npm run review:wordlikeness -- build --corpus /tmp/cmudict.dict --out /tmp/reference.json
npm run review:wordlikeness -- score --model /tmp/reference.json \
  --snapshot evaluation/review/studies/written-v1-baseline.json \
  --snapshot evaluation/review/studies/written-v2-baseline.json --out /tmp/scores.json
```

Output files must be new. Each records its version, its inputs and the code that made it. `score`
refuses a reference that other code built, so build it again after a change to the scoring. The files in
`artifacts/` are the first results, and belong to commit `820f80d`. Running that code on another
version of Node changes some scores in the last digits.

### Compare with the ratings

[Export](human-review.md#inspect-close-and-export) each study once, and then:

```bash
npm run review:wordlikeness -- evaluate --scores /tmp/scores.json \
  --input review-exports/v1/export.json --input review-exports/v2/export.json --run pilot-001
```

The report goes to `review-exports/wordlikeness/pilot-001/`, which Git ignores. Ratings and comments are
private. Keep them out of issues, commits and published files.

For each score it gives Spearman's rank correlation with the mean rating, the words without a score, the
best and worst words, and the words where people and the score disagree most. It does so for both versions
of the question together and apart, and for words that readers knew or did not. It also says how well plain
shortness does on the same words, and shows the traces of the words that stand out.

## Limits

- Nothing is fitted to the ratings. If you ever do that, use `splitSpelling`, which sets aside a fifth of
  the spellings for testing.
- Sessions are anonymous, and one person can have several. Don't count them as people.
- A trace shows how a word was made, not why somebody rated it low.
- The two versions of the question had other words around them, so a difference does not show what the
  wording did.

`npm run test:review` tests the scores, and `npm run review:typecheck` checks the types.
