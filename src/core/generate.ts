import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import { measureSpellingBudgets } from "./spelling-budget.js";
import {
  ClusterContext,
  Phoneme,
  WordGenerationContext,
  WordGenerationOptions,
  Word,
  LexicalForm,
  Syllable,
  SyllableShapePlan,
  GenerationMode,
} from "../types.js";
import { type RNG, createSeededRng, createDefaultRng } from "../utils/random.js";
import {
  LanguageConfig,
  validateConfig,
  resolveLetterLengthRelaxedAfter,
  ResolvedStressRules,
  resolveStressRules,
  resolveAspirationRules,
} from "../config/language.js";
import { englishConfig } from "../config/english.js";
import {
  generatePronunciation,
  PronunciationRuntimeConfig,
} from "./pronounce.js";
import {
  createWrittenFormGenerator,
  repairConsonantLetters,
  type RootAttachment,
  type WrittenFormGenerator,
} from "./write.js";
import {
  createGapSpellingApplicator,
  type GapSpellingApplicator,
} from "./gap-spelling.js";
import type { BaseSpelling } from "./base-spelling.js";
import { clearBannedSecondaryStress } from "./stress-repair.js";
import {
  repairStressedNuclei,
  type NucleusRepairPolicy,
} from "./nucleus-repair.js";
import { RejectionTraceCollector } from "./rejection-trace.js";
import { chooseRootAttempt } from "./root-attempt-search.js";
import { assertRootRimeCompatibility } from "./rime-compatibility.js";
import {
  attachRootWritten,
  planMorphology,
  prepareMorphology,
  resoundedRootPhones,
  writeMorphology,
} from "./morphology/index.js";
import type { PreparedMorphology } from "./morphology/index.js";
import { clonePhoneme, cloneSyllables } from "./lexical.js";
import { ROOT_ATTEMPT_CRITERIA, scoreGenerationAttempt } from "./length-semantics.js";
import { sampleRootLengths, type RootLengthPolicy } from "./syllable-sampling.js";
import {
  TraceCollector,
  traceStage,
  type SelectionTrace,
  type OrthographySource,
} from "./trace.js";
import { createMedialOnsetDoubler } from "./medial-onset-doubling.js";
import {
  BETWEEN_STAGES, createWordStreams, formatStreamKey, inStage, STAGE_STREAM_SCHEME,
  type StreamContext, type StreamKey,
} from "./stage-streams.js";
import { buildCluster, isValidCluster } from "./cluster-building.js";
import {
  buildPhonotacticTables,
  rootPhonotacticsFromLanguage,
  type PhonotacticTables,
} from "./phonotactic-tables.js";
import { repetitionForMode, type RootEngine } from "./root-engine.js";
import {
  sampleRootFinalCodaLength,
  sampleRootInitialOnsetLength,
  type RootEdgeLengths,
  type RootEdgePolicy,
} from "./shape-planner.js";
import { createRootEngineFromLanguage } from "./engines/registry.js";
import { legacyWeightedConfigFromLanguage } from "./engines/language-adapters.js";
import { buildLegacySelectionRuntime } from "./engines/legacy-weighted-factory.js";
import type { LegacySelectionRuntime } from "./legacy-weighted.js";
import "./engines/builtin.js";

// ---------------------------------------------------------------------------
// Runtime: pre-computed data derived from a LanguageConfig
// ---------------------------------------------------------------------------

/**
 * The pipeline's own tables and settings. Morphology, spelling and root
 * targets read these; the root engine was built from its own config and the
 * pipeline never reads that config.
 */
interface GeneratorRuntime extends PhonotacticTables {
  config: LanguageConfig;
  rootEngine: RootEngine;
  resolvedStress: ResolvedStressRules;
  resolvedPronunciation: PronunciationRuntimeConfig;
  /** Phoneme by sound string (avoids repeated config.phonemes.find). */
  phonemeBySound: Map<string, Phoneme>;
  generateWrittenForm: WrittenFormGenerator;
  applyGapSpellings: GapSpellingApplicator;
  doubleMedialOnset: ReturnType<typeof createMedialOnsetDoubler>;
  nucleusRepair: NucleusRepairPolicy;
  onsetPrependerSet?: Set<string>;
  rootLengthPolicy: RootLengthPolicy;
  rootEdgePolicy: RootEdgePolicy;
}

