# @unglish/word-generator

Generate English-like nonce words using configurable phonotactics.

## Human review pilot

The separate `review.html` page collects anonymous written-wordlikeness judgments
on frozen samples. Supabase stores responses privately for the owner; reviewers
can only receive words and submit ratings. See the
[setup, export, and verification guide](./docs/human-review.md).

## Install

```bash
npm install @unglish/word-generator
```

## Quick Start

```ts
import { generateWord, generateWords } from "@unglish/word-generator";

const one = generateWord();
console.log(one.written.clean);

const deterministic = generateWord({ seed: 42 });
console.log(deterministic.written.clean);

const batch = generateWords(5, { seed: 42 });
console.log(batch.map(w => w.written.clean));
```

`generateWords(count, { seed })` is deterministic and yields different words in
the same seeded stream.

English uses `joint-rime-onset` to draw root sounds. It uses dictionary
pronunciations to choose vowels in the context of the preceding consonant
and consonant endings in the context of the vowel. Select the previous
engine explicitly to reproduce its seeded lexicon words.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const legacy = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
const word = legacy.generateWord({ seed: 42 });
```

Custom language configs that omit `rootEngine` use `legacy-weighted`. A config
that spreads `englishConfig` inherits its fitted English engine.

A config names its writer, the stage that spells the root's sounds, with
`writer`. English uses `fitted-pair-trigram`, a writer fitted to dictionary
spellings. It [limits initial `kh`, `pf` and `ph`](docs/fitted-writer.md#initial-spellings)
when the dictionary lacks evidence for the following sound. Configs that omit
the field use `legacy`. The trace records the writer in `trace.writer`.
See the [writer seam](docs/writer-seam.md).

The three experimental engine IDs from the comparison can be replayed at the [five-engine archive](https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff).

By default generation includes morphology when the active config enables it.
Pass `{ morphology: false }` for bare root forms.

To choose among suffixes using the root’s stress and sounds, pass a
[custom inflection table](./docs/fitted-inflections.md) in the morphology config.
The [experimental English table](./docs/english-inflections.md) is available in this repository.
The default English config keeps the existing suffix weights.

`syllableCount` requests an exact **root** count from 1–7. Affixes add to that count: a one-syllable root plus `-ing` has two syllables;
`un-` plus a one-syllable root plus `-ness` has three. There is no final-word
syllable ceiling. With automatic length, the configured phoneme, syllable, and
letter targets also describe the root. A requested count draws the root's target
phoneme count from the configured lengths conditioned on that count
(`phonemeLengthWeights` × `phonemeToSyllableWeights`), so a requested
monosyllable is as long as an automatic one.

Affixes no longer consume the requested count or shorten the planned root.
The root-budget change affected morphology-enabled seeded words. Seeded
generation is deterministic within the same version and configuration.

The `legacy` writer caps ordinary vowel-letter runs at two. It preserves a
generator-selected vowel spelling ending in terminal `y`, such as `ey` or
`oi` rewritten to `oy`, even when adjacent letters make the run longer.
This exception follows the selected vowel unit; arbitrary final `y` does not
qualify. Terminal `y` is vocalic for consonant repairs, while `y` before a
vowel remains consonantal (`yet`, `yawn`), and `w` remains consonantal.

English draws root stress from a [fitted table](./docs/fitted-stress.md).
When an unstressed final syllable starts with one consonant, the default
engine chooses it using stress, the preceding sound and the number of
consonants planned at the end. For example, after /eɪ/ the engine favors
/ʃ/ when one consonant will close the syllable, as in *station*.
If the syllable has one consonant on each side of /ə/, the first consonant
also guides the last. This favors endings such as /ʃən/ in *motion* and
/bəl/ in *table*.

English phonemes still declare a [partial vowel quantity model](./docs/english-partial-quantity.md)
that recognizes open diphthongs as heavy. Only a config with rule-based stress
that opts in reads it.

## Migrating from generation modes

The generator coins vocabulary entries using the previous lexicon distribution.
Remove `mode` from calls to `generateWord`, `generateWords`, and generators
created with `createGenerator`. JavaScript ignores the old option. With the
built-in English configuration, lexicon seeds reproduce the same words and
traces. To replay an old text seed, run the version that generated it.
To request a short root, use `syllableCount`. A prose application can store
generated entries and decide how frequently to use each one.

For a custom language config, move the lexicon values in the following table and
remove the old mode-specific keys, including any `text` entries. Check custom
overrides carried forward into a spread of the current `englishConfig`.

| Previous setting | Setting for a single profile |
| --- | --- |
| `phonemeLengthWeights.lexicon` | `phonemeLengthWeights` |
| `phonemeToSyllableWeights.lexicon` | `phonemeToSyllableWeights` |
| `generationWeights.onsetLength.rootInitialByMode.lexicon` | `generationWeights.onsetLength.rootInitial` |
| `generationWeights.codaLength.rootFinalByMode.lexicon` | `generationWeights.codaLength.rootFinal` |
| `morphology.templateWeights.lexicon` | `morphology.templateWeights`, including `byRootSyllables` |
| Each affix's `frequencyByMode?.lexicon ?? frequency` | `frequency` |

Each prefix and suffix must have a finite `frequency` of zero or greater.
When an affix has no lexicon override, keep its existing frequency if it meets
that requirement. If an onset or coda profile applied only to text, omit the
corresponding `rootInitial` or `rootFinal` setting from the migrated config.

For `rootRepetition` and `unstressedRootNuclei`, omit any policy that applied
only to text. Keep policies that applied to lexicon generation and remove
their `mode` field. The public `GenerationMode` type has been removed.

## RNG Control

```ts
import { createSeededRng, generateWord } from "@unglish/word-generator";

