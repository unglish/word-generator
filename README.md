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
the same seeded stream. For a config of your own, `createGenerator(config)`
returns the same two functions.

### British English

The package generates American English unless you give it another config. The
British one has an entry point of its own, so its tables load only when you
import them.

```ts
import { createGenerator } from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";

const { generateWord, generateWords } = createGenerator(britishEnglishConfig);
```

[British English](./docs/british-english.md) shows what differs.

### Parallel batch generation (Node.js)

For large batches in Node.js, import `@unglish/word-generator/parallel`. It is
kept separate from the main browser-safe entry point and produces output
identical to `generateWords` by pre-drawing per-word stream keys on the main
thread before distributing shards across `worker_threads`.

```ts
import {
  closeWordPool,
  createWordPool,
  generateCompactWordsParallel,
  generateWordsParallel,
  generateWordStringsParallel,
} from "@unglish/word-generator/parallel";

const pool = createWordPool(); // defaults to min(availableParallelism(), 8)
try {
  const words = await pool.generateWords(50_000, { seed: 42 });
  const compact = await pool.generateCompact(100_000, { seed: 42 }); // { clean, hyphenated, pronunciation }
  const strings = await pool.generateStrings(100_000, { seed: 42 }); // clean spellings only
  console.log(words.length, compact.length, strings.length);
} finally {
  await pool.close();
}

// Or use the shared lazy pool. It never keeps your program alive, and it closes after a minute without use:
const more = await generateWordStringsParallel(100_000, { seed: 42 });
await generateCompactWordsParallel(10_000, { seed: 42 });
await generateWordsParallel(10_000, { seed: 42 });
await closeWordPool();
```

A pool makes the same words as `generateWords` unless you give it a config, as
in `createWordPool({ config })`. The pool and its workers use the same copy of
the settings resolved at pool creation, including stress rules and vowel bans
supplied by getters. Patterns in it must be plain `RegExp`s, because worker threads get only a
pattern's source and flags.

`generateStrings` and `generateCompact` transfer packed NUL-delimited strings
for maximum batch throughput (~110k–120k words/sec on a 10-core machine), while
`generateWords` returns full nested `Word` objects, more slowly than strings. It
receives them in packed replies of up to 250 words, so it stops the calling
thread only briefly at a time. Words with `trace: true` are not packed. They use
a slower structured clone, so keep large traced corpora worker-side.

The first batch of 500 words or more starts the workers. Smaller batches use
workers that already run. Otherwise the calling thread makes them a few
milliseconds at a time, so your program can do other work in between. When the
shared pool has closed, its workers are gone too. A program that needs them
after quiet minutes should keep its own pool.

## Custom language configs

