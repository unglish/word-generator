# Fitted writers

W4 in [#604](https://github.com/unglish/word-generator/issues/604) fits writers
from the [writer alignment](cmu-writer-alignment.md). The first is the
context-free control, `fitted-context-free`, a baseline that later fitted
writers must beat. The second is the [pair bigram](#the-pair-bigram-writer),
`fitted-pair-bigram`, the first that reads context. The third is the
[pair trigram](#the-pair-trigram-writer), `fitted-pair-trigram`, which reads
two pairs back. The [read-back writers](#the-read-back-writers),
`fitted-pair-bigram-read-back` and `fitted-pair-trigram-read-back`, read each
drawn spelling back and redraw one that reads as other sounds. None is the
default.

## Regenerate the tables

```sh
npm run fit:writer-tables -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON"
```

The inputs are the ones the aligner takes. The command runs the aligner once
and overwrites the four tables in `src/core/writers/data/`:
`fitted-writer-v1.json` for the control, `fitted-pair-bigram-v1.json` for the
pair bigram, `fitted-pair-trigram-v1.json` for the pair trigram and
`fitted-read-back-v1.json` for the read-back reader (`--out-dir` writes them
elsewhere). Two runs on the same commit give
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

`src/core/writers/fitted-pair-chain.ts` reads an aligned root as a chain of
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
to spell the rest of the root and close it. The pass keeps its states in flat
typed arrays, one set per root. A forward pass then draws each pair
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

## The pair trigram writer

The pair trigram is the same model one order up: `fitted-pair-chain.ts` builds
both writers, and `fitted-pair-bigram.ts` and `fitted-pair-trigram.ts` only
name them. The bigram's output did not change when the two were joined.

The chance of a pair depends on the two pairs before it. It is smoothed the
same way and backs off to the bigram, which backs off to the pair's share of
all pairs:
P(w | a b) = (c(a b, w) + T(a b)·P(w | b)) / (c(a b) + T(a b)). A two-pair
history the table never saw takes P(w | b). The root edge opens a root once,
so a root's first pair has no two-pair history and is drawn as the bigram
draws it; the second is drawn after the edge and the first.

Its table, `src/core/writers/data/fitted-pair-trigram-v1.json` (182 KB, 57 KB
gzipped), holds only the two-pair level. It numbers pairs as the bigram table
does, records how many pairs that table has and is checked against it when
loaded. It lists each two-pair history seen in an aligned root, 6,144 of them,
and how often each pair follows it, 26,956 counts in all. No count is pruned.

Whole-root sampling works as in the bigram, with the state widened to the last
two pairs. A state whose two-pair history the table never saw finishes as the
bigram state of its last pair does, so the backward pass computes a
two-pair sum only for histories the table has. Two-sound pairs, the fallback
and the trace are as in the bigram. Each draw takes one number from
`input.rand`.

## The read-back writers

The pair writers' commonest remaining error is a spelling that reads as other
sounds: `herd` for /hi:rd/, `vork` for stressed /vɚk/, `contile` for
/ˈkɑn.tʃəl/. `src/core/writers/fitted-read-back.ts` wraps the pair chain, at
either order, and reads each draw back before keeping it.

**The reader.** `src/core/writers/read-back.ts` reads the pair chain the
other way. Its table, `src/core/writers/data/fitted-read-back-v1.json`, is the
pair chain at order 3 fitted on the aligned roots with every vowel keyed by
its syllable's stress: `a æ~p`, `er ɚ~u` (`p` primary, `s` secondary, `u`
unstressed). The score of a spelling is P(sounds | letters, stresses): the
chain's weight over every split of the letters into pairs that gives the
intended sounds, over its weight over every split and reading of the letters
whose vowels carry the intended stresses in order. Knowing the stress is what
lets it tell `or` for /ɚ/ in unstressed `doctor` from `or` in stressed `vork`,
and final unstressed `y` for /i:/ from stressed `y` in `grym`. Each unit of
the likeliest split that gives the intended sounds has a share: the part of
all readings' weight that reads those letters, there, as that pair. The unit
with the lowest share is the weakest.

**The threshold.** A spelling is flagged when its score is below the 5th
percentile of the dictionary's own spellings read back, kept per vowel count
(1, 2, 3, 4 or more). The fit command computes it with each root read by a
reader fitted without the root's scorer fold, and stores it in the table.

**The writer.** It draws a whole root from the chain and reads it back. A
flagged draw is redrawn, up to 8 draws (`READ_BACK_DRAWS`). It keeps the first
draw that is not flagged; when all 8 are flagged it keeps the one that read
back best, the earliest on a tie. Each draw takes its numbers from
`input.rand`, so a first draw that reads back is exactly the pair writer's
spelling. Redrawing keeps the chain's own spread over the spellings that read
back, rather than always taking the likeliest reading. With `trace: true`,
`trace.readBack` lists every draw with its letters, score, flag and weakest
unit, the threshold, and which draw was kept; `graphemeSelections` holds the
kept draw's choices only.

The reader shares the aligner's letter groups with the writers it judges, and
a CMU spelling is never a misreading to it: `ar` for unstressed /ɚ/
(*particular*) and `a` for /ɛ/ before /r/ (*Larry*) pass. Lexical exceptions
such as *pretty*, *busy* and *sergeant* fall below the threshold.

## Config

The tables already hold doubling and common-word spellings, so a fitted writer
runs without the two pipeline stages that would add them a second time:

```ts
const doubling = { ...englishConfig.doubling };
delete doubling.medialOnset;
const config = { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling };
// or writer: "fitted-pair-bigram", "fitted-pair-trigram",
// "fitted-pair-bigram-read-back" or "fitted-pair-trigram-read-back"
```

`writtenFormConstraints` and `syllableStructure.letterLengthTargets` stay as
English has them. The consonant-letter cap still applies to affixed words, and
roots are still chosen by written length.

## Score

`npm run score:writer-real-words -- … --writer fitted-context-free` (or any
fitted writer id) scores it on the same roots as
`legacy`. The tables are fitted on every fold, so these numbers are in sample:
a root's own spelling is in the table that spells it. The more context a
writer reads, the more it memorises, so in-sample numbers flatter the pair
trigram most. Folds split by spelling, so a held-out root's relatives
(`approximate`, `approximated`) can sit in the folds a table was fitted on. See [folds](cmu-writer-alignment.md#folds)
before holding one out.
