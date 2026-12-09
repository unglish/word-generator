# Fitted writer table and the context-free control

W4 in [#604](https://github.com/unglish/word-generator/issues/604) fits writers
from the [writer alignment](cmu-writer-alignment.md). The first is the
context-free control, `fitted-context-free`. It is a baseline that later fitted
writers must beat, and it is never the default.

## Regenerate the table

```sh
npm run fit:writer-tables -- --source "$CMU_SOURCE" --phase-one "$ROOT_JSON"
```

The inputs are the ones the aligner takes. The command runs the aligner and
overwrites `src/core/writers/data/fitted-writer-v1.json`. Two runs on the same
commit give byte-identical tables. Rerun it whenever the aligner changes.

The table records where it came from in `source`: the aligner version, the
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

## Config

The table already holds doubling and common-word spellings, so the control
runs without the two pipeline stages that would add them a second time:

```ts
const doubling = { ...englishConfig.doubling };
delete doubling.medialOnset;
const config = { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling };
```

`writtenFormConstraints` and `syllableStructure.letterLengthTargets` stay as
English has them. The consonant-letter cap still applies to affixed words, and
roots are still chosen by written length.

## Score

`npm run score:writer-real-words -- … --writer fitted-context-free` scores it on
the same roots as `legacy`. The table is fitted on every fold, so these numbers
are in sample: a root's own spelling is in the table that spells it. See
[folds](cmu-writer-alignment.md#folds) before holding one out.
