# Sound sequence report

The report ranks the sound sequences that the generator's roots hold far more
often than the dictionary's roots
([#618](https://github.com/unglish/word-generator/issues/618)). Work down the
list to find the sound patterns worth fixing in the root engine. The report is
a guide for review packets, not a gate. No test reads its rates.

## Run

```sh
npm run report:sound-sequences -- --aligned "$ALIGNED_DIR/aligned.jsonl" --out /tmp/sound-sequences.md \
	[--words 20000] [--first-seed 2604000] [--min-count 10] [--top 100]
```

`aligned.jsonl` is the aligned corpus that `npm run align:writer-roots` writes
([Writer alignment](cmu-writer-alignment.md)). Use the corpus that the writer
tables record. The report prints the corpus's SHA-256 and says whether it
matches. The output file must not exist. Two runs on the same commit give the
same bytes. Keep the output out of the repository and put the numbers in the PR
description ([where evidence lives](experiments.md#where-evidence-lives)).

## What it counts

- **Roots.** The dictionary side is every root of the aligned corpus, one vote
  each, counted at run time. The sample is `word.lexical.root` of
  `generateWord({ seed })` for `--words` consecutive seeds.
- **Syllables.** One parser splits both sides again, so a sequence's boundaries
  depend on its sounds and not on which side split it. Each consonant run
  between two vowels gives the next syllable its longest tail that starts at
  least 3 dictionary roots, the `audited-min3` rule of the
  [syllabified reference](cmu-syllabified-reference.md). The report says how
  many roots on each side keep their own split.
- **Sequences.** A sequence is two or three symbols in a row. A symbol is a
  phoneme id or the root's edge, `#`. A sequence counts only when it touches
  the edge or crosses a syllable or slot boundary. A cluster inside one onset
  or one coda belongs to the cluster tables. So `ŋ k s` counts /ŋk.s/ inside a
  root but not a root-final coda /ŋks/, and `# ð` is a root that starts with /ð/.
- **Stress.** `ˈ` before a vowel marks primary or secondary stress, and a vowel
  without it is unstressed. `i: k #` is a root that ends in unstressed /i:k/.
  `ˈi: k #` is the stressed ending of *antique*. Primary and secondary share one
  mark. The dictionary has 0.37 secondary-stressed syllables per root and the
  sample at the default seeds has 0.30, so a separate mark would put that gap
  into the ratio of every sequence with a stressed vowel.
- **Counts.** Each side counts the roots that hold a sequence, once per root.

## Length match

The dictionary's roots are weighted so that each syllable count has the same
share as in the sample. A root of `n` syllables carries the sample's share of
`n`-syllable roots over the dictionary's share. The dictionary side counts each
root once, but a short root is part of more words, so the generator draws short
roots more often: about 63% of its roots have one or two syllables, against 53%
of the dictionary's. Without the match, sequences typical of short roots rank
high for that reason alone. The report prints the counts and weights. A syllable
count that only one side has gets weight 0. The match covers syllable count
only, not stress or coda length, so a ratio can still reflect either.

## Ranking

The ratio is the sample's share of roots over the dictionary's length-matched
share, with 0.5 added to both counts. A sequence that no dictionary root has gets a finite
ratio and ranks by its own count. Only sequences in at least `--min-count`
sample roots rank. Equal ratios go to the larger count, then to the sequence in
code-unit order. Each row shows both unweighted counts, the
dictionary's length-matched share, the ratio, the first three sample
words with seed and IPA, and the first three dictionary spellings.

The report lists the vowels, with their stress, that some sample root has and
no dictionary root has. The table marks a sequence that holds one with `°`.
Such a row may come from the two sides writing one sound two ways. For example,
the generator's lexical root keeps an unstressed /ʌ/ that its pronunciation
reduces to /ə/, while the dictionary maps CMU's unstressed `AH0` to /ə/.

## Code

`evaluation/corpus/sound-sequences.ts` holds the parser, the sequences and the
ranking as pure functions. It names no sound. `evaluation/corpus/sound-sequences-cli.ts`
reads the corpus, draws the sample and writes the report.
`evaluation/review/sound-sequences.test.ts` checks the mechanics on made-up
roots.
