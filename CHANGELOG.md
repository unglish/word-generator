# Changelog

## Unreleased

### Breaking changes

- Word generation now uses the previous lexicon profile. Remove the `mode`
  option and imports of `GenerationMode`. Use the version that produced a
  word to replay historical seeds and traces exactly.
- Custom language configs take one set of length, root-edge, and morphology
  weights. The demo and command-line diagnostics use that same profile.
  See the [config migration table](./README.md#migrating-from-generation-modes).
- English draws each root's stress pattern in one step from a table fitted to
  the dictionary (#640). Rule-based stress (`primary`, `secondary`, `rhythmic`,
  `syllableWeight`, `strategy`), `ot-stress`, and `syllable-weight` have been
  removed; `validateConfig` rejects those keys on `pronunciation.stress`.
  About half of English seeds give a different pronunciation and
  nearly a third a different spelling. English traces of roots with two or
  more syllables record `fittedStress` instead of `stressWeight`. See
  [fitted stress](./docs/fitted-stress.md).

- English no longer chooses roots by written length, and the letter-length band
  has been retired. `validateConfig` rejects `syllableStructure.letterLengthTargets`
  and `syllableStructure.letterLengthRelaxedAfter`. Bare root lengths are closer
  to the dictionary's at one to three syllables, and generation is faster.
- A config names the sound tables its root engine draws from in `fittedRoots`,
  and the spelling tables its writer draws from in `fittedSpellings`. Configs
  spread from `englishConfig` have them already. A config built from scratch
  must set both fields: `joint-rime-onset` and `fitted-pair-trigram` used the
  English tables without saying so.
- The limits on starting a root with `gn`, `kh`, `pf` or `ph`, or with an `x`
  for "z", are now config settings: `writtenFormConstraints.initialSpellings`
  and `writtenFormConstraints.wordStartOnly`. A config that sets its own
  `writtenFormConstraints` must copy them to keep them.
- `sonorityConstraints.exempt` names the sounds that may break the sonority
  order where two syllables join, as "s" does in *monster*. The setting had no
  effect before, and the package always allowed /s/. English lists `["s"]`. A
  config that sets its own `sonorityConstraints` must list it too, to keep the
  same words. `validateJunction` reads the setting from the config you pass it.
- `checkedVowels` replaces `forbidOpenCheckedFinal`. It lists the vowels that
  cannot end a word, so a variety with other short vowels can name its own.
  See [migrating custom language settings](./README.md#migrating-custom-language-settings).
- `medialOnsetDrops` names the sounds that the root repair
  `repairHAfterBackVowel` drops, and the vowels it drops them after. English
  lists /h/ after /ʌ/ and /ʊ/, which was fixed in code. Without the setting the
  repair drops nothing.
- Omitting `rootEngine` selects `joint-rime-onset`. Omitting `writer` selects
  `fitted-pair-trigram`. These are the only built-in choices. The package
  no longer includes `legacy-weighted`, `sound-first` or its tables, `legacy`,
  `fitted-context-free`, `fitted-pair-bigram` or `legacyEnglishConfig`.
- The default export's `phonemes` object no longer exposes `sonorityLevels`,
  `invalidOnsetClusters`, `invalidCodaClusters`, `invalidBoundaryClusters` or
  `forwardnessToPlaceOfArticulation`. See [migrating phoneme lookups](./README.md#migrating-phoneme-lookups).
- The fitted writer replaces the grapheme inventory and medial onset doubler.
  Remove `graphemes` and `graphemeMaps` and use `fallbackSpellings` for sounds
  outside its table. Remove `gapSpellings` and any
  letter-context rule scoped by `onsetBefore`. Validation also catches
  retired settings supplied by a proxy's `get` trap.
  See [migrating custom language settings](./README.md#migrating-custom-language-settings).
- Remove `clusterWeights`. Single-sound onset bans, non-final coda bans and
  frequency multipliers have no direct replacement. A longer cluster's weight
  can no longer override a `bannedWordFinalCodas` entry. Existing bans can
  change seeded output. See [migrating cluster bans](./README.md#migrating-cluster-bans).
- Syllable-join rules now accept only `place` and `voiced` in `relation`.
  Use `"same"` or `"different"`, or omit the field to allow either.
- Use arrays for `sounds`, `manner`, `place` and `previousCodaSounds` in
  aspiration rules. Boundary transforms reject references to sounds missing
  from the phoneme inventory. Affix rewrites accept regular expressions
  created in another JavaScript realm.
- Removed `nuclearQuantity`, the `finalize_root_spelling` stage, spelling
  budgets and spelling certificates. Traces no longer include `orthography`,
  `spellingBudgets` or the grapheme fields `respelled` and `letterRespelled`.
  [Root selection](./docs/rejection-accounting.md) records only the phoneme
  target as a reason for rejection.
- Removed `clusterLimits.onsetPrependers` and `risingOnset`, `fallingCoda` and
  `minSonorityGap` in `sonorityConstraints` from the config types. They never
  affected output. Values left in a JavaScript config are still ignored.
- The structural events `finalS`, `nasalStopExtension` and `codaExtensionRejected`
  retired with the weighted engine. [Trace root codas](./docs/coda-extensions.md)
  through `engineDraws` and the subsequent boundary and repair steps.
- `WordGenerationOptions.word` has been removed. The generator never read it.

### Changed

- American English words can take a second suffix, as in *painters* and
  *organized*. About 4% do, as in English. Words also end in `-ed`, `-ing` and
  `-s` about as often as English words now. Root lengths are fitted again to
  match. About a quarter of American seeds give a different word. A custom config
  can set `morphology.secondSuffixes`, or set it to `undefined` to keep every word
  to one suffix. See [second suffixes](./docs/second-suffixes.md).
- English roots can start a syllable with a consonant and "y", as in *cute*,
  *few* and *music*. About 2% of English seeds give a different word.
- English roots can end in the soft "th" of *bathe* and *smooth*. About 1% of
  English seeds give a different word.
- English roots can end in the "zh" of *beige* and *garage*. About 0.6% of
  English seeds give a different word.
- English roots can have the "ngw" sound of *language* and *penguin*. About
  0.05% of English seeds give a different word.
- English roots no longer put "h" straight after another consonant, except "n",
  as in *inherit* (before, *redhouse*, *allhep*). About 0.3% of English seeds
  give a different word.
- English words now have as many syllables as ordinary English words do. Root
  lengths used to follow the whole CMU dictionary, names included, which made
  two-syllable words too common. About 38% of English seeds give a different
  word. A word takes 6 to 8% longer to generate on average, because more words
  are long.
- `createGenerator` copies its config. Editing a config, including
  `englishConfig`, no longer changes generators already built from it, or the
  default `generateWord`. Build a new generator to use the edited settings.
- `createWordPool().generateWords` and `generateWordsParallel` stop the calling
  thread far more briefly while they return full `Word` objects, and finish
  sooner. The words are the same. Batches with `trace: true` still return more slowly.
- Word pool workers use much less memory on large batches.
- When several batches run on one word pool, a small one no longer waits until a
  large one is finished. The smallest and the oldest take turns, so the large one
  always finishes too. This includes the pool that `generateWordsParallel`,
  `generateCompactWordsParallel` and `generateWordStringsParallel` share.
- A word pool no longer stops the calling thread while it makes a batch of 17 to
  499 words. Workers that already run make the batch. If none run, the calling
  thread makes it a few milliseconds at a time. A pool with one worker makes
  larger batches that way too. The words are the same, but such batches can now
  finish in another order than the calls.
- The pool that `generateWordsParallel`, `generateCompactWordsParallel` and
  `generateWordStringsParallel` share closes after a minute without use, which
  frees the memory of its workers. The next large batch starts them again. Pools
  from `createWordPool` stay open until you close them.
- Vowel reduction takes its reduced vowels from the config's own phonemes. It
  used the built-in English ones before. English output is unchanged.
- Two root rules go by a sound's features instead of a list of English sounds.
  `postVowelGlideMultiplier: 0` stops every glide in the inventory from
  following a vowel, and the `homorganicNasalStop` repair covers every nasal
  and stop. English output is unchanged.
- English `-al` and `-ous` stress the last root syllable only when it has a long
  vowel, ends in two consonants or already carries the root's main stress.
  Otherwise stress falls one syllable earlier (*speateral* SPEE-ter-uhl). Roots
  ending in a weak `-le` take `-ul-` (*ingulous*). This changes about a quarter
  of 1% of seeded words. Custom suffixes can opt in with
  `Affix.skipLightSyllable`.
- English `-ize`, `-ism` and `-ist` turn the final /k/ of a weak "-ic" root into
  /s/, as `-ity` already did, and all four write it "c" (*hotasticism*,
  *tacity*; before, *hotastickism*, *takity*). This changes about 3 in 10,000
  seeded words. A custom sound rule can ask for a kind of root syllable with
  `MorphophonemicRule.boundarySyllable`.
- English `-ity` shortens /eɪ/, /i:/ and /əʊ/ in the syllable before it, as it
  already did /aɪ/, and writes the short vowel with one letter (*romanity*
  roh-MAN-i-tee; before, *romainity* roh-MAYN-i-tee). It also shortens a long
  vowel that stress repair puts there. This changes about 6 in 10,000 seeded
  words.
- English `-ary` and `-ory` move a main stress that is three or more syllables
  before them. It lands on the last root syllable when that is heavy
  (*thonfiatary* thahn-fee-AYT-er-ee), otherwise one syllable earlier
  (*broisticalary* broy-STI-kuhl-air-ee). This changes about 15 in 100,000
  seeded words. Custom suffixes can opt in with `Affix.pullDistantStress`.
- English can produce standalone *a* /eɪ/ and *i* /aɪ/. A root that matches
  its phoneme target qualifies on the first attempt regardless of spelling.
- The default root engine, `joint-rime-onset`, draws a root's fitted stress
  pattern from its shape plan before any of its sounds, then draws each vowel
  with its weight scaled by how often the dictionary gives that vowel the
  planned stress level (#640). The stress stage applies the planned pattern
  instead of drawing one, and a stressed vowel that has to be replaced becomes
  rare. About three English seeds in four give a different word.
  A planned root's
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
- A new generator uses the tables of a generator still in use when the settings
  behind them are equal. Making several that differ only in `morphology` takes
  far less time and memory. At most four different sets of settings are shared
  at a time. English output is unchanged.
- The dictionary tables in `englishConfig` and `britishEnglishConfig` are
  frozen, so generators no longer copy them. To change a table, spread it into
  a new object.
- Web bundles leave out the parts of the package that an app does not use. An
  app that imports only a helper, such as `toNarrowIpa`, no longer carries the
  word generator, and one that makes only British words no longer carries the
  American tables. No seeded output changes.

### Removed

- The experimental root engine IDs `independent`, `vowel-neighbor`, and
  `joint-rime` are available for replay at tag `archive/issue-555-engine-bakeoff`.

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

### Fixed

- A `bannedNucleusCodaCombinations` rule with `followingOnset` bans a sound only
  right after the vowel. It also banned the sound later in the coda, so a vowel
  that stands only before "r" could not have the ending of *beard*. English words
  do not change. See [the next sound](./docs/root-rime-compatibility.md#the-next-sound).
- English picks each closed syllable's vowel knowing how many consonants will
  follow it. Roots with a long vowel before two consonants fall to about the
  dictionary's rate, so far fewer end like plurals (`ostrutz`) or in "ayks"
  spelled `ax` (`hortax`). About a fifth of English seeds give a different word
  (#484, #671).
- English draws the last vowel and ending of a root from roots of about the same
  length: two, three, or four and more syllables. Two-syllable roots
  now end in "ayt", "eyez" and other long-word endings about half as often. About
  a quarter of English seeds give a different word; one-syllable roots do not
  change.
- English draws the end of most roots of three or more syllables as one piece:
  the last-but-one syllable's vowel and coda plus the whole last syllable. More
  long words end the way dictionary words do. About a quarter of English seeds
  give a different word; one- and two-syllable roots do not change. Traces record
  the piece as a `rootEnding` structural event.
- English roots can have two vowels in a row, as in *radio*, *create* and
  *giant*, about as often as dictionary roots of the same length do (#685).
  They almost never did. The second vowel depends on the first, and stress knows
  which syllables end before a vowel. About three English seeds in ten give a
  different word; one-syllable roots do not change. A spelling of several
  vowel letters no longer comes before a vowel letter that never follows it in
  the dictionary (`peeeecap`, `coiouted`). Custom configs set
  `hiatusPolicy.vowelPairs`; without it they plan as before.
- English no longer writes three of one consonant in a root (*hollle*). It also
  no longer writes a single vowel letter before a double consonant, `ck`, `tch`,
  `dge` or `x` unless a dictionary root does so for the same sound (*yummy* for
  "YOO-mee", *candax* for "KAN-dayks").
  About 1 word in 275 changes spelling, and no pronunciation changes.
- English no longer spells "uhl" as `le` after `r`, `v`, `m`, `n` or `h`, where
  the dictionary doesn't: *modrels*, not *modrles*, and *davel*, not *davle*.
  Words such as *candle* and *giggle* keep it. About 1 word in 1,200 changes
  spelling, and no pronunciation changes.
- English drops a final `le` before *-ly*, as in *gently* (*mottly*, not
  *mottlely*), and writes a weak final `ic` as `ical`, as in *basically*
  (*blatically*, not *blaticly*). About 1 word in 1,500 changes spelling, and
  no pronunciation changes.
- English keeps the `y` of a stressed "eye" before *-ness*, *-ly* and *-less*, as
  in *shyness* (*tryness*, not *triness*). About 1 word in 9,500 changes
  spelling, and no pronunciation changes.
- English doubles a final consonant before *-ery* as it does before *-er*, as in
  *robbery* (*pinseddery*, not *pinsedery*). About 1 word in 200,000 changes
  spelling, and no pronunciation changes.
- English spells the "KYOO" sound with `qu` only where it ends a root, as in
  *queue* (*cudowns*, not *quudowns*). About 1 word in 3,300 changes spelling,
  and no pronunciation changes. A custom config can set the same kind of rule
  with `writtenFormConstraints.letterContexts[].hardBeforeSounds`.
- English no longer writes `y` after a consonant for a "YOO" or "YUR" sound
  (*cursted*, not *kyoursted*), or `uu` for "YOO". Words such as *canyon* keep
  their `y`. About 1 word in 750 changes spelling, and no pronunciation changes.
  A custom config can set the same kind of rule with
  `writtenFormConstraints.letterContexts[].hardAfterConsonantBefore`.
- English writes a silent `e` after a "YOO" sound and a last consonant, as in
  *cute* (*cupe*, not *cup*, for "KYOOP"). About 1 word in 1,900 changes
  spelling, and no pronunciation changes. A custom config can set the same kind
  of rule with `writtenFormConstraints.letterContexts[].hardBeforeLast`.
- English doubles a last consonant before *-al* after a stressed short vowel, as
  in *rebuttal* and *glottal* (*grimmal*, not *grimal*, for "GRIM-ul"). It stays
  single after `e` before `d` or `t`, as in *medal* and *petal*. About 1 word in
  5,000 changes spelling, and no pronunciation changes. A suffix's spelling
  rules now read the stress of the whole word, not of the root alone.
- English also doubles a last consonant after `qu` (*quitting*, not *quiting*),
  where the root starts with its vowel (*upping*, not *uping*), and when it is
  `z` (*whizzed*, not *whized*). About 1 word in 1,300 changes spelling, and no
  pronunciation changes.
- English writes `x` for a lone "k" only before an "s" or "sh" sound, as in
  *exceed* and *anxious* (*ectudes*, not *extudes*, for "ek-TOODZ"), and for
  "ksh" only before "oo", as in *sexual* (*dection*, not *dexon*). About 1 word
  in 1,200 changes spelling. In about 1 in 67,000 the first vowel also changes
  between "ih" and "eh". A custom config can set the same kind of rule with
  `writtenFormConstraints.letterContexts[].hardExceptBeforeSounds`.
- English no longer spells a "y" sound as `c` (*peffius*, not *peffcues*). The
  spellings are learned again with *accurate*, *accuracy* and *inaccuracies*
  read correctly. About 1 word in 1,200 changes spelling, and almost no
  pronunciation changes.
- English no longer writes `uu` for a "w" sound and the vowel after it
  (*scuute*, *squued*). About 1 word in 2,400 changes spelling, and no
  pronunciation changes (#686).
- English starts a root with `x` for a "z" sound only before `e` or `y`
  (*xenon*, *xylophone*) and never after a prefix, so it no longer writes
  *xumpy* or *overxeral*. About 1 word in 4,500 changes spelling, and no
  pronunciation changes.
- English picks each vowel for the whole onset before it, not only the onset's
  last sound. "kw" with the "oo" of *food*, which no dictionary root has, is
  about a fifth as common, and vowels after clusters such as "pr" and "kl" are
  closer to the dictionary's. About one English seed in four gives a different
  word.
- `-ist`, `-ism`, `-ian` and `-ial` drop a root's silent `e` after `gu`, `qu`
  and `ur` too (*orguist*, not *orgueist*), as `-ing` and `-er` already did.
- Config validation catches missing rule entries and non-string sounds in
  root vowel replacements before generation.
- A vowel repair now picks a vowel that English has before the whole consonant
  cluster after it. *transtict* + `-ive` gives *transtictive*, not *transteactive*.
  A vowel outside the fitted tables, such as a custom one or /ɜ/, now appears
  only when a repair has no other choice.
- A sticky affix spelling pattern now runs once per rewrite. The morphology
  trace records an alternation only when spelling or sound changes.
- English starts a root less often with `ph` (one syllable), `gn` (two or more)
  and `kh`, each capped at its share of dictionary roots of that length.
  *phings* is now *fings*, and *phoned* is *foaned*.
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
- Editing a word that the generator returned no longer changes later words.
  Returned sounds shared their `nucleusWordPosition` weights with the
  generator, so a caller who changed those weights changed which vowels later
  words drew. No seeded output changes.

### Breaking Changes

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

- `britishEnglishConfig` generates British English: British spelling and a
  Southern British accent. Import it from
  `@unglish/word-generator/british-english` and pass it to `createGenerator` or
  `createWordPool`. See [British English](./docs/british-english.md).
- `toNarrowPronunciation`, `toNarrowIpa` and `toNarrowPhones` take a
  `chimera-british-v1` profile, which gives British words to the Chimera voice
  without an American "r" in *nurse*. See [narrow IPA](./docs/narrow-ipa.md).
- `createGenerator(config)` returns `generateWords` as well as `generateWord`,
  and `createWordPool({ config })` generates any config's words on worker
  threads. Batches and pools only had the built-in English before. A pool
  rejects a config with a `RegExp` subclass, because worker threads get only a
  pattern's source and flags. Import `generateWord` and `generateWords` from
  the package; the internal file `dist/core/generate.js` no longer has them.
- `pronunciation.prevocalicOnly` lists sounds that are spoken at the end of a
  syllable only when a vowel follows, as British speakers do with "r". The
  spelling and `Word.lexical` keep them. American English does not set it.
- A replacement in a suffix's `openFinalNucleusReplacements` can bring
  consonants with its vowel, as in `["ə", 15, ["r"]]`.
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
- `LanguageConfig.rootRepairs` selects which structural repairs run on a root
  and in what order. Omit it for the default sequence or use `[]` to skip
  pre-stress structural repairs.
- `codaConstraints.bannedOnsetRimeCombinations`: nuclei and coda sounds banned
  after an onset ending in one of `onsetFinal` within a lexical-root syllable.
  Generation and nucleus repairs skip them; affix syllables are exempt (#497).
- `codaConstraints.wholeOnsetRimes`: for each listed whole onset within a
  lexical-root syllable, the only nuclei allowed and the coda sounds banned.
- `VowelReductionRule.codaModifiers`: probability multipliers keyed on the first
  coda consonant, matched with the shared phoneme selector fields (`sounds`,
  `manner`, `place`, `voiced`). English blocks /ɪ/ → /ə/ before /ŋ k g ʃ tʃ dʒ
  v/, so `-ing` stays /ɪŋ/ (#475). Pronunciations change; spelling and random
  draws do not.
- The fitted writer uses `writtenFormConstraints.hardLetters` and
  `letterContexts` to avoid spellings that would suggest a different sound.
- The package exports the `Word`, `Syllable`, `Phoneme`, `WrittenForm` and
  `WordGenerationOptions` types, so a TypeScript caller can name what
  `generateWord` takes and returns.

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

