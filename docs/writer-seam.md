# Writer seam (#604 W1 and WX1)

The writer turns a root's sounds into letters. A config names its writer with
`writer`, as it names `rootEngine`. English names `fitted-pair-trigram` (W6,
see [fitted writers](fitted-writer.md#config)), and a config that omits the
field gets it too. `createGenerator` builds the writer once
from the config, and `WordTrace.writer` records its id. Read this note before
a second writer merges.

Status: W1 to W6 are done. W6 made the pair trigram English's writer. #669
deleted the `legacy` writer and made the pair trigram the default. The rule
checklist (`src/core/writers/retired-rules.test.ts`,
`evaluation/corpus/writer-rule-inventory.ts`) stays.

```ts
interface WriterInput {
  readonly syllables: Syllable[];          // the root; read, never changed
  readonly rand: RNG;                      // the attempt's spell stream
  readonly trace?: TraceCollector;         // present when tracing
  readonly source?: OrthographySource;     // where the root sits in the word, for the trace
  readonly following?: string;             // the planned suffix's spelling
  readonly attachment?: RootAttachment;    // how the planned affixes will treat the root
  readonly acceptsLength?: (letters: number) => boolean; // would this root qualify now?
}

interface WrittenRoot {
  readonly written: WrittenForm;           // clean, and hyphenated with &shy;
  readonly spelling: BaseSpelling;         // its surface equals written.clean
}

interface Writer { readonly id: string; write(input: WriterInput): WrittenRoot }

interface WriterDefinition<Config> {
  readonly id: string;
  configFromLanguage(config: LanguageConfig): Config;
  create(config: Config): Writer;
}
```

`registerWriter`, `createWriterFromLanguage`, `listWriters` and `writeRoot`
live in `src/core/writers/registry.ts`. Each shipped writer takes its own
config, which `src/core/writers/language-adapters.ts` translates from the
language config.

The writer runs once per root attempt, inside the retry loop, on the attempt's
`spell` stream. The length of what it writes feeds attempt scoring, so a writer
changes which root wins. It must draw only from `input.rand`.

The generator supplies `acceptsLength` to test a proposed spelling against the
same exact and relaxed criteria used to select an attempt. The check consumes
no draws and records no rejection. The pair trigram writer requires both the
original and the alternative to pass before changing an
[initial spelling](fitted-writer.md#initial-spellings). Without the callback
it keeps the original.

A writer sees no other engine or pipeline field. A later writer may need the
prefix's spelling, as `following` gives the suffix's. That would be a new
optional input; none exists yet.

## What sits inside the seam

| Concern | Where | Why |
| --- | --- | --- |
| Root spelling | Writer | This is the writer's job: letter choice, including doubled letters. |
| The suffix in view (`following`, `attachment`) | Writer input | The affix plan is fixed before the root is spelled. A writer may condition its last letters on it. The pair writers read it only to tell a bare one-sound root from one with an affix ([one-letter words](fitted-writer.md#one-letter-words)). The control and the stubs ignore it. |
| Letter repairs | Writer, except one | A writer's own repairs stay inside it. The final consonant-letter cap in `finishAffixedWord` stays in the pipeline, because it runs on the attached word, which exists only after selection. |
| Affix attachment | Pipeline | Morphology owns affix spellings and boundary transforms. They run once, on the selected attempt. |

Until #669 the pipeline also ran medial onset doubling on the selected
attempt and exact gap spellings on the bare word. Neither runs now.

## What a writer must supply

A writer returns its letters and its `BaseSpelling` in one `WrittenRoot` and
changes nothing it was handed. `written.hyphenated` joins the syllable parts
with `&shy;`. For an affixed word the pipeline overwrites `hyphenated` when it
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

| Method called outside the writer | Caller |
| --- | --- |
| `surface` | The seam (`writeRoot`) and the `stressedRootOpening` replay (`src/core/generate.ts`, `src/core/selected-ending.ts`) |
| `current` | The `stressedRootOpening` replay, which compares the units of the original and replayed spellings |
| `snapshot` | The seam |
| `intactSelectionAt`, `letterSource`, `respellSelection`, `hadDoublingRoll`, `recordDoublingRoll`, `markGapSpelling`, `commitLicensedPlan` | None. The medial onset doubler, gap spellings and `legacy` called them. They are unused and will be removed in a follow-up to #669, with the version-2 licensed ledger. |
| `edit`, `assertSurface`, `projectParts` | None outside `BaseSpelling` and its tests. |

The pipeline also reads spelling settings itself, whatever writer the config
names. A config for a new writer has to set each one on purpose.

- `writtenFormConstraints.policy`. Under `preserve-phones` the pipeline
  measures the attached word's budget and skips the consonant-letter cap when
  the budget is already exceeded.
- `writtenFormConstraints.maxConsonantLetters`, the cap on the attached word.
- `gapSpellings`. Nothing applies it since #669, but a nonempty list still
  turns off the pair trigram's one-letter words and initial spellings and the
  `stressedRootOpening` reading. A follow-up removes the field.
- `syllableStructure.letterLengthTargets`, which score each attempt by the
  length the writer wrote.

The stub writer in `src/core/writers/stub-writer.test.ts` spells each consonant
`x` and each vowel `o`. To run, it has to know the phone order and ids and the
`&shy;` convention. A second stub in the same file writes each sound's most
frequent English spelling, and its traced, untraced and base spellings stay in
step. A third returns letters its base spelling does not spell, and the seam
rejects it. `BaseSpelling` and `registerWriter` are not public exports, as
`registerRootEngine` is not.

The pipeline runs without grapheme selections or an orthography trace. Since
#669 no writer records an orthography trace, though `WordTrace` still declares
`orthography`. `evaluation/quality/metrics.ts` counts a missing one as an
invariant violation only in traces from `legacy` or with no writer id, as in
older baselines. The same file, `scripts/diagnose.ts` and
`scripts/trace-bigram-sources.mjs` read `graphemeSelections`, so a writer that
will be compared with `quality:compare` should record them.

Under a config that scores attempts on written length, the same seed does
not give two writers the same sounds: a different writer selects a different
root for part of the seeds. A paired comparison of writers under such a
config has to hold the roots fixed. English sets no such score.

## A table-driven writer

A writer fitted from dictionary alignments learns doubling, as in `rabbit`,
and common-word spellings, as in `people`, from its tables. Two pipeline stages
used to apply the same knowledge a second time: the medial onset doubler and
the exact gap spellings. W6 switched both off in English's config, and #669
removed both stages.

A separate question is the unit itself. `appendChoice` makes one unit for one
phone. A dictionary alignment also has letter groups that cover two sounds,
such as `x` for /ks/ and `qu` for /kw/. `legacy` reached those spellings with
word rules that edited the letters after selection (`ks-to-x`). `SpellingUnit`
already carries a `phoneIds` list, but `appendChoice` writes one id to it. The
fitted writers put a two-sound group on the first phone and an empty unit on
the second (see the [context-free control](fitted-writer.md#the-control-writer)).

## The interface against the shipped writers and a stub

| | Fitted writers | Stub |
| --- | --- | --- |
| Config | Its own config, translated from the language config: fitted tables keyed by sound, plus rules such as misread pairs | None |
| Suffix in view | The pair writers tell a bare one-sound root from one with an affix; the control ignores it | Ignored |
| `BaseSpelling` | Version 1, one unit per phone; a two-sound group leaves an empty unit on its second phone | Version 1, one unit per phone |
| Trace | Each choice with its candidates and weights; no orthography trace | Base spelling only |
| Later stages | Affix attachment and the consonant-letter cap on affixed words | The same |