/** Options for {@link createGenerator}. */
export interface GeneratorOptions {
  /**
   * A root engine built from its own config, for example with
   * `createJointRimeOnsetEngine(englishJointRimeOnset)`. Takes precedence
   * over `config.rootEngine`, and reads none of the language config.
   *
   * The language config still sets root targets (length weights and
   * root-edge profiles), morphology, spelling and pronunciation. Its
   * graphemes must spell every phoneme the engine can draw.
   */
  rootEngine?: RootEngine;
}

export function buildRuntime(config: LanguageConfig, options: GeneratorOptions = {}): GeneratorRuntime {
  validateConfig(config);
  const tables = buildPhonotacticTables(rootPhonotacticsFromLanguage(config));
  const resolvedStress = resolveStressRules(config.pronunciation.stress);
  const resolvedPronunciation: PronunciationRuntimeConfig = {
    aspiration: resolveAspirationRules(config.pronunciation.aspiration),
    vowelReduction: config.pronunciation.vowelReduction,
    secondaryStressBan: resolvedStress.nucleus.secondaryStressBan,
  };
  const phonemeBySound = new Map<string, Phoneme>();
  for (const phoneme of tables.sonorityLevels.keys()) phonemeBySound.set(phoneme.sound, phoneme);
  const nucleusRepair: NucleusRepairPolicy = {
    phonemes: tables.positionPhonemes.nucleus,
    stress: resolvedStress,
    ...tables.nucleusRepair,
  };
  const cl = config.clusterLimits;
  const lengthLimits = {
    clusterLimits: cl,
    maxOnsetLength: config.syllableStructure.maxOnsetLength,
    maxCodaLength: config.syllableStructure.maxCodaLength,
  };
  return {
    ...tables,
    config,
    rootEngine: options.rootEngine ?? createRootEngineFromLanguage(config),
    nucleusRepair,
    resolvedStress,
    resolvedPronunciation,
    phonemeBySound,
    generateWrittenForm: createWrittenFormGenerator(config),
    applyGapSpellings: createGapSpellingApplicator(config),
    doubleMedialOnset: createMedialOnsetDoubler(config),
    onsetPrependerSet: cl?.onsetPrependers
      ? new Set(cl.onsetPrependers)
      : undefined,
    rootLengthPolicy: {
      phonemeLengthWeights: config.phonemeLengthWeights,
      phonemeToSyllableWeights: config.phonemeToSyllableWeights,
      maxOnsetLength: cl?.maxOnset ?? config.syllableStructure.maxOnsetLength,
      maxCodaLength: cl?.maxCoda ?? config.syllableStructure.maxCodaLength,
    },
    rootEdgePolicy: {
      ...lengthLimits,
      rootInitialByMode: config.generationWeights.onsetLength.rootInitialByMode,
      rootFinalByMode: config.generationWeights.codaLength.rootFinalByMode,
      planGuardProbability: config.hiatusPolicy?.planGuardProbability,
    },
  };
}

type PlannedRootContext = WordGenerationContext & {
  targetPhonemeCount: number;
  syllablePlans: SyllableShapePlan[];
};

/**
 * One root attempt's context. Its stage streams travel with it, so every stage
 * of the attempt, including the finishing stages of a selected attempt, binds
 * that attempt's streams with {@link inStage}.
 */
type AttemptContext = PlannedRootContext & StreamContext;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * A word generator instance created from a {@link LanguageConfig}.
 */
export interface WordGenerator {
  /** Generate a single random word. */
  generateWord: (options?: WordGenerationOptions) => Word;
}

// ---------------------------------------------------------------------------
// Pipeline
// ---------------------------------------------------------------------------

/**
 * Resolve the RNG from generation options.
 *
 * Priority: `options.rand` > seeded RNG from `options.seed` > default (Math.random).
 * When both `rand` and `seed` are provided, `seed` is silently ignored.
 */
function resolveRng(options: WordGenerationOptions): RNG {
  return (
    options.rand ??
    (options.seed !== undefined
      ? createSeededRng(options.seed)
      : createDefaultRng())
  );
}

interface ResolvedGenerationOptions {
  rand: RNG;
  mode: GenerationMode;
  syllableCount: number;
  options: WordGenerationOptions;
}

function resolveGenerationOptions(
  options: WordGenerationOptions,
): ResolvedGenerationOptions {
  return {
    rand: resolveRng(options),
    mode: options.mode ?? "lexicon",
    syllableCount: resolveForcedSyllableCount(options),
    options,
  };
}

