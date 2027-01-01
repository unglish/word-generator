# Writer seam (#604 W1 and WX1)

`createGenerator` builds a writer or shares one with a live generator
whose spelling settings are equal. The trace records its ID in `trace.writer`.

- The fitted writer (`fitted-pair-trigram`) spells a root. Morphology then
  adds the affix letters and applies the written boundary rules. This is
  the default when a spelling section omits `writer`.
- The direct writer (`direct`) looks up each lexical sound in `mapping`.
  A mapping can use multiple letters or any script. A missing or blank
  entry for an inventory sound fails validation. A direct choice has
  weight one and a recorded roll of zero. It consumes no random draws.
- Omit the spelling section or choose `none` to leave both written strings
  empty. The generator still assembles affixes and applies stress. It
  records no grapheme choices or base spelling.

For an affixed word, `direct` first maps the root so the attempt trace
counts only root letters. The selected attempt then maps the complete
lexical word, including any changes at affix boundaries. The root remains
in `trace.baseSpelling`. The full word's letters appear once in
`trace.graphemeSelections`. Neither `direct` nor `none` uses written affix
transforms or emits `trace.morphology.realization`. Affix definitions
still use `written` as an identifier for planning and tracing.

```ts
interface WriterInput {
  readonly syllables: Syllable[];          // root or assembled lexical word
  readonly rand: RNG;                      // the attempt's spell stream
  readonly trace?: TraceCollector;         // present when tracing
  readonly following?: string;             // the suffix spelling, if present
  readonly affixed?: boolean;              // true for a prefix, suffix or both
  readonly prefixed?: boolean;             // true when a written prefix comes first
  readonly acceptsLength?: (letters: number) => boolean;
}

interface WrittenRoot {
  readonly written: WrittenForm;           // clean, and hyphenated with &shy;
  readonly spelling: BaseSpelling;         // its surface equals written.clean
}

interface Writer {
  readonly id: string;
  readonly scope?: "root" | "word" | "none";
  write(input: WriterInput): WrittenRoot;
  couldWrite?(root: readonly Syllable[], words: readonly string[]): boolean;
}

interface WriterDefinition<Config> {
  readonly id: string;
  readonly shared?: boolean;               // true lets generators with equal settings use one
  configFromSpelling(spelling: SpellingSection): Config;
  create(config: Config): Writer;
}
```

`registerWriter`, `createWriter`, `listWriters` and `writeRoot`
live in `src/core/writers/registry.ts`. The writer takes its own config,
which `src/core/writers/spelling-adapter.ts` makes from the spelling
section that `src/core/config-sections.ts` splits off the language config.

## What sits inside the seam

`spellLexicalRoot` in `src/core/generate.ts` calls the writer on the attempt's
`spell` stream. A proposal that cannot beat the best score can be pruned
before spelling. The writer must draw only from `input.rand`.

The generator supplies `acceptsLength` to check whether the root matches
the phoneme target. The callback ignores its letter-count argument. It
consumes no draws and records no rejection. The fitted writer uses this
check for [one-letter words](fitted-writer.md#one-letter-words) and
[initial spellings](fitted-writer.md#initial-spellings). The root's written
length appears in the [selection trace](rejection-accounting.md) for
diagnostics only.

`affixed` distinguishes an affixed root from a standalone vowel, even with
a prefix alone. `following` supplies the suffix spelling. For root writers, morphology owns
the affix spellings and boundary transforms on the selected attempt.

## What a writer must supply

A writer returns its letters and its `BaseSpelling` in one `WrittenRoot` and
changes nothing it was handed. It may also supply `couldWrite`: whether it could
spell a root as one of a few words. A search for words asks this before it
spells. Without it, searches are only slower. A wrong yes costs time, but a
wrong no loses the word. `written.hyphenated` joins the syllable parts
with `&shy;`. For root writers the pipeline overwrites `hyphenated` when it
writes the morphology.

The seam is `writeRoot`, which `spellLexicalRoot` in `src/core/generate.ts`
and the real-word scorer both call. It throws when the base spelling's surface
differs from `written.clean`, naming the writer and both strings. When
tracing it sets `trace.baseSpelling` to the snapshot. No later stage edits the
base spelling. The pipeline then takes the returned `written` object as the
word's and edits it in later stages. The seam does not check `hyphenated`
against `clean`.

The `BaseSpelling` needs one phone per sound, in syllable order and onset,
nucleus, coda order, with `id` equal to its index. It needs one unit per phone
from `appendChoice`.

`writeRoot` uses `surface()` to check the spelling and `snapshot()` to
capture the trace. The [selected vowel replay](stage-random-streams.md#replaying-a-selected-vowel)
uses `current()` to compare the original units with those in the replay.

The [stub writer tests](../src/core/writers/stub-writer.test.ts) exercise
the interface and the surface check. `BaseSpelling` and `registerWriter`
are internal. The quality comparison also reads `graphemeSelections`, so
record the chosen forms and their weights when evaluating a new writer.

## A table-driven writer

The [pair trigram](fitted-writer.md#the-pair-trigram-writer) learns doubling
and common spellings from dictionary alignments, which the config supplies in
`fittedSpellings`. It puts a two-sound group
such as `x` for /ks/ on the first phone and gives the second phone an empty
unit. A custom sound missing from the table needs an entry in `fallbackSpellings`.

After affix attachment, `spellAffixes` can enforce
`writtenFormConstraints.maxConsonantLetters`. English uses
[`preserve-phones`](spelling-coverage-policy.md) and skips that repair. Compare
`trace.morphology.realization.assembledParts` with `emittedParts` to see
what the pipeline wrote.