const rand = createSeededRng(42);
const a = generateWord({ rand });
const b = generateWord({ rand });
```

Use `seed` for one-off deterministic calls, or pass `rand` to control a shared
RNG stream. Each word takes two draws from that stream as its key, and each
generation stage draws from its own stream derived from the key (see
[`docs/stage-random-streams.md`](./docs/stage-random-streams.md)).

## Trace-First Diagnostics

Traces include complete rejection/fallback accounting, distinct executed and
selected attempts, and compact proposal-length distributions. See the
[accounting and parity verification guide](./docs/rejection-accounting.md).

For n-gram or orthography outliers, use `trace: true` and inspect `word.trace`
instead of only checking surface strings.

```ts
import { generateWord } from "@unglish/word-generator";

const word = generateWord({ seed: 42, trace: true });

console.log(word.written.clean);
console.log(word.trace?.summary);
console.log(word.trace?.targetPhonemeCount);
console.log(word.trace?.syllablePlans);
console.log(word.trace?.stages[0]);
console.log(word.trace?.graphemeSelections[0]);
```

For top-down length diagnostics, inspect:

- `trace.targetPhonemeCount` for the planned root phoneme budget
- `trace.syllablePlans` for the per-root-syllable onset/coda budget
- `trace.syllableCount` for the root count; `word.syllables.length` for the
  completed count including selected affix allomorphs

Detailed trace workflow: [`docs/word-trace-diagnostics.md`](./docs/word-trace-diagnostics.md)

Underlying segments and final stress are retained in `word.lexical`; surface
phones remain in `word.syllables`. See [lexical and surface realization](./docs/lexical-realization.md).

## Top-Down Phoneme Targeting

Generation plans roots top-down, then attaches the selected affixes:

1. sample a target root phoneme count,
2. sample a compatible root syllable count,
3. select morphology using the root syllable count,
4. distribute onset and coda budgets and select the root,
5. realize the affixes, including their context-dependent forms, and finish
   pronunciation and spelling.

English uses [audited CMU roots](./docs/cmu-root-reference.md#lexicon-stage-references-phase-2)
for its root shapes and affix rates. For roots with two or more syllables,
initial onset lengths are sampled with the root's phone budget and final coda
length. Root length weights are fitted to the full-CMU finished syllable
distribution.

The built-in English config ships with this wired through:

- `phonemeLengthWeights`
- `phonemeToSyllableWeights`

Custom language configs should provide both tables. They are required parts of
`LanguageConfig`, not optional tuning extras.

Nuclei can opt into explicit base-word segment weights with
`nucleusWordPosition`. See [nucleus edge semantics and migration](./docs/phoneme-edge-contexts.md)
for the distinction from legacy syllable-position weights.

Phonemes can set a `medialCodaMultiplier` for sampling at the end of a non-final
root syllable. See [medial root codas](./docs/phoneme-edge-contexts.md#medial-root-codas).
Use `clusterWeights.boundary` to weight the following onset according to the
[root syllable join](./docs/phoneme-edge-contexts.md#root-syllable-joins).

The default English engine usually shortens medial /ŋk/ before onsets
beginning with /s/. It keeps the join in *prankster* and in contexts where
a later rule can change /s/ to /ʃ/ or /t/. See
[medial coda drops](./docs/phoneme-edge-contexts.md#medial-coda-drops) and
[medial onset alternations](./docs/phoneme-edge-contexts.md#medial-onset-alternations)
for the exceptions and how to disable each rule.

English favors weak vowels in some unstressed root-final syllables
before spelling. The optional `unstressedRootNuclei` policy sets those choices
at the initial and final edges. English sets only the coda-conditioned final
rules. See [the stress-conditioned CMU reference](./docs/cmu-root-reference.md#nuclei-by-stress).

Within this policy, `finalByCoda` matches a source vowel and the entire
sequence of consonants that ends the root. An empty `coda` matches an open
syllable. English favors /iː/ (the vowel in *see*) in open unstressed endings
and favors /ə/ or /ɪ/ before specific consonants. An exact rule replaces the
general final rule for that vowel. Each rule can preserve the vowel after
specified onset sounds with `preserveAfter`, or apply before a stress-neutral
suffix with `beforeNeutralSuffix: true`. Stress, neighboring vowels and
phonotactic restrictions still constrain the choice. Because the generator
makes this choice before spelling, it can change which attempt wins for a seed.

In bare two-syllable words, English can read an initial **e** with the
vowel in *bed* when the original vowel is /ɪ/, carries primary stress and
comes immediately before /k/. The /k/ can belong to either syllable.
For example, seed `918000048` produces *eclute* /ˈɛˌklut/. The rule
also covers **ech-** when the consonant is /k/. It preserves the spelling,
stress and every other sound.

The optional `pronunciation.stressedRootOpening` rule specifies one initial
`letter`, the `following` consonant sound and distinct `source` and `target`
vowels. Omit it to keep the original vowel. It requires an accepted attempt,
`joint-rime-onset`, `fitted-pair-trigram` and no gap spellings.

See [how the selected attempt is replayed](./docs/stage-random-streams.md#replaying-a-selected-vowel).

An affix can use `hostCondition` to restrict which roots it accepts. When
the root fails that check, `hostGroup` gives related affixes priority in
the redraw. English uses this to select among `-tion`, `-sion`, `-ation`,
`-ition` and `-ution`. The last three stress their linking vowel and clear
stress immediately before it. See [affix host conditions](./docs/morphological-hiatus.md#affix-host-conditions).

English uses `openFinalNucleusReplacements` on `-ed`, `-er`, `-est`, `-ery`,
`-ing` and `-able`. When a root ends in an open syllable with /ə/ or /ɑ/, the generator
can choose another vowel before spelling the root. This makes endings such
as `-ied` and `-ier` more common and reduces `ae` across the suffix boundary.
The rule changes pronunciation and can change which attempt wins. It leaves
bare roots and plurals in `-s` alone. Omit this setting on a custom suffix
to keep the original vowel.

After retuning those tables, run:

```bash
npm run analyze:phoneme-length
npm test
```

For distribution claims, capture and compare against the frozen baselines
described in [quality baselines](./docs/quality-baselines.md).

### Root letter-length acceptance

`syllableStructure.letterLengthRelaxedAfter` optionally maps a root syllable
count and spelling length to the zero-based attempt index that opens relaxed
acceptance. The root must match the phoneme target and be inside its outer
letter-length band. English uses the following schedule.

```ts
const letterLengthRelaxedAfter = {
  1: { 2: 5 },
  bare: {
    1: { 1: 0, 2: 0.2, 3: 0.2 },
    2: { 3: 3.35, 4: 2.25, 5: 1.35 },
  },
};
```

The default generator can keep a short spelling such as *at* or *sun* on
the first try for 80% of one-syllable words without affixes. The writer
can also choose a shorter [initial spelling](./docs/fitted-writer.md#initial-spellings)
on that try.
Two-syllable words still give longer spellings the first try.

| Bare word | Letters | First eligible try |
| --- | --- | --- |
| One syllable | 4–6, *a* or *i* | First |
| One syllable | 2 or 3 | First (80%) or second (20%) |
| Two syllables | 6–8 | First |
| Two syllables | 5 | Second (65%) or third (35%) |
| Two syllables | 4 | Third (75%) or fourth (25%) |
| Two syllables | 3 | Fourth (65%) or fifth (35%) |

Only `bare` entries can have a fractional part. It gives the chance of
waiting one extra try. For example, `5: 1.35` opens five-letter spellings
on the second try for 65% of bare two-syllable words and on the third
for 35%. One seeded draw sets all the opening indices for a word. Retries
and spelling checks use the same values. The trace records the resulting
integer index when the schedule admits a spelling.

The global rule admits spellings one letter above the preferred range on
the fourth try. The [standalone vowel rules](./docs/fitted-writer.md#one-letter-words)
license lowercase *a* /eɪ/ and *i* /aɪ/. With affixes, a two-letter
monosyllabic root still waits until the sixth try. A five-letter root with
two syllables waits until the fourth try, and shorter two-syllable roots
can only win as fallbacks.

The `bare` entries override individual lengths for `joint-rime-onset` with
the pair trigram writer and no exact gap spellings. They apply whenever
the word has no affixes, including bare draws with morphology enabled.
The schedule adds an acceptance path alongside the global rule. Each index
must be within the retry budget. The generator uses the schedule's own entries
and checks them against the current band. When creating a custom generator,
clear or revise the schedule if you remove the English letter band or move
scheduled shapes outside it. Fallback ranking still uses the band score.

With the [opt-in sound-first engine](./docs/e3-engine-bakeoff.md#replaying-the-sound-first-experiment),
the chooser can keep a root on the first try when its spelling misses the
preferred range by one letter and stays inside the outer band. For example,
a one-syllable English root such as *rat* can pass at three letters. A listed length uses its configured opening index,
including the sixth try for two-letter monosyllables. Omit the schedule to
use only the global acceptance rules.

### Root repetition

English lowers the chance of three consecutive identical vowel nuclei in
roots of three syllables or more. It also lowers the chance of
the same consonant immediately before and after a syllable's vowel. Both
patterns remain possible. During pronunciation, a separate multiplier lowers the chance of a
vowel reduction that would complete a run of three in the root.

Custom languages can omit `rootRepetition` or set its multipliers in `(0, 1]`,
where `1` keeps the original weight. `matchingCodaOverrides` sets per-phoneme
weights and `preserveCodaInitials` reserves coda starts from redistribution.
English reserves /r/ to avoid increasing the probability of rhotic rimes.
It also reserves commonly generated sibilant and velar nasal starts when
redistributing weight from other consonants.

### Structural root repairs

The English root engines apply `rootRepairs` in the order listed, after drawing the
root syllables and before assigning stress. Omitting the field uses
`DEFAULT_ROOT_REPAIRS`, the historical English sequence. Use `[]` to go
directly from root generation to stress. With `trace: true`, the snapshots
in `word.trace.stages` show when each configured repair ran.

| English repair (`RootRepairId`), in order | What it does |
| --- | --- |
| `repairClusters` | Drops sounds from a coda or onset to resolve a banned syllable boundary. |
| `repairFinalCoda` | Trims a root-final coda until its last sound is allowed. |
| `repairClusterShape` | Enforces cluster lengths, coda voicing agreement and nasal place constraints. |
| `repairHAfterBackVowel` | Drops a lone /h/ onset after an open syllable ending in /ʌ/ or /ʊ/. |

For example, this config keeps the /h/ that English drops from the second
syllable of the legacy-engine word `uence`.

```ts
import { createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig } from "@unglish/word-generator";