function countPhonemes(syllables: Syllable[]): number {
  let total = 0;
  for (const syl of syllables) {
    total += syl.onset.length + syl.nucleus.length + syl.coda.length;
  }
  return total;
}

/**
 * Spell base-root syllables into `context.word.written` and return their base
 * spelling; their indices stay root-relative in the orthography trace.
 * `following` is the planned suffix's spelling, so the root's last grapheme can
 * respect letter conditions across the root edge.
 */
function spellLexicalRoot(
  rt: GeneratorRuntime,
  context: WordGenerationContext,
  root: Syllable[],
  wordSyllableStart: number,
  following?: string,
  attachment?: RootAttachment,
): BaseSpelling {
  const rootContext: WordGenerationContext = {
    ...context,
    word: {
      syllables: root,
      written: { clean: "", hyphenated: "" },
      pronunciation: "",
    },
  };
  const source: OrthographySource = { kind: "lexical-root", wordSyllableStart };
  assertRootRimeCompatibility(root, rt.nucleusRepair.rimes);
  const baseSpelling = traceStage(
    context.trace,
    "generateWrittenForm",
    rootContext.word,
    () => rt.generateWrittenForm(rootContext, source, following, attachment),
  );
  context.word.written = rootContext.word.written;
  return baseSpelling;
}

function realizeSurface(
  rt: GeneratorRuntime,
  context: WordGenerationContext,
): void {
  traceStage(context.trace, "generatePronunciation", context.word, () =>
    generatePronunciation(context, rt.resolvedPronunciation),
  );
}

/**
 * Copy final stress repairs back into the base root. A repaired root syllable
 * takes the repaired vowel and its final-word stress, so its spelling follows
 * the stress that forced the repair; other root syllables keep root stress.
 */
function carryRootStressRepairs(
  lexicalRoot: Syllable[],
  assembled: Syllable[],
  nucleiBeforeRepair: Phoneme[][],
  rootSyllableStart: number,
): void {
  for (let rootIndex = 0; rootIndex < lexicalRoot.length; rootIndex++) {
    const finalIndex = rootSyllableStart + rootIndex;
    const finalSyllable = assembled[finalIndex];
    let repaired = false;
    for (let index = 0; index < finalSyllable.nucleus.length; index++) {
      if (
        finalSyllable.nucleus[index] === nucleiBeforeRepair[finalIndex][index]
      )
        continue;
      lexicalRoot[rootIndex].nucleus[index] = clonePhoneme(
        finalSyllable.nucleus[index],
      );
      repaired = true;
    }
    if (repaired) lexicalRoot[rootIndex].stress = finalSyllable.stress;
  }
}

/**
 * An affixed attempt after look-ahead. `root` is the base root to spell, a copy
 * independent of the attempt's working syllables (the assembled word). The
 * word's full {@link LexicalForm} is built only by {@link selectAttempt}.
 */
interface AffixedRoot {
  root: Syllable[];
  /** Prepared attachment, whose written half is applied once the attempt is selected. */
  morphology: PreparedMorphology;
}

/**
 * What a spelled attempt carries to scoring and selection; both kinds expose the
 * spelled `root`. A bare word's lexical form is complete once it is spelled and
 * realized; an affixed word's waits for {@link selectAttempt}.
 */
type SpelledRoot = (Pick<LexicalForm, "root"> | AffixedRoot) & { baseSpelling: BaseSpelling };

function isAffixedRoot(spelled: SpelledRoot): spelled is AffixedRoot & { baseSpelling: BaseSpelling } {
  return "morphology" in spelled;
}

/** The attempt chosen for output. Only {@link selectAttempt} produces one. */
interface SelectedAttempt {
  context: AttemptContext;
  morphology?: PreparedMorphology;
  root: Syllable[];
  baseSpelling: BaseSpelling;
}

/**
 * Look-ahead: assemble the planned affixes' sounds onto a freshly built root,
 * resolve final stress, and repair forbidden stressed nuclei, all before the
 * root is spelled. Returns the base root to spell (with any repaired nuclei)
 * and the prepared attachment.
 */
