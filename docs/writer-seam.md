# Writer seam (#604 W1 and WX1)

The writer turns a root's sounds into letters. A config names its writer with
`writer`, as it names `rootEngine`. English names `legacy`, and a config that
omits the field also gets `legacy`. `createGenerator` builds the writer once
from the config, and `WordTrace.writer` records its id. Read this note before
a second writer merges.

```ts
interface Writer { readonly id: string; write: WrittenFormGenerator }

interface WriterDefinition<Config> {
  readonly id: string;
  configFromLanguage(config: LanguageConfig): Config;
  create(config: Config): Writer;
}

type WrittenFormGenerator = (
  context: WordGenerationContext,   // reads word.syllables, sets word.written
  source?: OrthographySource,       // where the root sits in the word, for the trace
  following?: string,               // the planned suffix's spelling
  attachment?: RootAttachment,      // how the planned affixes will treat the root
) => BaseSpelling;
```

`registerWriter`, `createWriterFromLanguage` and `listWriters` live in
`src/core/writers/registry.ts`. The `legacy` definition wraps
`createWrittenFormGenerator` unchanged and takes the whole language config.
Step 4 of #594 narrows that to the `spelling` section.

The writer runs once per root attempt, inside the retry loop, on the attempt's
`spell` stream. The length of what it writes feeds attempt scoring, so a writer
changes which root wins. It must draw only from `context.rand`.

## What sits inside the seam

| Concern | Where | Why |
| --- | --- | --- |
| Root spelling | Writer | This is the writer's job: grapheme choice, spelling rules, silent e and ordinary doubling. |
| The suffix in view (`following`, `attachment`) | Writer input | The affix plan is fixed before the root is spelled. A writer may condition its last letters on it. `legacy` uses it for letter conditions at the root edge and for hard-letter and letter-context respelling. The stub ignores it. |
| Letter repairs | Writer, except one | The writer's own repairs stay inside: spelling budgets, hard letters, letter contexts and the backstop. The final consonant-letter cap in `finishAffixedWord` stays in the pipeline, because it runs on the attached word, which exists only after selection. |
| Medial onset doubling | Pipeline | It runs only on the selected attempt, on the `finalize_root_spelling` stream, and needs the projected attachment. Moving it into the per-attempt `write` call would change the stream it draws from and so the output. A second writer method called on the selected attempt would keep the stream. |
| Gap spellings | Pipeline | They match the realized bare word after pronunciation, which runs after the writer. |
| Affix attachment | Pipeline | Morphology owns affix spellings and boundary transforms. They run once, on the selected attempt. |

## What a writer must supply

A writer sets `word.written.clean` and `word.written.hyphenated`, with syllable
parts joined by `&shy;`. It returns a `BaseSpelling` whose surface equals
`written.clean`, and when tracing it sets `context.trace.baseSpelling` to the
snapshot. Later stages refresh that snapshot only when they edit. For an
affixed word the pipeline overwrites `hyphenated` when it writes the morphology.

Nothing at the seam checks that these agree. The medial onset doubler indexes
`written.clean` by the base spelling's cell positions, so a writer whose cells
and letters differ gets the wrong letters edited. `assertSurface` runs only
when a gap spelling fires.

The `BaseSpelling` needs one phone per sound, in syllable order and onset,
nucleus, coda order, with `id` equal to its index. It needs one unit per phone
from `appendChoice`. The medial onset doubler treats `phone.id - 1` and
`phone.id + 1` as the neighbouring sounds, and it rewrites only an intact
single-phone selection whose `afterDoubling` equals `selected`.

| Method called outside the writer | Caller | Legacy-only meaning |
| --- | --- | --- |
| `current`, `intactSelectionAt`, `letterSource` | Medial onset doubler | None. `letterSource` infers ownership of rewritten letters from legacy-style edit lineage. |
| `respellSelection` | Medial onset doubler | Partly. The `medialClosureSpelling` rule gets its own provenance. |
| `hadDoublingRoll`, `recordDoublingRoll` | Medial onset doubler | Yes. A roll says the legacy doubling model already weighed this sound. |
| `assertSurface`, `markGapSpelling`, `edit` | Gap spellings | None. |
| `snapshot` | Both | Version 2 only when the writer builds a licensed spelling. |
| `commitLicensedPlan`, `projectParts` | Writer only | Yes. Coverage certificates belong to the `preserve-phones` policy. |

The pipeline also reads spelling settings itself, whatever writer the config
names. A config for a new writer has to set each one on purpose.

