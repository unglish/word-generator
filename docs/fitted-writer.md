# Fitted writers

W4 in [#604](https://github.com/unglish/word-generator/issues/604) fits writers
from the [writer alignment](cmu-writer-alignment.md). The first is the
context-free control, `fitted-context-free`, a baseline that later fitted
writers must beat. The second is the [pair bigram](#the-pair-bigram-writer),
`fitted-pair-bigram`, the first that reads context. Neither is the default.

## Regenerate the tables

```sh
npm run fit:writer-tables -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON"
```

The inputs are the ones the aligner takes. The command runs the aligner once
and overwrites both tables in `src/core/writers/data/`: `fitted-writer-v1.json`
for the control and `fitted-pair-bigram-v1.json` for the pair bigram
(`--out-dir` writes them elsewhere). Two runs on the same commit give
byte-identical tables. Rerun it whenever the aligner changes.

Each table records where it came from in `source`: the aligner version, the
SHA-256 of the aligned corpus (the bytes `npm run align:writer-roots` writes to
`aligned.jsonl`) and the input pins. Each aligned root is one vote.

## Table

- **`sounds`.** For each sound, the letter groups of one-sound pairs and how
  many pairs use each, most frequent first: /k/ is `c`, `k`, `ck`, `q`, `ch`
  and so on.
- **`sequences`.** For two adjacent sounds that some pair spells as one, as
  `x` spells /k s/ and `le` spells /ə l/: `joint` counts the letter groups of
  those pairs, and `split` counts the pairs that spell the first sound alone
  and are followed by the second. Each pair start is one decision, so the
  counts match a writer that reads left to right.

## The control writer

`src/core/writers/fitted-context-free.ts` reads the root's sounds left to
right. At each sound it looks up the sound and the next one in `sequences`. If
the pair is there, it draws whether one pair spells both, at
`joint / (joint + split)`, and then which letter group. Otherwise it draws a
letter group for the sound from `sounds`. It reads no neighbour, position or
stress beyond that lookup, ignores `following` and `attachment`, and draws only
from `input.rand`.

The base spelling has one phone and one unit per sound, as the
[seam](writer-seam.md#what-a-writer-must-supply) needs. A letter group for two
sounds goes on the first phone's unit, and the second phone gets an empty
unit. A `swap` such as `le` for /ə l/ therefore puts both letters on /ə/. The
trace records one grapheme selection per phone, with the counts it drew from.
It records no orthography trace, so `quality:compare` counts its traced words
as missing one.

A sound the generator can emit and the table lacks takes the language
inventory's most frequent spelling of it. For English that is /ɜ/, which CMU
never gives under the fitting identity, spelled `e`.
`src/core/writers/language-adapters.ts` builds this from the language config
and fails when neither source spells a sound in the inventory.

## The pair bigram writer

`src/core/writers/fitted-pair-bigram.ts` reads an aligned root as a chain of
pairs, each a letter group with the one or two sounds it spells, as `ck k` or
`x k s`, between two root edges. Its table,
`src/core/writers/data/fitted-pair-bigram-v1.json` (41 KB, 15 KB gzipped),
lists the pairs, the root edge first and then most frequent first, and for each
pair how often each pair follows it. What follows the edge opens a root, and
the edge following a pair closes one. That is how it learns that `ck` does not
open a root and that a silent-e group such as `te` closes one.

The chance of a pair after the one before it is Witten-Bell smoothed:
P(w | h) = (c(h, w) + T(h)·P(w)) / (c(h) + T(h)), where T(h) is the number of
distinct pairs seen after h and P(w) is w's share of all pairs that follow
anything. A pair never seen after h keeps T(h)·P(w) / (c(h) + T(h)).

It spells a whole root at once. Given the root's sounds, a backward pass sums,
for each pair that can stand before each sound, the probability of every way
to spell the rest of the root and close it. A forward pass then draws each pair
in proportion to its probability times that sum. The spelling is drawn in
proportion to its probability under the model, so an early letter never
strands a later sound, as `c` for /s/ before /k/ would. Each draw takes one
number from `input.rand`.

A two-sound pair goes on the first phone, with an empty unit on the second, as
in the control. A sound no one-sound pair spells takes the inventory's most
frequent spelling (for English, `e` for /ɜ/). That pair counts as seen once,
nothing is recorded around it, and every transition into or out of it backs
off to P(w). The trace records each draw's letter groups with the
chance of drawing each, given the pair before and the sounds still to spell. The shared phone order, base spelling and
trace records live in `src/core/writers/fitted-spelling.ts`.

## Config

The tables already hold doubling and common-word spellings, so a fitted writer
runs without the two pipeline stages that would add them a second time:

```ts
const doubling = { ...englishConfig.doubling };
delete doubling.medialOnset;
const config = { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling };
// or writer: "fitted-pair-bigram"
```

`writtenFormConstraints` and `syllableStructure.letterLengthTargets` stay as
English has them. The consonant-letter cap still applies to affixed words, and
roots are still chosen by written length.

## Score

`npm run score:writer-real-words -- … --writer fitted-context-free` (or
`fitted-pair-bigram`) scores it on the same roots as `legacy`. The tables are
fitted on every fold, so these numbers are in sample: a root's own spelling is
in the table that spells it. The pair bigram memorises more than the control,
so in-sample numbers flatter it more. See [folds](cmu-writer-alignment.md#folds)
before holding one out.