`createGenerator` and `createWordPool` now require a sectioned config when you
supply one. See [Migrating a flat config](#migrating-a-flat-config) for the
field mapping and a complete example. Calls that use the built-in settings
need no changes.

English uses `joint-rime-onset` to draw root sounds. It uses dictionary
pronunciations to choose vowels in the context of the preceding consonant
and consonant endings in the context of the vowel. Custom language configs
that omit `root.engine` also use `joint-rime-onset`. The engine draws from the
config's `root.fittedRoots`, counts of the sounds in dictionary roots.

Set `root.engine` to `"phonotactics"` to choose sounds from the phoneme
inventory, position weights and sound rules. This engine ignores
`root.fittedRoots` and you can omit it. See [building roots without a root
dictionary](./docs/e3-engine-bakeoff.md#building-roots-without-a-root-dictionary)
for a two-syllable example. You can also choose a
[stress rule](./docs/pronunciation-config-migration.md#stress-schema) without a dictionary.

### Starting without English data

Import `createGenerator` and `LanguageConfig` from `@unglish/word-generator/core`
to build a language without loading English sounds, rules or dictionary tables.
The main entry point and the worker pool still include English.

[Tamiku](./examples/tamiku.mts) is a complete invented language. Each syllable
has one consonant and one vowel. Tamiku allows /ta/ and /ki/ and forbids /ti/.
It stresses the second-to-last syllable and writes one letter per sound.
After building the package, run `node examples/tamiku.mts` with Node 24.
Seed 42 prints `lamupaki la.muˈpa.ki`.

The example uses the engine's single-phoneme nucleus and stress rules. It
doesn't model tone or cover every human sound inventory.

### Vowel harmony

In some languages, such as Finnish, certain vowels never share a root. List
them as groups in `phonology.vowelHarmony`:

```ts
const vowelHarmony = { groups: [["a", "o", "u"], ["æ", "ø", "y"]] };
```

A root takes its vowels from one group. Vowels outside every group are neutral
and go with any of them. Counterparts share a position in their lists, so a
suffix listed as /næ/ becomes /na/ after a root with /a/, /o/ or /u/. After a
root with only neutral vowels, the word takes the suffix's group: the suffix
keeps the vowels you listed, and a second suffix follows it. Prefixes never
change. List all of a suffix's vowels from one group, including those in its
other forms and its sound rules.

[Tyvelä](./examples/tyvela.mts) is an invented language with this rule. Run it
with `node examples/tyvela.mts`. With `trace: true`,
`word.trace.morphology.vowelHarmony` lists each suffix that changed.

Harmony needs the `phonotactics` engine. Suffixes also need the direct writer or
no writer, because fitted spelling uses each suffix's fixed letters. The rule
covers one contrast, so it can't also match lip rounding as Turkish does. It
applies to `word.lexical`, before any vowel reduction you configure.

### Choosing a spelling

Omit `spelling` or set `spelling: { writer: "none" }` for pronunciation alone.
Read `word.pronunciation` for IPA and `word.lexical` for the underlying sounds.
Both `word.written.clean` and `word.written.hyphenated` are empty strings.
Use full or compact batches for this mode. A spelling-only batch returns empty strings.

This four-sound language writes /ka.mu.ma/ as `kamuma`.

```ts
const spelling = {
  writer: "direct",
  mapping: { k: "k", a: "a", m: "m", u: "u" },
} as const;
```

Give every inventory sound a nonempty spelling. For example, changing
`k` to `"kh"` writes the same word as `khamuma`. The direct writer maps the
whole lexical word, including affixes, before aspiration and vowel reduction.
It ignores dictionary tables and written affix rules.

English uses `fitted-pair-trigram`. This is also the default when you supply a
`spelling` section and omit `writer`. It draws from `spelling.fittedSpellings`,
counts of how dictionary roots spell their sounds. It
[limits initial `kh`, `pf` and `ph`](docs/fitted-writer.md#initial-spellings)
when the dictionary lacks evidence for the following sound.
The [writer guide](docs/writer-seam.md) explains how to read `trace.writer`
and follow each sound through to its spelling.

A config spread from `englishConfig` has the English counts in `root.fittedRoots`,
`phonology.stress.fitted` and `spelling.fittedSpellings`. The package's own counts
are frozen. To change some, spread them into a new object.

If you request `independent`, `vowel-neighbor` or `joint-rime`, the error links
to the [five-engine archive](https://github.com/unglish/word-generator/tree/archive/issue-555-engine-bakeoff)
where you can replay those experiments.

### Affixes and root length

By default generation includes morphology when the active config enables it.
Pass `{ morphology: false }` for bare root forms.

Default English chooses each suffix by the length, stress and ending of the
root, from dictionary counts. A root like *activate* often takes `-ed` or `-ing`,
and one like *ceiling*, *native* or *artist* never does. You can replace or
disable the [suffix table](./docs/fitted-suffixes.md) in the morphology config.
About 4% of words take a [second suffix](./docs/second-suffixes.md), like *painters*.
The older [-ed, -ing and -s choice](./docs/fitted-inflections.md) is opt-in.

`syllableCount` requests an exact **root** count from 1–7. Affixes add to that count: a one-syllable root plus `-ing` has two syllables;
`un-` plus a one-syllable root plus `-ness` has three. There is no final-word
syllable ceiling. With automatic length, the configured phoneme and syllable
targets also describe the root. A requested count draws the root's target
phoneme count from the configured lengths conditioned on that count
(`targets.phonemeLengthWeights` × `targets.phonemeToSyllableWeights`), so a requested
monosyllable is as long as an automatic one.

Affixes no longer consume the requested count or shorten the planned root.
The root-budget change affected morphology-enabled seeded words. Seeded
generation is deterministic within the same version and configuration.

English skips the consonant-letter cap on affixed words under its
[`preserve-phones` policy](./docs/spelling-coverage-policy.md). When enabled
in a custom config, the cap treats `w` as a consonant and `y` as a vowel
except before a vowel (`yet`, `yawn`).

English draws root stress from a [fitted table](./docs/fitted-stress.md).
When an unstressed final syllable starts with one consonant, the default
engine chooses it using stress, the preceding sound and the number of
consonants planned at the end. For example, after /eɪ/ the engine favors
/ʃ/ when one consonant will close the syllable, as in *station*.
If the syllable has one consonant on each side of /ə/, the first consonant
also guides the last. This favors endings such as /ʃən/ in *motion* and
/bəl/ in *table*.

## Migrating from generation modes

The generator coins vocabulary entries using the previous lexicon distribution.
Remove `mode` from calls to `generateWord`, `generateWords`, and generators
created with `createGenerator`. JavaScript ignores the old option. For an
exact replay of older words and traces, use the version that generated them.
To request a short root, use `syllableCount`. A prose application can store
generated entries and decide how frequently to use each one.

For a custom language config, move the lexicon values in the following table and
remove the old mode-specific keys, including any `text` entries. Check custom
overrides carried forward into a spread of the current `englishConfig`.

| Previous setting | Setting for a single profile |
| --- | --- |
| `phonemeLengthWeights.lexicon` | `targets.phonemeLengthWeights` |
| `phonemeToSyllableWeights.lexicon` | `targets.phonemeToSyllableWeights` |
| `generationWeights.onsetLength.rootInitialByMode.lexicon` | `root.generationWeights.onsetLength.rootInitial` |
| `generationWeights.codaLength.rootFinalByMode.lexicon` | `root.generationWeights.codaLength.rootFinal` |
| `morphology.templateWeights.lexicon` | `morphology.templateWeights`, including `byRootSyllables` |
| Each affix's `frequencyByMode?.lexicon ?? frequency` | `frequency` |

Each prefix and suffix must have a finite `frequency` of zero or greater.
When an affix has no lexicon override, keep its existing frequency if it meets
that requirement. If an onset or coda profile applied only to text, omit the
corresponding `rootInitial` or `rootFinal` setting from the migrated config.

For `root.rootRepetition` and `root.unstressedRootNuclei`, omit any policy that applied
only to text. Keep policies that applied to lexicon generation and remove
their `mode` field. The public `GenerationMode` type has been removed.

## Migrating a flat config

Keep `id` and `name` at the top level. Move the other fields into the sections
below. `morphology` and `spelling` are optional. There is no flat input format or automatic
conversion. The validator also rejects old top-level overrides on a new config.

| Section | Fields |
| --- | --- |
| `phonology` | `phonemes`, `phonemeMaps`, `sonorityHierarchy`, `syllableStructure`, `invalidClusters`, `clusterLimits`, `clusterConstraint`, `sonorityConstraints`, `codaConstraints`, `checkedVowels`, `medialOnsetDrops`, `bannedWordFinalCodas` and `stress` from `pronunciation.stress` |
| `root` | Rename `rootEngine` to `engine`. Move `fittedRoots`, `generationWeights`, `hiatusPolicy`, `rootRepairs`, `medialCodaDrops`, `medialOnsetAlternations`, `unstressedRootNuclei` and the sound selection fields of `rootRepetition`. |
| `targets` | `phonemeLengthWeights` and `phonemeToSyllableWeights` |
| `morphology` | Keep the existing section, including its affix and boundary settings. |
| `pronunciation` | Keep `aspiration`, `vowelReduction`, `prevocalicOnly` and `stressedRootOpening`. Move `tripleReductionMultiplier` here under `rootRepetition`. |
| `spelling` | Keep `writer`, `fittedSpellings`, `writtenFormConstraints` and `fallbackSpellings` for fitted spelling. For direct spelling, set `writer` to `"direct"` and supply `mapping`. |

If you set `rootRepetition.minimumNucleusSyllables`, copy it to both
`root.rootRepetition` and `pronunciation.rootRepetition` to keep the same
threshold for choosing sounds and reducing vowels. Both default to three.

When overriding English settings, copy the section you change. For example,
to ban a final /ns/ while keeping the existing bans, move the old top-level
`bannedWordFinalCodas` override into `phonology`:

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const { phonology } = englishConfig;
const generator = createGenerator({
  ...englishConfig,
  phonology: {
    ...phonology,
    bannedWordFinalCodas: [...(phonology.bannedWordFinalCodas ?? []), ["n", "s"]],
  },
});
```

## Migrating custom language settings

Custom languages now opt in to the following English sound rules. Both
built-in English varieties already set them.

- `pronunciation: {}` leaves stops unaspirated. To keep the old probabilities,
  supply `pronunciation.aspiration` from the English config.
- Without `root.hiatusPolicy`, the shape planner allows adjacent vowels and
  the generator inserts no consonant between them. To keep the old guard,
  set `planGuardProbability` to 98, `postVowelGlideMultiplier` to 1 and
  `fallbackBridgeOnsets` to `[["h", 100]]` in that policy if /h/ is an onset.
  Set `morphology.boundaryPolicy.fallbackBridgeOnsets` separately for affixes.
- Each setting under `phonology.consonantRules` defaults to `false`. Set all
  five to `true` to keep the old checks. Explicit bans and allowed cluster
  lists still apply independently.

| Setting | What it checks |
| --- | --- |
| `avoidClusterRepetition` | Repeated sounds inside a cluster, allowing nonadjacent repeats in attested coda extensions |
| `onsetSonority` | Rising sonority, place and stop restrictions in unlisted starting clusters |
| `codaSonority` | Falling sonority and permitted exceptions in ending clusters |
| `junctionSonority` | Sonority across a syllable boundary with at least three consonants |
| `junctionArticulation` | Repeated consonants and combinations of place, manner and voicing across syllables |

`validateConfig` and `createGenerator` reject these retired settings, including
values supplied by an object spread or a proxy's `get` trap.

| Retired setting | Migration |
| --- | --- |
| `graphemes` and `graphemeMaps` | Remove both fields. For each sound missing from the fitted writer table, put its most frequent spelling from the old inventory in `spelling.fallbackSpellings`. |
| `gapSpellings` | Remove the field, even an empty list. A nonempty list previously disabled one-letter words, initial spelling limits and `pronunciation.stressedRootOpening`. These features now run independently. |
| `writtenFormConstraints.letterContexts[].onsetBefore` | Remove the entire scoped rule to keep the fitted writer's previous behavior. Removing just the condition applies the rule to every matching spelling. |
| `clusterWeights` | Filter `phonology.clusterLimits.attestedOnsets` for onsets with two or more sounds. Use `phonology.bannedWordFinalCodas` for final coda bans and `phonology.clusterConstraint` for syllable joins. Single-sound onset bans, non-final coda bans and frequency multipliers have no direct replacement. See [migrating cluster bans](#migrating-cluster-bans). |
| `forbidOpenCheckedFinal` | List the vowels that cannot end a word in `phonology.checkedVowels`. In place of `true`, use `["ɪ", "ɛ", "æ", "ʌ", "ʊ"]`. In place of `false`, omit both fields. |
| `syllableStructure.letterLengthTargets` and `letterLengthRelaxedAfter` | Remove both keys. Root selection uses phoneme counts. |
| Legacy stress settings and `pronunciation.stress.nucleus.unstressedNucleusBoost` | Choose a [fixed rule or fitted stress](./docs/pronunciation-config-migration.md#stress-schema). Keep only `stressedNucleusBan` and `secondaryStressBan` in `nucleus`. |

Use the defaults for `root.engine` and `spelling.writer` or name `joint-rime-onset` and
`fitted-pair-trigram` explicitly. Omit `spelling.fallbackSpellings` if the table covers
every sound. Each fallback must be a non-empty string. English uses `e` for
/ɜ/. To keep a custom spelling such as `ir`, set
`fallbackSpellings: { ...englishConfig.spelling.fallbackSpellings, "ɜ": "ir" }`.

If your config sets its own `phonology.sonorityConstraints`, give it `exempt: ["s"]` to
keep the same words. The list names the sounds that may break the sonority
order, as /s/ does in *monster*. It had no effect before, and /s/ was always
allowed. Any other sound you had listed is now allowed too.

If you remove a phoneme, also remove it from the selectors in inherited
affix rules. Validation now checks the sounds named by each boundary transform.
In a transform's `boundarySyllable`, an empty `stress`, `sounds`, `manner` or
`place` list makes that condition match nothing. Other conditions can still
match. Omit a list to leave that property unrestricted.

Global and sticky regular expressions in affix rules start each match and
replacement at the beginning of the string. Generation restores the caller's
`lastIndex` even if a rule throws. If a `RegExp` subclass stores private state,
keep `lastIndex` writable so the rule can use the original instance. Frozen
patterns need a constructor that preserves any private state when called with
`(pattern, flags)`.

### Migrating cluster bans

To migrate the English **onset ban** `clusterWeights.onset["s,t"] = 0`,
remove every onset starting with /st/, including /str/, from the inventory.
The engine checks `attestedOnsets` only for clusters of two or more sounds.
Even an empty list still allows /s/ by itself.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const limits = englishConfig.phonology.clusterLimits!;
const generator = createGenerator({
  ...englishConfig,
  phonology: {
    ...englishConfig.phonology,
    clusterLimits: {
      ...limits,
      attestedOnsets: limits.attestedOnsets!.filter(([a, b]) => a !== "s" || b !== "t"),
    },
  },
});
```

Review **final coda bans** in `phonology.bannedWordFinalCodas` even if you inherited
all the old weights from `englishConfig`. For example, adding `["s"]` now
blocks both /s/ and /ts/ in a root's final coda. The old English weight for
/ts/ used to exempt it from that ban. A suffix can still add /s/ after the
root is generated.

A [syllable join](./docs/phoneme-edge-contexts.md#root-syllable-joins) ban on
`["n", "t"]` applies to /n/ followed by /t/ across syllables. It still allows
/nt/ inside a single coda. In a join rule, omit `sounds` to match any sound
or use `[]` to match none. Set `relation.place` or `relation.voiced` to
`"same"` or `"different"`. Omit the field to allow either.

### Migrating phoneme lookups

The default export still provides `phonemes.phonemes` and `phonemes.phonemeMaps`.
Five lookups on its `phonemes` object have been removed.

| Removed lookup | Migration |
| --- | --- |
| `sonorityLevels` | Use `englishConfig.phonology.sonorityHierarchy`. Add the phoneme's manner and place values (zero if missing), plus `voicedBonus` if voiced and `tenseBonus` if tense. |
| `invalidOnsetClusters`, `invalidCodaClusters`, `invalidBoundaryClusters` | `englishConfig.phonology.invalidClusters` holds the current pattern strings. All three English lists are empty. Keep a copy of the old regular expressions if you need their exact matches. |
| `forwardnessToPlaceOfArticulation` | Supply your own place rankings if your application uses forwardness. The package no longer assigns those scores. |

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
The only rejection reason is `phonemeTarget`. Letter penalties, warmup
criteria, `scheduledRelaxedAfter` and `trace.spellingBudgets` have been removed.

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
length. Root length weights are fitted so that finished words have the syllable
counts of [ordinary English words](./data/cmu/ordinary/README.md).

The built-in English config ships with this wired through:

- `targets.phonemeLengthWeights`
- `targets.phonemeToSyllableWeights`

Custom language configs should provide both tables. They are required parts of
`LanguageConfig`, not optional tuning extras.

Nuclei can opt into explicit base-word segment weights with
`nucleusWordPosition`. See [nucleus edge semantics and migration](./docs/phoneme-edge-contexts.md)
for the distinction from legacy syllable-position weights.

The fitted engine draws [medial root codas](./docs/phoneme-edge-contexts.md#medial-root-codas)
from its rime tables. The former `medialCodaMultiplier` has no effect on those draws.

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
phonotactic restrictions still constrain the choice. The writer sees the
resulting vowel before drawing the spelling.

In bare two-syllable words, English can read an initial **e** with the
vowel in *bed* when the original vowel is /ɪ/, carries primary stress and
comes immediately before /k/. The /k/ can belong to either syllable.
For example, seed `918000048` produces *eclute* /ˈɛˌklut/. The rule
also covers **ech-** when the consonant is /k/. It preserves the spelling,
stress and every other sound.

The optional `pronunciation.stressedRootOpening` rule specifies one initial
`letter`, the `following` consonant sound and distinct `source` and `target`
vowels. Omit it to keep the original vowel. It requires an accepted attempt,
`joint-rime-onset` and `fitted-pair-trigram`.

See [how the selected attempt is replayed](./docs/stage-random-streams.md#replaying-a-selected-vowel).

An affix can use `hostCondition` to restrict which roots it accepts. When
the root fails that check, `hostGroup` gives related affixes priority in
the redraw. English uses this to select among `-tion`, `-sion`, `-ation`,
`-ition` and `-ution`. The last three stress their linking vowel and clear
stress immediately before it. See [affix host conditions](./docs/morphological-hiatus.md#affix-host-conditions).

A suffix with `stressEffect: "attract-preceding"` stresses the root syllable
before it. Set `skipLightSyllable` to stress one syllable earlier when that
syllable is light, as English does for `-al` and `-ous` (*personal*, but
*parental*). List the `longVowels` that make a syllable heavy, and any
`rhoticVowels` that count as a vowel and a consonant. A root already stressed
on its last syllable keeps that stress.

A suffix with `stressEffect: "none"` can set `pullDistantStress` to move only a
main stress that is more than `beyond` syllables before it. The stress lands by
the same `weight`. English `-ary` and `-ory` use it with `beyond: 2`, so
*moment* keeps its stress in *momentary*, but *document* gives *documentary*.

A rule in `morphophonemicRules` changes the root sound beside an affix, as
`-ity` turns /k/ into /s/. Set its `boundarySyllable` to apply it only next to
certain root syllables. English softens any final /k/ before `-ity` (*opacity*),
but only a weak "-ic" before `-ize`, `-ism` and `-ist` (*criticize*, but
*monarchist*).

English uses `openFinalNucleusReplacements` on `-ed`, `-er`, `-est`, `-ery`,
`-ing` and `-able`. When a root ends in an open syllable with /ə/ or /ɑ/, the generator
can choose another vowel before spelling the root. This makes endings such
as `-ied` and `-ier` more common and reduces `ae` across the suffix boundary.
The rule changes pronunciation and can change which attempt wins. It leaves
bare roots and plurals in `-s` alone. Omit this setting on a custom suffix
to keep the original vowel. A replacement is a vowel, its weight and any
consonants that follow it, so a variety with an "r" in its "er" can list
`["ə", 15, ["r"]]`.

After retuning those tables, run:

```bash
npm run analyze:phoneme-length
npm test
```

For distribution claims, capture and compare against the frozen baselines
described in [quality baselines](./docs/quality-baselines.md).

### Root letter-length acceptance

The generator accepts the first root that matches the planned sound count.
If none matches, it keeps the earliest root closest to the target. Earlier
versions also scored each attempt by its written length and retried until a
spelling fell inside a preferred letter range. That band kept short words
rare, pushed two-syllable roots toward six and seven letters, and changed the
sounds of about one word in five. Without it, bare root lengths are closer to
the dictionary's at one to three syllables.

The [standalone vowel rules](./docs/fitted-writer.md#one-letter-words)
decide which whole words can be one letter. English licenses lowercase *a*
/eɪ/ and *i* /aɪ/.

### Root repetition

English lowers the chance of three consecutive identical vowel nuclei in
roots of three syllables or more. It also lowers the chance of
the same consonant immediately before and after a syllable's vowel. Both
patterns remain possible. During pronunciation, a separate multiplier lowers the chance of a
vowel reduction that would complete a run of three in the root.

Custom languages can omit `root.rootRepetition` or `pronunciation.rootRepetition`
independently, or set the multipliers in `(0, 1]`,
where `1` keeps the original weight. `matchingCodaOverrides` sets per-phoneme
weights and `preserveCodaInitials` reserves coda starts from redistribution.
English reserves /r/ to avoid increasing the probability of rhotic rimes.
It also reserves commonly generated sibilant and velar nasal starts when
redistributing weight from other consonants.

### Structural root repairs

The English root engines apply `root.rootRepairs` in the order listed, after drawing the
root syllables and before assigning stress. Omitting the field uses
`DEFAULT_ROOT_REPAIRS`, the historical English sequence. Use `[]` to go
directly from root generation to stress. With `trace: true`, the snapshots
in `word.trace.stages` show when each configured repair ran.

| English repair (`RootRepairId`), in order | What it does |
| --- | --- |
| `repairClusters` | Drops sounds from a coda or onset to resolve a banned syllable boundary. |
| `repairFinalCoda` | Trims a root-final coda until its last sound is allowed. |
| `repairClusterShape` | Enforces cluster lengths, coda voicing agreement and nasal place constraints. |
| `repairHAfterBackVowel` | Drops a lone onset after an open syllable, where `medialOnsetDrops` names both. English drops /h/ after /ʌ/ or /ʊ/. |

For example, this config keeps the /h/ after open /ʌ/ on seed `16_509`,
producing `cicahering` instead of `lowlavial`.

```ts
import { createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig } from "@unglish/word-generator";

const keepH = createGenerator({
  ...englishConfig,
  root: {
    ...englishConfig.root,
    rootRepairs: DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel"),
  },
});
keepH.generateWord({ seed: 16_509, morphology: false }).written.clean; // "cicahering"
```

## Boundary Policy Config (0.6.0)

Boundary adjustment probabilities moved to a dedicated
`root.generationWeights.boundaryPolicy` object.

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  root: {
    ...englishConfig.root,
    generationWeights: {
      ...englishConfig.root.generationWeights,
      boundaryPolicy: {
        equalSonorityDrop: 90,
        risingCodaDrop: 25,
      },
    },
  },
});
```

Breaking change:

- `generationWeights.probability.boundaryDrop` was removed.
- Use `root.generationWeights.boundaryPolicy.equalSonorityDrop` instead.

## Pronunciation Config

Stress belongs to `phonology`. Aspiration and vowel reduction belong to `pronunciation`.
To stress the second-to-last syllable of every root, set
`phonology.stress` to `{ rule: "penultimate" }`. Both engines also accept
`"first"`, `"last"` and `"none"`. See [stress rules](./docs/pronunciation-config-migration.md#stress-schema)
for how affixes and one-syllable words behave.

English draws each root's stress pattern in one step from a table fitted to
the dictionary. See [fitted stress](./docs/fitted-stress.md). In English,
`phonology.stress.nucleus.secondaryStressBan` keeps secondary stress off schwa and /ɚ/.
Unstressed vowels can reduce in the IPA, including at the end of a root before
a syllabic suffix. The spelling uses the lexical vowel and stress. Legacy
stress keys (`strategy`, `primary`, `secondary`, `rhythmic`, `syllableWeight`)
were retired and are rejected by `validateConfig`.

`prevocalicOnly` lists sounds that end a syllable in speech only when a vowel
follows, as British speakers say *car* without its "r" but keep it in *starry*.
The rule runs last. `word.syllables` and `word.pronunciation` lose the
sound; `word.lexical` and the spelling keep it.

When using the fitted writer, custom phonemes missing from its table need a
spelling in `spelling.fallbackSpellings` (for example, `fallbackSpellings: { ...englishConfig.spelling.fallbackSpellings, x: "kh" }`).

```ts
import { createGenerator, englishConfig } from "@unglish/word-generator";

const generator = createGenerator({
  ...englishConfig,
  phonology: {
    ...englishConfig.phonology,
    stress: {
      ...englishConfig.phonology.stress,
      nucleus: {
        ...englishConfig.phonology.stress.nucleus,
        secondaryStressBan: ["ə", "ɚ"],
      },
    },
  },
  pronunciation: {
    ...englishConfig.pronunciation,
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

[Grapheme selection](docs/grapheme-selection.md) and
[sound-specific consonant doubling](docs/phoneme-aware-doubling.md) describe
the `legacy` writer, which #669 deleted. They are kept as history.