- `writtenFormConstraints.policy`. Under `preserve-phones` the pipeline
  measures the attached word's budget and skips the consonant-letter cap when
  the budget is already exceeded.
- `writtenFormConstraints.maxConsonantLetters`, the cap on the attached word.
- `doubling`, which the medial onset doubler reads.
- `gapSpellings`.
- `syllableStructure.letterLengthTargets`, which score each attempt by the
  length the writer wrote.

The stub writer in `src/core/writers/stub-writer.test.ts` spells each consonant
`x` and each vowel `o`. To run, it had to know the phone order and ids, the
`&shy;` convention and the trace snapshot. Its letters are ones English's
medial onset doubler cannot double, and its config drops the gap spellings, so
no later stage edits what it wrote. A second stub in the same file writes each
sound's most frequent English spelling. The doubler does edit that output, and
the traced, untraced and base spellings stay in step. `BaseSpelling` and
`registerWriter` are not public exports, as `registerRootEngine` is not.

The pipeline runs without grapheme selections or an orthography trace. The
tools around it do not. `evaluation/quality/metrics.ts` counts a traced word
with no orthography trace as an invariant violation, and
`scripts/diagnose.ts` and `scripts/trace-bigram-sources.mjs` read
`graphemeSelections`. A writer that will be compared with `quality:compare`
owes both, until the pipeline derives the orthography trace from the returned
`BaseSpelling`.

The same seed does not give two writers the same sounds. Attempts are scored
on written length, so a different writer selects a different root for part of
the seeds. A paired comparison of writers has to hold the roots fixed.

## Open question: a table-driven writer

A writer fitted from dictionary alignments learns doubling, as in `rabbit`,
and common-word spellings, as in `people`, from its tables. Two pipeline stages
would then apply the same knowledge a second time.

- **Medial onset doubling.** The doubler rolls on a single-letter medial onset
  after a stressed short vowel where legacy's ordinary doubling is blocked,
  such as before an unstressed syllable, unless a roll is recorded. A fitted
  writer that chose `b` over `bb` for /ræbɪt/ records no roll, so the doubler
  doubles some of those choices again at legacy rates. The doubling rate ends
  above the fitted rate. A choice of `bb` is safe, since the doubler finds no
  form for it.
- **Gap spellings.** They replace an exact bare match whatever the writer
  wrote. For /tu/ the gap weights (85 `to`, 15 `two`) replace the table's own
  split, and the whole-word edit turns the writer's units into one rewrite,
  which loses their provenance.

A config can already switch both stages off. With `gapSpellings: []` no gap
spelling applies, and with `doubling.medialOnset` omitted the doubler is not
built. A config that names a fitted writer sets both. That keeps the choice in
the one config. A list of stages on the writer itself would override settings
still present in the config, which is a second channel. When #594 step 4
publishes the `spelling` section, these settings can move into the `legacy`
writer's config, so a writer that never reads them gets empty stages by
default.

A separate question is the unit itself. `appendChoice` makes one unit for one
phone. A dictionary alignment also has letter groups that cover two sounds,
such as `x` for /ks/ and `qu` for /kw/. `legacy` reaches those spellings with
word rules that edit the letters after selection (`ks-to-x`). A fitted writer needs either
a unit that owns several phones or the same edit route. `SpellingUnit` already
carries a `phoneIds` list, but `appendChoice` writes one id to it, and the
medial onset doubler reads a unit's single `choiceId`. W3 decides the
alignment's unit, and the choice lands here.

## The interface against three writers

| | `legacy` | Table-driven | Stub |
| --- | --- | --- | --- |
| Config | The whole `LanguageConfig` for now | Fitted tables keyed by phoneme id and context labels | None |
| Suffix in view | Letter conditions and respellings at the root edge | A context label for the root-final letters | Ignored |
| `BaseSpelling` | Licensed (version 2) under `preserve-phones` | One unit per phone today; a unit per aligned group is an open question above | Version 1, one unit per phone |
| Doubling rolls | Recorded by its doubling model | Its config omits `doubling.medialOnset`, or it records a roll per doubling choice | None |
| Trace | Grapheme selections, orthography, repairs | Each choice with its candidates and weights, plus the orthography trace the quality tools need | Base spelling only |
| Later stages | All run | Its config switches off doubling and gap spellings | The one-letter stub's config drops gap spellings and the doubler finds nothing to double. The plain stub gets all of them. |
