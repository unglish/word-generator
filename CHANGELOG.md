# Changelog

## 0.6.0 - unreleased

npm has 0.5.0. That version had no language configs, so most of the table below
matters only if you used this repository directly. Every seed gives another word
than it did in 0.5.0. To replay an old word, use the version that made it.

### Simpler config and engine

The config holds plain data, and each choice has one shape. The same seed gives
the same word, sounds and spelling as it did before this change. The
[README](./README.md#your-own-language) and the types in
`src/config/language.ts` describe the new shape.

#### Language config

| Before | Now |
| --- | --- |
| `targets.phonemeLengthWeights` and `targets.phonemeToSyllableWeights` | `rootLengths: { sounds: { syllables: weight } }`. Each weight is the old weight of that number of sounds times the share of that syllable count. |
| `enabled: false` in any section | Leave the section out |
| `phonology.phonemeMaps` | Gone. The engine builds them from `phonemes`. |
| `phonology.syllableStructure` and optional `clusterLimits` | `phonology.clusterLimits` with `maxOnset` and `maxCoda`. A nucleus is always one vowel. |
| `phonology.invalidClusters` | `boundaryRules` for joins, `clusterLimits.attestedOnsets` and `attestedCodas` for clusters |
| `phonology.clusterConstraint` | `phonology.boundaryRules`. The coda always loses the sound, so there is no `repair` to choose. |
| `phonology.sonorityHierarchy`, `sonorityConstraints.exempt`, `root.generationWeights.boundaryPolicy` | `phonology.sonority`, with `exempt`, `equalSonorityDrop` and `risingCodaDrop` |
| `phonology.consonantRules` | Gone. `phonology.sonority` turns these checks on together. |
| `codaConstraints.bannedCodas` | Gone. Use `allowedFinal`, `bannedWordFinalCodas` or `attestedCodas`. |
| `phonology.stress: { rule }` | `root.stress: "penultimate"`, for `phonotactics` only |
| `phonology.stress: { fitted, nucleus }` | `root.fittedStress`, for `joint-rime-onset` only, and `phonology.stressBans` with `primaryBan` and `secondaryBan` |
| `phonology.vowelHarmony` | `root.vowelHarmony`, for `phonotactics` only |
| `root.engine` left out | Name it: `"phonotactics"` or `"joint-rime-onset"` |
| `root.generationWeights.onsetLength.rootInitial` | `root.initialOnsetLengths` |
| `root.generationWeights.codaLength.rootFinal` with `counts` and `lengths` | `root.finalCodaCounts` and `root.finalCodaLengths` |
| `root.hiatusPolicy.postVowelGlideMultiplier` and `vowelPairs` | `root.postVowelGlideMultiplier` (`phonotactics`) and `root.vowelPairs` (`joint-rime-onset`) |
| `root.unstressedRootNuclei` | `root.unstressedFinalNuclei`, with one list of `alternations` |
| `root.rootRepairs` | Gone. Leave out a rule to skip its repair. |
| `rootRepetition.minimumNucleusSyllables` and `tripleReductionMultiplier` | Gone. They are always 3 and 0.2. |
| `pronunciation.aspiration.targets`, `rules` and `fallbackProbability` | Five chances: `afterS`, `wordInitial`, `stressed`, `postStressed` and `otherwise` |
| `vowelReduction.reduceSecondaryStress` and `secondaryStressProbability` | Gone. Vowels with secondary stress stay full. |
| `vowelReduction.rules[].codaModifiers` | `keepBefore`, a list of sounds |
| `spelling: { writer: "none" }` | Leave `spelling` out |
| `spelling.writer` left out | Name it: `"direct"` or `"fitted-pair-trigram"` |
| `spelling.writtenFormConstraints` | `oneLetterWords`, `wordStartOnly` and `initialSpellings` move up into `spelling` |
| `hardLetters` and `letterContexts` | `spelling.misreadings`, one list. `hardBefore` is now `before`, and the other conditions lose their `hard` too. |
| `policy` and `maxConsonantLetters` | Gone |

#### Affixes

| Before | Now |
| --- | --- |
| `type` | Gone. An affix is a prefix or a suffix by its list. |
| `phonemes`, `syllableCount` and `syllables` | `sounds`: a list of syllables, or `{ consonants }` for a suffix such as -s |
| `stressEffect: "none"`, `"attract-preceding"`, `"primary"`, `"secondary"` | `{ kind }` with the same name |
| `stressEffect: "primary-no-clash"` | `{ kind: "primary", clearBefore: true }` |
| `skipLightSyllable` | `{ kind: "attract-preceding", skipLight }` |
| `pullDistantStress` | `{ kind: "pull-distant", beyond, weight }` |
| An allomorph's `phonologicalCondition` and `boundarySyllable` | `neighbor` and `syllable`. The first allomorph that fits wins, so put the narrowest first. |
| `morphophonemicRules` with `phonologicalCondition` and `priority` | `soundRules` with `source`. They run in the order you list them. |
| `openFinalNucleusReplacements[].probability` | Gone. The swap always happens. `stress` is now required. |
| `templateWeights.byRootSyllables` | `templateWeightsByRootSyllables` |
| `morphology.boundaryPolicy` | Gone. No consonant is added where an affix joins. |
| `morphology.fittedInflections` and `morphophonemicPolicy` | Gone |

#### Trace

| Before | Now |
| --- | --- |
| `baseSpelling` | `graphemeSelections` for the root and `morphology.parts` for the whole word |
| `summary` | Gone. Read the fields themselves. |
| `attempts`, and `selection` with a reason for each rejected root | `selection.accepted`, `selectedAttempt` and `sizes`. A root is only ever rejected for its number of sounds. |
| `fittedStress` and `stressRule` | `stress`: `{ pattern, probability }` or `{ rule }` |
| `morphology.realization` | `morphology.parts` |
| `morphology.alternations`, `vowelHarmony`, `syllableReduction`, `inflection` and `harmonyRedraws` | Gone. Compare the stages before and after `assembleMorphology`. |
| `risingCodaBoundaryDrop`, `sspBoundaryDrop` and `junctionBoundaryDrop` | `boundaryDrop` with a `reason` |
| `graphemeSelections[].candidates`, `afterCondition`, `afterPosition`, `selected` and `doubled` | `weights`, `roll` and `emitted` |
| `aspirationDecision` with `ruleId`, `roll`, `eligible` and `evaluated` | `rule`, `phoneme`, `probability` and `applied`, for voiceless stops only |

#### Exports

| Before | Now |
| --- | --- |
| `validateConfig` and `validateJunction` | Gone. TypeScript checks a config. |
| `DEFAULT_ROOT_REPAIRS`, `resolveAspirationRules` and `TraceCollector` | Gone |
| `observeWordIdentity`, `observeCmuToken`, `projectIdentityStress`, `projectLegacyArpabet`, `PHONEME_IDENTITY_CONTRACT`, `LEGACY_ENGLISH_IDENTITIES` and their types | Gone |
| `narrowIpaProfile`, `phonesFromWord` and `toNarrowPhones` | Gone. `toNarrowSound` converts one sound. |
| `toNarrowIpa(text, { profile })` and `toNarrowPronunciation(word, { profile })` | The second argument is the profile's name. `darkL` and `stripFleeceLength` are gone. |
| `createWordPool({ unref })` | Gone. Idle workers never keep a program running. |
| `phonemes.phonemeMaps` on the default export | Gone. Use `phonemes.phonemes`. |
| `registerRootEngine` and `registerWriter`, reached through `dist/` | Gone |
| Types `AspirationRules`, `SonorityHierarchy`, `StressRule`, `StressNucleusRules`, `UnstressedRootNuclei`, `MorphologyWrittenPart` | `AspirationChances`, `SonorityRules`, `FixedStressRule`, `StressBans`, `UnstressedFinalNuclei`, `WrittenPart` |
| Types `HardLetterRespelling` and `LetterContextRespelling` | `Misreading` |

#### What you can no longer do

- Get an error message for a bad config. TypeScript's types check it now. From
  JavaScript, a mistake can give odd words or an error deep in the engine.
- Plug in your own root engine or writer. To spell words your own way, leave
  `spelling` out and read `word.lexical`.
- Change a config after you pass it to `createGenerator`. It is not copied, so
  make a new config object and a new generator.

### Speed

- A word takes almost twice as long to make: 4.1 to 4.6 seconds for 10,000
  words, where it took 2.3 to 2.5 (Node 22, four cores). The first word comes
  slightly sooner. Loading the package and making one word takes about 0.25
  seconds instead of 0.29.

### Breaking changes since 0.5.0

- The default export no longer has `graphemes`. Its `phonemes` no longer has
  the sonority levels and the lists of invalid clusters.
- `options.rand` makes a key for each word instead of each choice (#556). A word
  takes exactly two numbers from it, so `() => 0` no longer picks the first
  option everywhere. A number outside 0 up to 1 throws a `RangeError`.
- The options `word` and `mode` are gone. `word` was never read.
- `Grapheme.origin` and `ORIGINS` are gone. Nothing used them.

### Added

- `createGenerator(config)` makes words in any language you describe. Import it
  from `@unglish/word-generator/core` to leave English out of your bundle.
- `generateWords` makes a batch. `@unglish/word-generator/parallel` makes
  batches on worker threads.
- British English, from `@unglish/word-generator/british-english`. See
  [British English](./docs/british-english.md).
- `toNarrowIpa`, `toNarrowPronunciation` and `toNarrowSound` write the finer IPA
  that speech engines read. See [narrow IPA](./docs/narrow-ipa.md).
- `trace: true` records how a word came about. See the
  [trace guide](./docs/word-trace-diagnostics.md).
- American English words can take a second suffix, as in *painters*. See
  [second suffixes](./docs/second-suffixes.md).
- The package exports the types of words, configs and traces.

### Changed

- Each stage draws from its own random stream (#556). A change to one stage no
  longer moves the draws of the others. See
  [random streams](./docs/stage-random-streams.md).
- Root lengths, sounds, stress and spellings are fitted to dictionary counts of
  ordinary English words. See [fitted stress](./docs/fitted-stress.md) (#640)
  and [the fitted writer](./docs/fitted-writer.md).
- A root is chosen by its number of sounds, never by its number of letters.
- Roots can have "y" after a first consonant (*cute*), the soft "th" of
  *bathe*, the "zh" of *beige*, the "ngw" of *penguin* and two vowels in a row
  (*radio*, #685).
- Long roots draw their last vowel but one and last syllable as one piece, so
  more of them end as dictionary words do.
- A vowel is chosen with the whole onset before it and the number of consonants
  after it in mind, so fewer roots end like plurals (`ostrutz`, #484, #671).
- English writes `ck`, `tch` and `dg` inside a root after a stressed short
  vowel, as in *pocket*, *hatchet* and *badger* (#586).

### Fixed

Sounds:

- Words no longer start with the "th" of *the* (#511) or the vowel of *book*
  (#500).
- Roots no longer join consonants that English keeps apart, such as /k.v/
  (#485), put "h" straight after a consonant other than "n", put long vowels
  before "ng" (#463), or repeat an "r" across a vowel (`drur`, #497).
- Fewer roots have three vowels in a run or repeat a consonant across a vowel
  (#498, #503).
- `-ing` keeps its vowel (#475), and `-ery` is two syllables (#477).

Stress:

- `-al` and `-ous` skip a light syllable, `-ary` and `-ory` follow the stress
  before them (#477, #631), and `-ation`, `-ition` and `-ution` carry the main
  stress themselves (#462).

Spelling:

- No three of one consonant (`hollle`), no `uu`, and no single vowel letter
  before a double consonant unless the dictionary has it for that sound.
- `le` for "uhl" only where the dictionary writes it: *modrels*, not *modrles*.
- `qu`, `x` and `y` only where a reader would hear the right sound: *cudowns*,
  not *quudowns*.
- Roots start less often with `ph`, `gn` and `kh`, and with `x` for "z" only
  before `e` or `y` at the start of a word.
- A last consonant doubles before more suffixes, as in *glottal*, *quitting*,
  *upping* and *whizzed*. Final `c` takes a `k`, as in *picnicked* (#518, #529).
- A final `le` drops before `-ly`, a weak final `ic` becomes `ical`, and the `y`
  of *shyness* stays.
- `-ity`, `-ize`, `-ism` and `-ist` soften a weak final "ic" (*hotasticism*), and
  `-ity` shortens the vowel before it (*romanity*).

Suffixes:

- A suffix that starts with a vowel no longer follows an open "uh" or "ah", and
  Latin ones no longer follow other open vowels (#462). See
  [suffixes after a vowel](./docs/morphological-hiatus.md).

Returned words:

- A returned word owns its phonemes, so a sound you edit in one word does not
  show up in `word.lexical` or in later words.
