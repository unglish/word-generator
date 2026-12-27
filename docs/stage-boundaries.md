# Stage boundaries for root engines (X1)

> **Historical design.** These decisions describe the multi-engine
> experiment. See the [root engine guide](./e3-engine-bakeoff.md) and
> [writer interface](./writer-seam.md) for the current pipeline.

Status: **decided 2026-11-29**. S2 introduced swappable engines. The English
config now selects `joint-rime-onset`. Refs
[#555](https://github.com/unglish/word-generator/issues/555).

> **Amended 2026-12-03: engines own their configs.** The `VarietyRules`
> contract below is superseded. A generator still has one config.
> `buildRuntime` builds the legality tables and the stress rules or fitted
> stress table from it once, as a
> `RootPhonology` the engine and the pipeline share. When `createGenerator`
> selects an engine by id, the registry definition's `configFromLanguage`
> translates the rest once into the engine's own config
> (`JointRimeOnsetConfig`, `LegacyWeightedConfig`, or the opt-in `SoundFirstConfig`): repairs, repetition,
> shape weights, bridges and drops. The engine is built as
> `create(engineConfig, phonology)` and reads nothing else. Syllable engines implement `planShape`. Sound-first implements
> `planInterludes` and uses its configured vowel windows and audited onsets
> to derive boundaries. The pipeline keeps its own settings for root targets, morphology
> and spelling and never reads an engine config. #594 tracks splitting the
> config into sections with one owner each. Code references below are from
> the original decision and may be out of date.

> **Amended 2026-12-22: sections (#594).** `src/core/config-sections.ts` splits
> the config once per generator into a phonology section, which becomes the
> `RootPhonology`, and a root section. The registry definition's
> `configFromRoot` turns the root section into the engine's own config. Root
> targets, pronunciation, spelling and morphology have sections too. All of them
> are copies, so later edits to a config do not change a built generator.

> **Amended 2026-12-25: shared parts.** Engines and writers are slow to build
> and large. A generator therefore uses the root engine and `RootPhonology` of a
> live generator whose root and phonology sections are equal, and the writer of
> one whose spelling section is equal. Targets, pronunciation and morphology stay
> its own. An engine or writer takes part only when its registry definition sets
> `shared: true`. It must then keep nothing from one word that could change
> another. At most four of each can be shared at a time; a generator with a
> fifth set of settings builds its own. The dictionary tables of an English
> variety are frozen instead of copied.

This note settles where a root engine's job starts and ends. The seam has to
serve today's English and leave room for two later goals:

- many English dialects (G4, G5);
- languages from other families (G6, G7).

It was checked against three consumers:

- `legacy-weighted`, the English engine at the time of the design;
- `joint-rime`, E3's main candidate;
- a stub mora engine for G6.

The X2 stress evidence is in `archive/pr-569`, file
`evaluation/experiments/x2-rhythm/decision.md`.

## Principles

1. **The engine owns the order; the variety owns the rules.** An engine decides
   in what order it plans, selects, repairs and stresses. The inventory, legality,
   stress rules and repair list come from the variety's config. A dialect that
   differs only in data needs no new engine.
2. **The engine returns the lexical form.** Most dialect differences are mappings
   applied after the engine: mergers, non-rhoticity, flapping, linking and
   intrusive /r/, and vowel reduction. They run in `render_pronunciation`
   (`realizePronunciation` in `src/core/pronounce.ts`), which already starts from `word.lexical`.
   Spelling already reads the lexical form, so English spelling stays shared
   across dialects. Treating non-rhoticity as a mapping also keeps the
   underlying /r/, so it can come back before a vowel-initial suffix.
3. **Generality waits for evidence.** Nothing here designs for tone, harmony,
   templatic morphology or vowelless words. The contract only avoids ruling
   them out. Each has a named hook below.

## Where the seam is today

`runPipeline` calls `rt.segmentEngine.selectSegments(plans, input)`
(`src/core/generate.ts:1077`). It then runs the structural repairs
(`:1083-1113`), `assign_stress` and `post_stress_repair` itself. The seam can't
be swapped yet, for three reasons:

1. **The engine is hard-coded.** `buildRuntime` always uses
   `createLegacyWeightedEngine` (`generate.ts:246`).
2. **The tables aren't separated.** `GeneratorRuntime` extends
   `LegacySelectionRuntime` (`generate.ts:92`), so the engine's tables double as
   the repairs' and morphology's tables. Morphology also builds weight maps from
   `config.clusterWeights` (`morphology/morphophonemic-guard.ts:470-493`).
3. **Shared legality code lives in the engine file.** `generate.ts:85` imports
   `buildCluster`, `buildPrefixSet` and `isValidCluster` from
   `legacy-weighted.ts`. `morphophonemic-guard.ts:428` keeps a second copy of
   `buildPrefixSet`.

## Contract

> **Superseded 2026-12-03.** `VarietyRules` and `RootEngineFactory` are gone and
> `planShape` is required; see the amendment at the top. Kept as the original
> decision record.

```ts
/** Word-level targets, drawn once per word in set_constraints and fixed across retries. */
interface RootTargets {
  syllables: number;
  phonemes: number;
  /** Root-initial onset and root-final coda lengths; undefined when the variety has no profile. */
  edges: RootEdgeLengths;
}

interface SyllableRootEngine {
  readonly id: string;
  /**
   * Optional interior planner. Default: the shared planner (today's
   * distributePhonemes). Draws only from plan_shape and honours defined edges.
   */
  planShape?(targets: RootTargets, rand: RNG): readonly SyllableShapePlan[];
  /** Returns the root's lexical form: targets.syllables syllables, stressed and repaired. */
  buildRoot(plans: readonly SyllableShapePlan[], input: RootBuildInput): Syllable[];
}

interface InterludePlan {
  initialOnsetLength: number;
  interludeLengths: readonly number[];
  finalCodaLength: number;
}

interface InterludeRootEngine {
  readonly id: string;
  planInterludes(targets: RootTargets, rand: RNG): InterludePlan;
  buildFromInterludes(plan: InterludePlan, input: RootBuildInput): Syllable[];
}

type RootEngine = SyllableRootEngine | InterludeRootEngine;

interface RootBuildInput {
  mode: GenerationMode;
  targets: RootTargets;
  affixes?: NonBareMorphologyPlan;
  rootRepetition?: RootRepetitionPolicy;
  /** Only this attempt's engine streams (D6). */
  streams(stage: EngineStage): RNG;
  trace?: EngineTrace;
}

/** What a variety hands an engine factory. */
interface VarietyRules {
  tables: PhonotacticTables;
  stress: ResolvedStressRules;
  nucleusRepair: NucleusRepairPolicy;
  /** Repairs this variety runs, in order. An engine's duty covers only these. */
  repairs: readonly RootRepairId[];
}

type RootEngineFactory = (rules: VarietyRules) => RootEngine;
```

- **Choosing an engine.** A config selects its engine with `rootEngine`.
  English selects `joint-rime-onset`. Configs that omit the field use
  `legacy-weighted`. Factories are registered in the package.
- **Choosing structural repairs.** `LanguageConfig.rootRepairs` supplies the
  ordered list in `VarietyRules.repairs`. Both shipped engines execute it
  between `generateSyllables` and `applyStress`. Omission uses
  `DEFAULT_ROOT_REPAIRS`. An empty list runs zero structural repair stages.
- **The trace.** `WordTrace.engine` records the id, so `quality:uci
  --before-engine` can check the engine instead of taking it on trust.
- **Engine-private data.** Each factory prepares its own: legacy's cluster
  weights, its post-vowel glide multiplier and its root-final coda tables, or
  a fitted engine's data file.

The pipeline passes the plan to its corresponding builder and records it in the
selected attempt's trace. It checks for one slot per syllable in a positional
plan or one gap per pair of successive nuclei in an interlude plan.

## Decisions

### D1. Shared tables and engine data

**Split `LegacySelectionRuntime` into `PhonotacticTables` and legacy-private
data.** The split must stay byte-identical, and has five parts:

- **Tables the repairs need.** `PhonotacticTables` holds everything the repairs
  and morphology read: the sonority tables, position inventories, invalid-cluster
  patterns, attested onset and coda sets and their prefix sets, allowed and
  banned finals, coda appendants, cluster limits, `bannedSet`, `clusterRepair`,
  `sonorityConstraints` and `sonorityBySound`, the rime
  policy, and the hiatus bridge options.
- **Shared code.** Move `buildCluster`, `isValidCluster` and `buildPrefixSet` into
  a shared legality module, and delete morphology's copy.
- **`config` is transitional.** `PhonotacticTables.config` remains, because
  helpers such as `adjustBoundary` read weights through it
  (`segment-boundaries.ts:26-27`). New helpers take a `Pick<>` of what they use.
- **Bans in disguise move now.** Morphology rejects an affix join whose cluster
  weight is below a hard-coded 0.01 (`morphology/cluster-legality.ts:141`). In
  English that is four word-final codas at weight 0.0001: /bs/, /bz/, /gs/ and
  /gz/ (`src/config/english.ts:1114-1117`). They become an explicit word-final
  coda ban list in `PhonotacticTables`. The weights stay as legacy's private
  data. Morphology stops reading `clusterWeights` at all, which removes its last
  dependency on engine data.
- **A guard test.** A test fails on any cluster weight below 0.01 that isn't on
  the ban list. E4 then can't drop a ban by retiring a weight.

Legality is per variety, because the tables are built from each config. A
non-rhotic variety still has a coda /r/ in its lexical form, and drops it when
the word is rendered (Principle 2). Legality is not per engine, because
morphology and the repairs need the same answer under every engine.

### Fitted English selection rules

`joint-rime-onset` draws onsets from the previous phone, vowels from the onset,
and codas from the chosen vowel. The following variety rules still apply.

| Rule | How the engine applies it |
| --- | --- |
| Onset-conditioned vowel and coda exclusions | Filters fitted draws and any onset redrawn after a boundary repair. |
| Open checked final vowels | Uses the shared root nucleus repair after cluster repair and stress assignment. |
| Attested clusters, segment bans and word edges | Checks the variety's positional inventory and progressive cluster legality. A configured root-final coda profile supplies its audited list at the final edge. Other coda positions use the ordinary coda inventory. |
| Per-nucleus root-final legality | Compiles the configured root-final coda profile with the same per-nucleus checks as the legacy engine. Corpus weights supply a fallback when the fitted table lacks a legal coda of the target length. |
| Repeated root sounds | Applies the configured matching-coda multiplier and overrides to the fitted coda distribution. Applies the triple-nucleus multiplier to the fitted vowel distribution. Surface reduction retains its separate repetition policy. |
| Post-vowel glides and cross-boundary weights | The fitted previous-phone onset distribution supplies the positive weights. An explicit zero for a glide or boundary transition still excludes that onset from selection. |
| Coda-conditioned vowel alternation, reduction and rime repair | Runs the shared unstressed alternation, pronunciation reduction and nucleus-replacement stages. |

### D2. Shape planning

**The pipeline owns the targets, and the engine may own the interior plan.**

- **Hard contract.** `set_constraints` draws the targets once per word,
  including the root edges, and fixes them across retries
  (`generate.ts:986`). Every engine honours them.
- **Interior plan.** An engine may supply `planShape`; otherwise the shared
  default planner runs. `distributePhonemes` and the edge samplers move out of
  `generate.ts` into that planner module.
- **The obligation is on the output.** An engine returns `targets.syllables`
  syllables. The attempt loop measures the phoneme count and scores it, as it
  already does (`generate.ts:1033`). The planned onset and coda lengths are
  guidance: `adjustBoundary` already trims codas below plan.
- **Sound-first planning.** The #588 experiment draws an `InterludePlan` and
  derives medial boundaries from the selected sounds before stress.

Today's plan and targets cover strict CV (Hawaiian), heavy clusters (Georgian)
and syllabic consonants. They don't fit:

- moras and geminates (Japanese);
- vowelless words (Salishan; legacy throws on an empty nucleus at
  `legacy-weighted.ts:961`);
- root-and-pattern morphology (Arabic).

Those wait for G6 and G7, behind the hooks below.

### D3. Boundary and hiatus helpers

**The engine calls the shared `adjustBoundary` and `repairVowelHiatus` helpers,
each on its own stream (#564).** Legacy calls them between syllables, so syllable
i+1 is drawn after syllable i's coda is trimmed (`legacy-weighted.ts:994`).
`joint-rime` conditions its onsets on that trimmed coda.

### D4. Stress belongs to the engine

**The engine owns stress.** X2 recommended something narrower: keep stress after
selection and pass engines an optional template. That template cut writer-rime
changes from 17.7% to 6.2% but barely moved UCI. Owning stress lets an engine
plan stress and segments in whichever order suits it, which mora and
pitch-accent engines need anyway.

- **One function builds the whole lexical root.** `buildRoot` runs selection,
  then the structural repairs, then `assign_stress`, then `post_stress_repair`,
  which is #555's `generate_phonological_form` without `plan_shape`. The repairs
  move inside because today they run between selection and stress.
- **Shared helpers do the work.** `applyStress` (`pronounce.ts:214`),
  `repairClusters`, `repairFinalCoda`, `repairClusterShape`,
  `repairHAfterBackVowel` (`repair.ts`), and `repairStressedNuclei`,
  `repairRootNuclei` and `alternateUnstressedRootNuclei` (`nucleus-repair.ts`)
  stay in their modules. `legacy-weighted` calls them in today's order on
  today's streams. Their signatures narrow from `WordGenerationContext` to what
  they read.
- **An engine's repair duty.** An engine calls each repair in
  the engine config's `repairs` (formerly `VarietyRules.repairs`), or shows with a test that it never produces what that
  repair fixes. The sounds a repair acts on come from config, because the
  repairs belong to English's list, not to every engine's.
- **X2's comparison runs as engine variants.** The three arms (template applied
  late, early primary only, early primary plus secondary) become engine variants
  in E3, not pipeline switches. Engine-specific stress code lives in engine
  files and never in `runPipeline` (the #569 lesson).
- **What stays outside.** The pipeline keeps affix stress, `preview_morphology`,
  spelling and scoring, so the #393 stress–doubling–letter-length coupling is
  unaffected. Stage snapshots keep their names, so trace diagnostics and
  `quality:uci`'s first-differing-snapshot report keep working.

### D5. Length targeting

**Engines never see letter targets or the score.** The attempt loop owns
acceptance: phoneme distance plus the letter penalty (`length-semantics.ts:107`).
Engines don't retry internally or redraw to hit a length, which keeps the #450
retry accounting and `test:root-attempts:model` valid. G3 later makes the
targets sampler and `score` injectable as one pair per variety, because the unit
of length (phonemes, moras, letters) changes in both together.

### D6. Random streams

**An engine draws only from `input.streams(stage)`.** A new stream is a new entry
in the `Stage` list. It gets known-answer vectors in `stage-streams.test.ts` and
a row in `docs/stage-random-streams.md`. String addresses outside the list, as
#569 used, are not allowed. Engine trace events join the `StructuralTrace` union
only through review.

**Per-word engine draws.** The edges are fixed per word so that retries can't
reweight them. A stress template, mora count, tone melody or CV pattern needs the
same protection: a stress template drawn per attempt would be reweighted through
the #393 coupling. S2 adds one word stage, `engine_word`, to `WORD_STAGES`, and
passes it to the engine through a `wordStream()` accessor. Legacy doesn't draw
from it. Because streams are seeded by stage name, adding the stage changes no
other stream and no output. E3's stress arms decide what is drawn there.

## Hooks for later

These are named here so the contract doesn't close them off. None is designed
yet.

| Hook | Item | What would change |
| --- | --- | --- |
| Plan type parameter | G6 | `RootEngine<Plan>`, so a mora engine can use mora plans with a mora-aware default planner. |
| Targets in other units | G3 | `RootTargets` and `score` become a variety-defined pair, for example moras for Japanese. |
| Surface mapping rules | G4, G5 | Non-rhoticity and linking /r/ are built as `pronunciation.prevocalicOnly`. Mergers, flapping and sandhi would make `render_pronunciation` an ordered rule list per variety. |
| Vowel table overrides | G4, G5 | A mapping can merge sounds but not split them. Today's inventory is already merged the General American way, with no /ɒ/ and no centring diphthongs. British English therefore has its own vowels and tables as well as its mapping. `englishVariety` builds both configs. |
| Checks after mapping | G4 | Applying mappings after the repairs can create forms no repair checked, such as an open checked-final vowel once /r/ is dropped. British English has no short vowel before a closing /r/, and its test checks the spoken forms of generated words. A mapping that data can't guard would need the root checks rerun. |
| Word-level constraints | G6, G7 | Harmony is legality, but it is word-level and non-adjacent, so string-set tables can't hold it. It becomes variety data checked by shared code, and morphology needs it too. |
| Prominence type | G6, G7 | `Syllable.stress` is `"ˈ" \| "ˌ"` (`types.ts:332`). Tone and pitch accent need a wider type. |

## S2 work, in order

Each step is a separate commit, and golden output stays byte-identical
throughout.

1. Split the tables, move the shared legality code, and add the word-final ban
   list and its guard test (D1).
2. Move the default planner and edge samplers out of `generate.ts` (D2).
3. Move the structural repairs and stress behind `buildRoot`, with
   `legacy-weighted` calling the shared helpers in today's order (D4).
4. Add the engine registry, the `rootEngine` config field, `WordTrace.engine`
   and the `engine_word` stage (D6).
5. Add stub engines in `src/test-support/`, each with a compile check and one
   test:
   - **`joint-rime`**, with uniform placeholder tables. It calls the D3 helpers
     and the variety's repair list.
   - **`mora`**, which throws with the list of what it can't express: mora plans,
     geminates across syllables, and pitch accent. That list goes to G6.

Steps 1–3 are refactors whose correctness is checked by the golden output and
the 50,000-draw paired `quality:uci` control. Steps 4 and 5 add the new surface.