function resolveAffixedRoot(
  rt: GeneratorRuntime,
  context: AttemptContext,
  morphPlan: NonBareMorphologyPlan,
): AffixedRoot {
  const traceCollector = context.trace;
  const lexicalRoot = cloneSyllables(context.word.syllables);
  // Affix-side random choices (hiatus bridges, stressed-nucleus re-picks) draw
  // from the attempt's preview_morphology stream.
  return inStage(context, "preview_morphology", () => {
    const prepared = traceStage(
      traceCollector,
      "assembleMorphology",
      context.word,
      () => prepareMorphology(rt, context, morphPlan),
    );
    const rootSyllableStart = prepared.rootSyllableStart;

    // Final primary stress may fall on a formerly unstressed root vowel. Repair
    // the lexical choice before spelling, while retaining genuine alternations
    // (such as -ity shortening) as separate base and derived segments.
    const nucleiBeforeRepair = context.word.syllables.map((syllable) => [
      ...syllable.nucleus,
    ]);
    traceStage(traceCollector, "repairFinalStressedNuclei", context.word, () => {
      repairStressedNuclei(context, rt.nucleusRepair, { syllables: lexicalRoot, start: rootSyllableStart });
      clearBannedSecondaryStress(context, rt.resolvedStress.nucleus);
      carryRootStressRepairs(
        lexicalRoot,
        context.word.syllables,
        nucleiBeforeRepair,
        rootSyllableStart,
      );
    });
    return { root: lexicalRoot, morphology: prepared };
  });
}

/** Spell a bare root and realize its surface; its lexical form is complete here. */
function spellBareWord(
  rt: GeneratorRuntime,
  context: AttemptContext,
): SpelledRoot {
  const syllables = context.word.syllables;
  const baseSpelling = inStage(context, "spell", () => spellLexicalRoot(rt, context, syllables, 0));
  const lexical: LexicalForm = {
    root: cloneSyllables(syllables),
    syllables: cloneSyllables(syllables),
    rootSyllableStart: 0,
  };
  context.word.lexical = lexical;
  inStage(context, "render_pronunciation", () => realizeSurface(rt, context));
  // Exact bare-word overrides retain their existing place in root scoring. They
  // match the realized syllables, so pronunciation draws can change which applies.
  inStage(context, "spell", () => rt.applyGapSpellings(context, baseSpelling));
  return { root: lexical.root, baseSpelling };
}

/** Spell an attempt's root. Affixed words defer their written morphology and surface to selection. */
function spellAttempt(
  rt: GeneratorRuntime,
  context: AttemptContext,
  affixed: AffixedRoot | undefined,
): SpelledRoot {
  if (!affixed) return spellBareWord(rt, context);
  const { morphology } = affixed;
  const baseSpelling = inStage(context, "spell", () => spellLexicalRoot(
    rt,
    context,
    affixed.root,
    morphology.rootSyllableStart,
    morphology.suffixWritten,
    {
      attach: (written) =>
        attachRootWritten(morphology, written, affixed.root),
      resounded: resoundedRootPhones(morphology, affixed.root),
    },
  ));
  return { ...affixed, baseSpelling };
}

/**
 * Choose an attempt for output. An affixed word's lexical form is built here,
 * with its own copy of the assembled syllables, so surface realization cannot
 * alter it; a bare word's was completed when it was spelled.
 */
function selectAttempt(
  context: AttemptContext,
  spelled: SpelledRoot,
): SelectedAttempt {
  const { root, baseSpelling } = spelled;
  if (!isAffixedRoot(spelled)) return { context, root, baseSpelling };
  const { morphology } = spelled;
  context.word.lexical = {
    root,
    syllables: cloneSyllables(context.word.syllables),
    rootSyllableStart: morphology.rootSyllableStart,
  };
  return { context, morphology, root, baseSpelling };
}

