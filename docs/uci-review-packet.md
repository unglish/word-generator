# Pronunciation review

Shows which words a change gives other sounds, and how typical those sounds are of English.
It pairs the words of two captures, seed by seed.

```sh
npm run quality:pr -- --base origin/main --out memory/quality-pr/my-change
npm run quality:uci -- \
  --before memory/quality-pr/my-change/baseline \
  --after memory/quality-pr/my-change/candidate \
  --out memory/quality-pr/my-change/uci
```

It reads the `lexicon-default` profile: 10,000 words with affixes for each of five seeds. The
captures must share one [protocol](quality-baselines.md#the-protocol). `--cohort validation`
reads the reserved seeds, if both captures have them. `packet.md` is for reading, and
`packet.json` has every draw.

## What to look at

- **Changed draws.** Words whose spelling, IPA, root length or winning attempt changed. Two words
  make a pair if they came from the same [key](stage-random-streams.md#the-key-of-a-word). The
  report lists the first 20, and the JSON all of them.
- **Sound pairs.** The neighbors that became more or less common, for each 10,000.
- **Ranks.** How typical each word's sounds are, before and after, by the length of its root. It
  shows the largest moves up and down with their counts.
- **Traces.** For each changed word, the first stage and syllable that differ, and the events that
  do. If different attempts won, the two traces describe different roots. They show what came out,
  not why the other won.

Read the words before you decide. A better rank is a hint, not proof that listeners agree.

## The UCI score

For each position in the word, add the share of dictionary words with the same sound there, and the
same for each pair of neighbors. Both sums start at 1. This is the positional score of the
[UCI calculator](https://phonotactics.socsci.uci.edu/about).

The reference is 45,904 [ordinary words](../data/cmu/ordinary/README.md), one vote each. They are in
five parts, and words with the same sounds share a part. A word is scored without its own part, and
ranked among the words of that part with as many sounds:
`100 × (lower + ties / 2) / all`. So no word vouches for itself. Without such words there is a score
and no rank.

Sounds are compared as the dictionary's symbols, without stress or puffs of air. Both "uh" vowels are
one symbol, and so are both "er" vowels. A word with a sound that has no symbol gets no score.

## Four more numbers

The score likes common pairs, and it likes words that copy the dictionary. So the packet shows what
else moved. None of these is a limit. If a better score comes with more real words, repeats or rare
pairs, look at the words.

| Number | Meaning |
| --- | --- |
| Trigram | How likely each sound is after the two before it, ranked the same way. 0.1 is added to every count. |
| Rare pair | Words with two neighbors that at most four reference words have. About 1% of real words do. |
| Dictionary words | Words that sound like a real one, or are spelled like one. They are two numbers, and the first is the one to watch. |
| Duplicates | Words that repeat an earlier one of the same seed |

Each comes for both versions, for each seed, and with its spread over the seeds.

## Check the scorer

```sh
git fetch origin tag archive/pr-553
git fetch origin tag archive/issue-555-selection-strategy
npm run quality:uci -- verify-archive --root-strata
npm run quality:uci -- build-reference --dictionary /path/to/cmudict.dict [--out <new directory>]
```

The first scores the dictionary and 45,904 archived words again, and compares them with an
independent calculation. The second builds the reference from the pinned dictionary, and checks it
or writes it to `--out`.

[`uci-root-pairs-v2.json.gz`](../evaluation/corpus/uci-root-pairs-v2.json.gz) is another input, for
studying how roots are drawn. It counts the neighboring sounds of 20,851 dictionary roots by place
and stress. The tool that made it, `uci-root-counts.ts`, is at the tag `archive/pr-568`.
