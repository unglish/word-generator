# Sound sequence report

Ranks the sound sequences that generated roots have far more often than dictionary roots.
Work down the list to find patterns to fix. It is a guide, and no test reads it.

```sh
npm run report:sound-sequences -- --out /tmp/sound-sequences.md \
  [--words 20000] [--first-seed 2604000] [--min-count 10] [--top 100]
```

It needs the tag `archive/pr-568`, which holds the dictionary's roots, and an output file
that does not exist yet. Two runs on one commit give the same bytes. Put the numbers in the
pull request, not the report in the repository.

## What it counts

- **Roots.** The 20,851 dictionary roots on one side, and `word.lexical.root` of `--words`
  seeds in a row on the other. A root counts once for each sequence it has.
- **Syllables.** One rule splits both sides again, so a boundary depends on the sounds and
  not on who drew it. Each run of consonants gives the next syllable the longest part that
  starts at least 3 dictionary roots.
- **Sequences.** Two or three symbols in a row. A symbol is a sound or `#`, the root's edge.
  Only sequences that touch the edge or cross a boundary inside or between syllables count.
  So `ŋ k s` counts /ŋk.s/ inside a root, but not a coda /ŋks/.
- **Stress.** `ˈ` before a vowel means primary or secondary stress: `ˈi: k #` ends *antique*.

Generated roots are shorter on average, because short roots are part of more words. So
dictionary roots are weighted until both sides have the same share of each syllable count.
The match covers nothing else, so a ratio can still come from stress or coda length.

## How it ranks

By the sample's share over the dictionary's, with 0.5 added to both counts. Each row gives
the counts, the ratio, three generated words with their seeds, and three dictionary words.

`°` marks a sequence with a vowel and stress that no dictionary root has. That can be two
ways to write one sound: a root keeps an unstressed "uh" as in *cup*, and the dictionary
writes it as the one in *sofa*.

The code is in `evaluation/corpus/sound-sequences.ts`.