/** Apply the written half of the prepared morphology to the selected root, then realize the surface. */
function finishAffixedWord(
  rt: GeneratorRuntime,
  context: AttemptContext,
  prepared: PreparedMorphology,
): void {
  const traceCollector = context.trace;
  const root = context.word.lexical?.root;
  if (!root) throw new Error("An affixed word's lexical form is built before its morphology is written");
  const morphology = writeMorphology(context, prepared, root);
  // Preserve selected allomorph parts through final consonant-letter repair.
  const maxCons = rt.config.writtenFormConstraints?.maxConsonantLetters;
  const preservePhones =
    rt.config.writtenFormConstraints?.policy === "preserve-phones";
  const finalBudget = preservePhones
    ? measureSpellingBudgets(
      context.word.written.clean,
      rt.config.writtenFormConstraints,
    )
    : undefined;
  if (finalBudget)
    traceCollector?.recordSpellingBudget({
      version: 1,
      scope: "final-morphology",
      before: finalBudget,
      after: finalBudget,
      visitedAssignments: 0,
      legalOptions: 0,
      unresolvedCells: context.word.written.clean.length,
      changedUnits: [],
      ...(finalBudget.exceeded.length
        ? {
          status: "infeasible",
          reason: "unresolved-ownership",
          refusals: { "unresolved-ownership": 1 },
        }
        : { status: "satisfied" }),
    });
  if (maxCons) {
    const activeParts = morphology.parts.filter((part) => part.text);
    const cleanParts = activeParts.map((part) => part.text);
    // repairConsonantLetters expects part strings at even indices.
    const hyphParts: string[] = [];
    for (let i = 0; i < cleanParts.length; i++) {
      hyphParts.push(cleanParts[i]);
      if (i < cleanParts.length - 1) hyphParts.push("");
    }
    if (!finalBudget?.exceeded.length)
      repairConsonantLetters(cleanParts, hyphParts, maxCons);
    for (let i = 0; i < activeParts.length; i++)
      activeParts[i].text = cleanParts[i];
    context.word.written.clean = cleanParts.join("");
    context.word.written.hyphenated = hyphParts.join("");
  }
  const realization = traceCollector?.morphologyTrace?.realization;
  if (realization)
    realization.emittedParts = morphology.parts.map((part) => ({ ...part }));
  inStage(context, "render_pronunciation", () => realizeSurface(rt, context));
}

/**
 * Finish the selected attempt with its own streams: medial doubling, written
 * morphology (if any) and the trace, which records the word's stream `key`.
 */
function finishWord(
  rt: GeneratorRuntime,
  { context, morphology, root, baseSpelling }: SelectedAttempt,
  key: StreamKey,
  selection: SelectionTrace | undefined,
): Word {
  const traceCollector = context.trace;
  const morphApplied = !!morphology;
  inStage(context, "finalize_root_spelling", () => rt.doubleMedialOnset?.({
    context, baseSpelling, root,
    projectAttachment: morphology ? (written) => {
      const attached = attachRootWritten(morphology, written, root);
      return {
        prefix: attached.prefixOverride ?? morphology.prefixWritten,
        root: attached.written,
        suffix: attached.suffixOverride ?? morphology.suffixWritten,
      };
    } : undefined,
  }));
  if (morphology) finishAffixedWord(rt, context, morphology);
  if (traceCollector && selection) {
    traceCollector.random = { scheme: STAGE_STREAM_SCHEME, key: formatStreamKey(key) };
    traceCollector.engine = rt.rootEngine.id;
    traceCollector.syllableCount = context.syllableCount;
    traceCollector.targetPhonemeCount = context.targetPhonemeCount;
    traceCollector.syllablePlans = context.syllablePlans;
    traceCollector.selection = selection;
    context.word.trace = traceCollector.toTrace(morphApplied);
  }
  return context.word;
}

/** Select a root by phoneme/letter targets, then finish its planned morphology.
 * Each attempt resolves the planned affixes' sound effects before spelling the
 * root. Optional medial doubling preserves the selected spelling's length score.
 * After the retry limit, finish the best root seen rather than reject an affix. */