const keepH = createGenerator({
  ...englishConfig,
  rootEngine: "legacy-weighted",
  rootRepairs: DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel"),
});
keepH.generateWord({ seed: 1_032_122, morphology: false }).written.clean; // "ohence"
```

## Boundary Policy Config (0.6.0)

Boundary adjustment probabilities moved to a dedicated
`generationWeights.boundaryPolicy` object.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  generationWeights: {
    ...englishConfig.generationWeights,
    boundaryPolicy: {
      equalSonorityDrop: 90,
      risingCodaDrop: 25,
    },
  },
});
```

Breaking change:

- `generationWeights.probability.boundaryDrop` was removed.
- Use `generationWeights.boundaryPolicy.equalSonorityDrop` instead.

## Pronunciation Config

Stress, aspiration, and vowel reduction are declarative under `pronunciation`.
English draws each root's stress pattern in one step from a table fitted to
the dictionary. See [fitted stress](./docs/fitted-stress.md). In English,
`stress.nucleus.secondaryStressBan` keeps secondary stress off schwa and /ɚ/.
Unstressed vowels can reduce in the IPA, including at the end of a root before
a syllabic suffix. The spelling uses the lexical vowel and stress.

A config can use rule-based stress instead. It sets `primary`, `secondary`,
`rhythmic` and `nucleus` together, because `validateConfig` rejects a config
that mixes rules with a fitted table.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  pronunciation: {
    ...englishConfig.pronunciation,
    stress: {
      primary: { type: "penultimate" },
      secondary: {
        enabled: true,
        probability: 30,
        heavyWeight: 70,
        lightWeight: 30,
        candidateWindow: "first-three",
      },
      rhythmic: { enabled: true, probability: 40, requireUnstressedNeighbors: true },
      nucleus: englishConfig.pronunciation.stress.nucleus,
    },
    aspiration: {
      enabled: true,
      targets: [{ segment: "onset", index: 0, manner: ["stop"], voiced: false }],
      rules: [{ id: "word-initial", when: { wordInitial: true }, probability: 100 }],
      fallbackProbability: 0,
    },
  },
});
```

## Development

```bash
npm run check   # lint + typecheck + tests: the core of what CI runs on PRs
npm run dev
```

Additional checks:

- `npm run quality:pr` (compare against the merge base) and `npm run quality:capture` / `npm run quality:compare` (see [quality baselines](./docs/quality-baselines.md))
- `npm run quality:uci` reviews paired pronunciations and their traces from two quality captures. [UCI review packet](./docs/uci-review-packet.md)
- `npm run analyze:phoneme-length`
- `npm run test:perf` checks the local words/sec floor. `npm run perf:compare -- --base <other-checkout>` checks paired generation speed. CI adds `--warn-only` to flag slowdowns on `main`.
- `npm run analyze:phonemes`
- `npm run analyze:trigrams` compares against the [ordinary English spelling reference](./data/cmu/ordinary/README.md), also used for KenLM training.
- `npm run audit:trace`
- `npm run calibrate:phonemes` (recalibrates phoneme gate limits from multi-seed spread; see [`TUNING.md`](./TUNING.md#phoneme-guardrail-ratchet))

See [corpus diagnostics](./docs/corpus-diagnostics.md) for reproducible analyzer
streams, complete distribution metrics, and trace-backed outlier reports.

For frozen baselines and per-step linguistic comparisons, see
[quality baselines](./docs/quality-baselines.md). `npm run quality:pr` regenerates
the merge base and the current checkout with one harness and compares them. The
benchmark preserves traced outputs, source/configuration provenance, and
original/previous-step comparisons.

## Documentation

- Contribution workflow: [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- Agent-specific constraints: [`agents.md`](./agents.md)
- Diagnostics/design docs index: [`docs/README.md`](./docs/README.md)
- Tuning notes and diagnostics: [`TUNING.md`](./TUNING.md)

See [grapheme selection](docs/grapheme-selection.md) for hard constraints, positional scopes, and explicit fallbacks.

See [sound-specific consonant doubling](docs/phoneme-aware-doubling.md) for the English realization policy, custom rules, and the explicit legacy opt-out.
