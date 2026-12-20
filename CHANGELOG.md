# Changelog

## Unreleased

### Breaking changes

- Word generation now uses the previous lexicon profile. Remove the `mode`
  option and imports of `GenerationMode`. With the built-in English config,
  lexicon seeds and RNG streams reproduce their words and traces. Replay
  text seeds with the original generator version.
- Custom language configs take one set of length, root-edge, and morphology
  weights. The demo and command-line diagnostics use that same profile.
  See the [config migration table](./README.md#migrating-from-generation-modes).
- English draws each root's stress pattern in one step from a table fitted to
  the dictionary (#640). `PronunciationConfig.stress` is now
  `StressRules | FittedStressRules`. English's stress is a `FittedStressRules`
  with no `primary`, `secondary`, `rhythmic` or `syllableWeight`. A config
  that spreads `englishConfig.pronunciation.stress` and overrides one rule no
  longer type-checks or validates. Write the whole rule set (`primary`,
  `secondary`, `rhythmic` and `nucleus`) instead. Rule-based stress works as
  before. About half of English seeds give a different pronunciation and
  nearly a third a different spelling. English traces of roots with two or
  more syllables record `fittedStress` instead of `stressWeight`. See
  [fitted stress](./docs/fitted-stress.md).

- English no longer chooses roots by written length.
  `englishConfig.syllableStructure` has no `letterLengthTargets` or
  `letterLengthRelaxedAfter`, so a root is accepted on its first attempt that
  matches the planned sound count. Bare root lengths are closer to the
  dictionary's at one to three syllables, and generation is faster. About a
  fifth of seeds give a different word. A config that spreads
  `englishConfig.syllableStructure` and sets only `letterLengthRelaxedAfter`
  now fails validation; set `letterLengthTargets` too. The
  [README](./README.md#root-letter-length-acceptance) lists the targets
  English used. The fitted writers no longer write an unlicensed
  one-letter whole word such as *y*; see
  [one-letter words](./docs/fitted-writer.md#one-letter-words).
- The `legacy` writer is removed (#669). A config with no `writer` field now
  gets `fitted-pair-trigram` instead of `legacy`, and `writer: "legacy"`
  throws as an unknown writer. `legacyEnglishConfig` is gone. The pipeline no
  longer runs the medial onset doubler or applies `gapSpellings`, in any
  config. Both fields still validate. `doubling.medialOnset` has no effect,
  and a nonempty `gapSpellings` only switches off the pair trigram's one-letter
  words and initial spellings and the `stressedRootOpening` reading. The
  `finalize_root_spelling` stage and its random stream are gone; no other
  stream moves. `trace.orthography` is no longer filled. The
  `test:spelling-certificates:model` and `audit:gap-spellings` scripts are
  removed. English already set `writer: "fitted-pair-trigram"`, so English
  output is unchanged.

### Changed

- English now accepts unaffixed two-syllable spellings as short as *any*
  and *into* during normal selection. Five-letter spellings become eligible
  on the second or third try. The fractional part of a `bare` schedule
  entry gives the chance of waiting one extra try. This changes some seeded
  outputs.
- English can now produce standalone *a* /eɪ/ and *i* /aɪ/. The default
  generator lets two- and three-letter bare monosyllables qualify on the
  first try 80% of the time and on the second try otherwise (#450, #619).
  Roots with affixes keep their previous schedule. Some seeds return
  different words. Custom configs that narrow the English letter bands
  may need to adjust the [bare schedule](./README.md#root-letter-length-acceptance).

- The default root engine, `joint-rime-onset`, draws a root's fitted stress
  pattern from its shape plan before any of its sounds, then draws each vowel
  with its weight scaled by how often the dictionary gives that vowel the
  planned stress level (#640). The stress stage applies the planned pattern
  instead of drawing one, and a stressed vowel that has to be replaced becomes
  rare. About three English seeds in four give a different word.
  `sound-first` and `legacy-weighted` are unchanged. A planned root's
  `trace.fittedStress` records `planned: true`. See
  [fitted stress](./docs/fitted-stress.md#planned-before-sounds).
- Each shipped root engine is built from its own engine config, translated
  once from the generator's language config, plus legality tables and stress
  rules built once and shared with the pipeline. A generator has one config:
  `createGenerator(config)` is unchanged, and root settings such as
  `rootRepairs` and `hiatusPolicy` still take effect through it. English
  output, traces and random draws are unchanged. Next steps are tracked in #594.
- The fitted `joint-rime-onset` engine now takes its onset classes from the
  config's own phoneme features instead of the bundled English list. A config
  that changes a phoneme's manner of articulation can now get different words
  from this engine. So can a config that leaves none of the engine's fitted
  onsets usable, where it falls back to an onset outside the bundled list.
  Adding a sound to the English inventory gives the same words as it did
  before this change.

### Removed

- The experimental root engine IDs `independent`, `vowel-neighbor`, and
  `joint-rime` are available for replay at tag `archive/issue-555-engine-bakeoff`.
  Supported IDs are `joint-rime-onset` and `legacy-weighted`.

### Changed

- English can write medial /k/, /tʃ/, and /dʒ/ as `ck`, `tch`, and `dg`
  after a stressed short vowel, as in *pocket*, *hatchet*, and *badger* (#586).
  Some seeded spellings change. Each word keeps its selected root and pronunciation.
- Root boundary drops and vowel-hiatus bridges now draw from separate random
  streams on each root attempt (#555). This changes some seeded polysyllables.
  Replay a trace with the same generator version, config and options.

- Each generation stage now draws from its own random stream, derived from a
  per-word key, the stage name and the root attempt (#556). Changing how one
  stage draws no longer moves the draws of other stages. Word distributions
  change only within seed noise, but every seeded output changes once.
  `WordTrace.random` (`RandomStreamTrace`) records the scheme and the word's
  key.
- English can accept a phoneme-exact two-letter monosyllable root from the
  sixth proposal (#449). This changes seeded output in lexicon and text mode.

### Fixed

- English generates fewer medial /ŋk/ clusters followed by /s/ (#618).
  The new [medial coda rule](./docs/phoneme-edge-contexts.md#medial-coda-drops)
  can change which root attempt wins and therefore change seeded output.

- English now generates stressed `-ation`, `-ition` and `-ution` and restricts
  bare `-tion` to /k, p/ and bare `-sion` to /n, l/ (#462). This changes
  seeded output, including some other suffix redraws. See the new
  [host groups and stress effect](./docs/morphological-hiatus.md#affix-host-conditions).

- English extends its open root-final /ə/ and /ɑ/ replacement rule to `-ing`
  and `-able` (*deconfaing* → *deconfering*, *practiaing* → *practoring*,
  *eapshaable* → *eapsherable*). Across 200,000 seeds (`0` to `199,999`),
  open /ə/ and /ɑ/ `a+ing` joins fall from 306 to 0 and `a+able` joins from 18
  to 0, changing 569 words (0.28%). Bare words are unchanged.
- English no longer joins a Latinate vowel-initial suffix (`-ous`, `-ive`,
  `-al`, `-ity`, `-ist`, `-ize`, `-ism`, `-ary`, `-ory`, `-ery`, `-ian`,
  `-ial`) to a root that ends in an open vowel other than /ɚ/ (*hysseyal*,
  *deconfyity*, *keynayize*) (#462). Such a root takes a native or
  consonant-initial suffix instead (*hysseys*, *deconfaing*, *keynayable*). Over
  200,000 seeds (`0` to `199,999`) these joins fall from 644 to 0, and 649 words
  (0.32%) change. Bare words, and words where every root attempt fits its planned
  affixes, are unchanged.
- English roots no longer put /i: u eɪ aɪ aʊ əʊ ɔɪ ɜ ʊ/ before /ŋ/
  (*oanxcine* /ˈəʊŋkˌsi:n/, *coonxal* /ˈkʰʊŋks.əl/), which CMU has in one
  ordinary word (*faring*) (#463). This changes about 0.17% of seeded words.
- English writes final `s` spelling /z/ as `zz` before a vowel suffix when
  the root ends in the stressed short-vowel pattern, as in `glazzed` and
  `lozzing` (#529). This changes seeded spellings.
- English now pronounces the suffix `-ery` as /ɚ.i:/ (#477). This changes
  seeded pronunciations of words with this suffix and preserves their spellings.
- English `-ary` and `-ory` follow the stress of the root syllable before
  them (#477, #631). After an unstressed one they keep a full vowel with
  secondary stress, /ˌɛr.i:/ and /ˌɔr.i:/ as in *military* and *category*,
  instead of reducing to /ɪr.i:/. After a stressed one they reduce to /ɚ.i:/,
  as in *binary* and *factory*. Neither suffix moves the root's primary stress
  any more. This changes seeded pronunciations of words with these suffixes.
- English vowel suffixes double final `s` only for /s/, keep final `h` single,
  and write `ck` where final hard `c` needs it, as in *picnicked* (#518).
  This changes seeded spellings.
- English roots favor fewer three-vowel runs and fewer syllables that repeat
  a consonant across the vowel, with positive weights for both patterns
  (#503, #498). This changes seeded output in lexicon mode.
- English words no longer start with /ð/ (*thits* /ðɪts/), which English keeps
  for function words such as *the* and *this* (#511). /ð/ still occurs inside
  words. This changes about 0.1% of seeded words.
- English generation blocks incompatible consonant joins inside roots, such as
  /k.v/ and /p.dʒ/, while retaining joins found in words such as *envy* and
  *silver* (#485). This changes seeded output in lexicon and text mode.
- English roots no longer put an onset ending in /r/ before /ɚ/ or before a
  coda /r/ (*drur* /drɚ/, *brerts* /brɛrts/), which appeared in about 3% of
  lexicon words against about 0.2% in CMU (#497). This changes seeded output in
  lexicon and text mode.
- English words no longer open with /ʊ/ (*oomercited* /ˈʊ.mɚˌsɪ.tʰəd/) or put
  /ʊ/ before a coda /n/ or /m/ (*mooncets* /ˈmʊn.səts/), which English almost
  never does (#500). This changes about 0.8% of seeded words.

### Breaking Changes

- English now uses `joint-rime-onset` to generate roots in text and lexicon
  modes. Existing seeds produce different words. Set `rootEngine` to
  `legacy-weighted` on a copy of `englishConfig` to replay the previous engine.
- Custom configurations derived from `englishConfig` must clear or revise
  `syllableStructure.letterLengthRelaxedAfter` when removing the letter-length
  band or moving a scheduled shape outside it (#449).
- `options.rand` now keys each word instead of feeding individual choices
  (#556). Each word takes exactly two draws from it, so a custom `rand` such as
  `() => 0` no longer picks the first option of every weighted choice, and a
  coarse source limits how many words it can give: each value is read to 32
  bits, so a `rand` with 100 distinct values gives at most 10,000 words. A
  value outside [0, 1) from it now throws a `RangeError`.
- Removed `Grapheme.origin` and the `ORIGINS` export. The codes were unsourced,
  nothing in the generator read them, and a spelling's origin does not
  determine a word's etymology. Generated output is unchanged.

### Added

- `Affix.hostCondition` lists conditions on the root syllable at the join,
  the final syllable for a suffix and the first for a prefix (#462). When the
  root meets none of them, the generator redraws the affix by weight from the
  affixes in the same pool that the root meets, drawing from the attempt's
  `preview_morphology` stream, and keeps the planned affix when none fits.
  `MorphologyTrace.hostRedraws` (`HostRedrawTrace`) records each redraw. See
  [affix host conditions](./docs/morphological-hiatus.md#affix-host-conditions).
- `AffixSyllable.stress: "secondary"` gives an affix syllable its own
  secondary stress. `AllomorphVariant.boundarySyllable` selects an allomorph by
  the stress, nucleus or coda of the root syllable at the join, read before any
  affix's `stressEffect`. A variant needs `phonologicalCondition`,
  `boundarySyllable` or both, and must meet every condition it names. Matching
  variants with a manner or place condition still win over other phoneme
  conditions, which win over a syllable condition alone; a syllable condition
  puts a variant ahead of the others in its rank. `validateConfig` now checks
  allomorph conditions and affix syllable stress.
- `doubling.medialOnset.closureSpellings.forms` lists rules of the exported
  `MedialClosureSpelling` type. A `DoublingRealization` with
  `scope: "medial-closure"` supplies a spelling only after root selection (#586).
  Omit `closureSpellings` to keep ordinary doubling alone, or remove a rule
  from `closureSpellings.forms` to disable just that closure. English uses
  the same /k/ realizations for ordinary and medial `ck`, so removing either
  entry disables both uses for its source letter. Setting `realizations: []`
  disables ordinary doubling and all inherited closures. A custom closure
  can still supply its own replacement with `to`.
- `LanguageConfig.rootRepairs` selects which structural repairs run on a root
  and in what order. Omitting it preserves the historical English sequence on
  both engines. Use `[]` to skip the pre-stress structural repairs.
- `syllableStructure.letterLengthRelaxedAfter` adds an acceptance path for
  in-band, phoneme-exact roots by syllable count and spelling length.
  `SelectionTrace.scheduledRelaxedAfter` records the zero-based opening index
  when the selected root needed the schedule (#449).
- `codaConstraints.bannedOnsetRimeCombinations`: nuclei and coda sounds banned
  after an onset ending in one of `onsetFinal` within a lexical-root syllable.
  Generation and nucleus repairs skip them; affix syllables are exempt (#497).
- `GraphemeTrace.respelled` (type `GraphemeRespelling`): set on a grapheme
  selection when a spelling-budget certificate replaced its whole unit, with the
  replacement form and certificate index. Previously only
  `trace.baseSpelling.certificates` showed the rewrite (#454). Generated output
  is unchanged.
- `VowelReductionRule.codaModifiers`: probability multipliers keyed on the first
  coda consonant, matched with the shared phoneme selector fields (`sounds`,
  `manner`, `place`, `voiced`). English blocks /ɪ/ → /ə/ before /ŋ k g ʃ tʃ dʒ
  v/, so `-ing` stays /ɪŋ/ (#475). Pronunciations change; spelling and random
  draws do not.
- `writtenFormConstraints.hardLetters` (type `HardLetterRespelling`): respell a
  hard consonant letter that its written neighbours would read soft. English
  respells `c` for /k/ before e, i or y, including a suffix's first letter, as
  `ck` after a short single vowel letter and `k` elsewhere (#460). A silent e
  that the suffix drops before a/o/u is not counted (`edical`), and a /k/ that
  `-ity` makes /s/ keeps its `c` (`chacity`). The respell is recorded in
  `repairs`, `baseSpelling.edits` and on the selection as
  `GraphemeTrace.letterRespelled`. Generated output changes.
- `HardLetterRespelling.rootFinal` and `onlyAfterShortVowel`: English also
  respells a root-final /k/ `c` (or `cs`) outside -ic/-ac as `k` after a
  consonant, vowel digraph or long vowel and `ck` after another short vowel,
  and a `ck` that does not follow a short single vowel letter as `k` (#469).
  -ic and -ac stay, including after a vowel of another syllable (*maniac*),
  and so does a bare root-final `c` before a suffix starting with t, a, o or u
  (*action*, *medical*); a root-final `cs` is still respelled there
  (`nadocksal`). `ks-to-x` now
  applies only after a vowel letter, a vowel + `c`, or `n`. Generated output
  changes.

## 0.6.0 - 2026-03-03

### Breaking Changes

- Removed `generationWeights.probability.boundaryDrop`.
- Added `generationWeights.boundaryPolicy.equalSonorityDrop`.
- Added `generationWeights.boundaryPolicy.risingCodaDrop`.
- Consolidated junction validation under `validateJunction` in
  `src/core/junction.ts` and removed legacy write-level junction helper API
  exports.

### Added

- New shared junction module (`src/core/junction.ts`) with SSP violation
  classification and full-coda Rule-1 rising scan.
- New structural trace event `risingCodaBoundaryDrop`.
- Enriched `sspBoundaryDrop` trace payload with `violation` and `preDropCoda`.
- `trace-audit` SSP reporting by violation and per-boundary rates.