function generateOneWord(
  rt: GeneratorRuntime,
  { rand, mode, syllableCount, options }: ResolvedGenerationOptions,
): Word {
  // Vowel reduction reads the pipeline's own repetition policy.
  const rootRepetition = repetitionForMode(rt.config.rootRepetition, mode);
  const applyMorph = options.morphology ?? true;
  const enableTrace = options.trace ?? false;
  const morphConfig = applyMorph && rt.config.morphology?.enabled
    ? rt.config.morphology
    : undefined;
  const wordStreams = createWordStreams(rand);
  const constraintsRand = wordStreams.word("set_constraints");
  const { phonemes: targetPhonemeCountRoot, syllables: sampledSyllableCount } = sampleRootLengths(
    rt.rootLengthPolicy, mode, constraintsRand, syllableCount > 0 ? syllableCount : undefined,
  );
  // The affix plan has its own stream, so affix changes leave root shapes alone.
  const morphPlan = morphConfig
    ? planMorphology(morphConfig, mode, wordStreams.word("plan_morphology"), sampledSyllableCount)
    : undefined;
  const affixPlan = morphPlan && morphPlan.plan.template !== "bare"
    ? morphPlan.plan
    : undefined;
  const finalCodaLength = sampleRootFinalCodaLength(
    rt.rootEdgePolicy, mode, targetPhonemeCountRoot, sampledSyllableCount, constraintsRand,
  );
  // Keep root edges fixed through retries so acceptance cannot reweight these draws.
  const edges = {
    finalCodaLength,
    initialOnsetLength: sampleRootInitialOnsetLength(
      rt.rootEdgePolicy, mode, targetPhonemeCountRoot, sampledSyllableCount, finalCodaLength, constraintsRand,
    ),
  };
  const lengthRules = rt.config.syllableStructure;
  const rejectionTrace = enableTrace ? new RejectionTraceCollector(ROOT_ATTEMPT_CRITERIA) : undefined;

  const rootTargets = {
    syllables: sampledSyllableCount,
    phonemes: targetPhonemeCountRoot,
    edges,
  };
  const selection = chooseRootAttempt(ROOT_ATTEMPT_CRITERIA, targetPhonemeCountRoot, (attempt) => {
    const streams = wordStreams.attempt(attempt);
    // Shape planning runs before the attempt has a context, so it takes its stream directly.
    const syllablePlans = [...rt.rootEngine.planShape(rootTargets, streams("plan_shape"))];
    const traceCollector = enableTrace ? new TraceCollector() : undefined;
    if (traceCollector && morphPlan) {
      traceCollector.morphologyTrace = {
        template: morphPlan.plan.template,
        prefix: morphPlan.plan.prefix?.written,
        suffix: morphPlan.plan.suffix?.written,
        syllableReduction: morphPlan.syllableReduction,
      };
    }
    const context: AttemptContext = {
      rand: BETWEEN_STAGES,
      streams,
      word: {
        syllables: [],
        pronunciation: "",
        written: { clean: "", hyphenated: "" },
      },
      syllableCount: sampledSyllableCount,
      currSyllableIndex: 0,
      rootRepetition,
      targetPhonemeCount: targetPhonemeCountRoot,
      syllablePlans,
      trace: traceCollector,
    };
    runPipeline(rt, context, mode, affixPlan, () => wordStreams.freshWord("engine_word"), edges);
    return {
      context,
      lengths: { syllables: context.word.syllables.length, phonemes: countPhonemes(context.word.syllables) },
    };
  }, ({ context }) => {
    const affixed = affixPlan ? resolveAffixedRoot(rt, context, affixPlan) : undefined;
    const spelled = spellAttempt(rt, context, affixed);
    const root = spelled.root;
    const rootPhonemeCount = countPhonemes(root);
    const letterLength = context.word.written.clean.length;
    const attemptScore = scoreGenerationAttempt(
      rootPhonemeCount,
      targetPhonemeCountRoot,
      letterLength,
      root.length,
      lengthRules.letterLengthTargets,
    );
    return {
      value: { context, spelled },
      score: attemptScore,
      lengths: { syllables: root.length, phonemes: rootPhonemeCount, letters: letterLength },
      relaxedAfter: resolveLetterLengthRelaxedAfter(lengthRules, root.length, letterLength),
    };
  }, rejectionTrace);
  const { context, spelled } = selection.selected.value;
  return finishWord(rt, selectAttempt(context, spelled), wordStreams.key, rejectionTrace?.finish(selection));
}

/**
 * Build a lexical root; morphology, spelling and surface realization follow.
 * Selection, structural repairs and stress run inside the root engine.
 */
function runPipeline(
  rt: GeneratorRuntime,
  context: AttemptContext,
  mode: GenerationMode,
  affixes: NonBareMorphologyPlan | undefined,
  wordStream: () => RNG,
  edges: RootEdgeLengths,
): void {
  const plans = context.syllablePlans;
  if (plans.length !== context.syllableCount) {
    throw new Error(`Top-down syllable plan mismatch: expected ${context.syllableCount}, got ${plans.length}`);
  }
  context.word.syllables = rt.rootEngine.buildRoot(plans, {
    mode,
    targets: {
      syllables: context.syllableCount,
      phonemes: context.targetPhonemeCount,
      edges,
    },
    affixes,
    streams: context.streams,
    wordStream,
    trace: context.trace,
  });
  context.currSyllableIndex = context.word.syllables.length;
}

const MAX_FORCED_SYLLABLE_COUNT = 7;
const MAX_BATCH_COUNT = 1_000_000;

function resolveForcedSyllableCount(options: WordGenerationOptions): number {
  const syllableCount = options.syllableCount;
  if (syllableCount === undefined || syllableCount === 0) return 0;
  if (
    !Number.isInteger(syllableCount) ||
    syllableCount < 1 ||
    syllableCount > MAX_FORCED_SYLLABLE_COUNT
  ) {
    throw new RangeError(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
  }
  return syllableCount;
}

function resolveBatchCount(count: number): number {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError("count must be a non-negative integer.");
  }
  if (count > MAX_BATCH_COUNT) {
    throw new RangeError(
      `count must be less than or equal to ${MAX_BATCH_COUNT}.`,
    );
  }
  return count;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Creates a word generator from a {@link LanguageConfig}.
 *
 * All phoneme inventories, grapheme maps, sonority levels, and cluster
 * constraints are derived from the config at creation time — no global
 * state is referenced during generation.
 *
 *
 * @param config - The language configuration to build from.
 * @returns A {@link WordGenerator} instance.
 *
 * @example
 * ```ts
 * import { createGenerator, englishConfig } from "word-generator";
 *
 * const gen = createGenerator(englishConfig);
 * const word = gen.generateWord({ seed: 42 });
 * console.log(word.written.clean);
 * ```
 */
export function createGenerator(config: LanguageConfig, options: GeneratorOptions = {}): WordGenerator {
  const rt = buildRuntime(config, options);

  return {
    generateWord: (options: WordGenerationOptions = {}): Word => {
      return generateOneWord(rt, resolveGenerationOptions(options));
    },
  };
}

// ---------------------------------------------------------------------------
// Default English instance (built once, shared by public API + test helpers)
// ---------------------------------------------------------------------------

const defaultRuntime = buildRuntime(englishConfig);

/**
 * Generates a random English-like word. Shorthand for the default English generator.
 *
 * @example
 * ```ts
 * import { generateWord } from "word-generator";
 * const word = generateWord();
 * const affixed = generateWord({ morphology: true });
 * ```
 */
export const generateWord = (options: WordGenerationOptions = {}): Word => {
  return generateOneWord(defaultRuntime, resolveGenerationOptions(options));
};

/**
 * Generate multiple words sharing a single RNG instance.
 *
 * With a shared RNG, `generateWords(50, { seed: 42 })` is deterministic AND
 * produces different words for each index. This is **not** equivalent to
 * calling `generateWord({ seed: 42 })` 50 times — the latter creates 50
 * identical RNG streams and therefore 50 identical words.
 *
 * @param count - Number of words to generate. Must be an integer from 0 to 1,000,000.
 * @param options - Generation options (seed, rand, syllableCount, etc.).
 * @returns An array of generated {@link Word} objects.
 *
 * @example
 * ```ts
 * import { generateWords } from "word-generator";
 * const words = generateWords(50, { seed: 42 });
 * // All 50 words are different but fully deterministic.
 * const affixed = generateWords(50, { morphology: true });
 * ```
 */
export const generateWords = (
  count: number,
  options: WordGenerationOptions = {},
): Word[] => {
  const total = resolveBatchCount(count);
  const resolved = resolveGenerationOptions(options);
  const results: Word[] = [];
  for (let i = 0; i < total; i++) {
    results.push(generateOneWord(defaultRuntime, resolved));
  }
  return results;
};

export default generateWord;

// ---------------------------------------------------------------------------
// Test helpers — exported for unit tests, not part of the public API
// ---------------------------------------------------------------------------

let englishLegacySelectionRuntime: LegacySelectionRuntime | undefined;

/** Legacy selection tables for the English language config, built on first use. */
function englishLegacySelection(): LegacySelectionRuntime {
  englishLegacySelectionRuntime ??= buildLegacySelectionRuntime(
    legacyWeightedConfigFromLanguage(englishConfig),
  );
  return englishLegacySelectionRuntime;
}

/** @internal Build a cluster with the English legacy-weighted selection tables. For tests only. */
export function _buildCluster(context: ClusterContext): Phoneme[] {
  return buildCluster(englishLegacySelection(), context);
}

/** @internal Check cluster validity using the default English runtime. For tests only. */
export function _isValidCluster(
  cluster: Phoneme[],
  position: "onset" | "coda" | "nucleus",
): boolean {
  return isValidCluster(englishLegacySelection(), cluster, position);
}
