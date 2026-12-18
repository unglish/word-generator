import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import { measureSpellingBudgets } from "./spelling-budget.js";
import {
  Phoneme,
  WordGenerationContext,
  WordGenerationOptions,
  Word,
  LexicalForm,
  Syllable,
} from "../types.js";
import { type RNG, createSeededRng, createDefaultRng } from "../utils/random.js";
import { optionalSetting } from "../config/optional-setting.js";
import {
  LanguageConfig,
  type StressedRootOpening,
  validateConfig,
  resolveLetterLengthRelaxedAfter,
  resolveRootReadings,
  resolveAspirationRules,
} from "../config/language.js";
import { englishConfig } from "../config/english.js";
import {
  realizePronunciation,
  PronunciationRuntimeConfig,
} from "./pronounce.js";
import {
  repairConsonantLetters,
  type RootAttachment,
} from "./write.js";
import {
  createGapSpellingApplicator,
  type GapSpellingApplicator,
} from "./gap-spelling.js";
import type { BaseSpelling } from "./base-spelling.js";
import { clearBannedSecondaryStress } from "./stress-repair.js";
import {
  repairAffixBoundaryNucleus,
  repairStressedNuclei,
  type NucleusRepairPolicy,
} from "./nucleus-repair.js";
import { RejectionTraceCollector } from "./rejection-trace.js";
import { matchesOpening, preservesOtherSoundsAndLetters, tryOpening } from "./selected-ending.js";
import { chooseRootAttempt } from "./root-attempt-search.js";
import { assertRootRimeCompatibility } from "./rime-compatibility.js";
import {
  attachRootWritten,
  planMorphology,
  prepareMorphology,
  resolvePlanForRoot,
  resoundedRootPhones,
  writeMorphology,
} from "./morphology/index.js";
import type { PreparedMorphology } from "./morphology/index.js";
import { clonePhoneme, cloneSyllables } from "./lexical.js";
import { renderPronunciation } from "../utils/pronunciation.js";
import {
  assessAttempt, MAX_FORCED_SYLLABLE_COUNT, ROOT_ATTEMPT_CRITERIA, scoreGenerationAttempt,
} from "./length-semantics.js";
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
import type { PhonotacticTables } from "./phonotactic-tables.js";
import type { RootBuildInput, RootEngine, RootPhonology, RootTargets } from "./root-engine.js";
import {
  sampleRootFinalCodaLength,
  sampleRootInitialOnsetLength,
  type RootEdgePolicy,
} from "./shape-planner.js";
import { createRootEngineFromLanguage } from "./engines/registry.js";
import { rootPhonologyFromLanguage } from "./engines/language-adapters.js";
import "./engines/builtin.js";
import { createWriterFromLanguage, writeRoot, type Writer, type WriterInput } from "./writers/registry.js";
import "./writers/builtin.js";

// ---------------------------------------------------------------------------
// Runtime: pre-computed data derived from a LanguageConfig
// ---------------------------------------------------------------------------

/**
 * The pipeline's own tables and settings. Legality tables and stress rules
 * are built once and shared with the root engine. The engine's other
 * settings are translated once into its own config, which the pipeline
 * never reads.
 */
interface GeneratorRuntime extends PhonotacticTables {
  config: LanguageConfig;
  rootEngine: RootEngine;
  resolvedStress: RootPhonology["stress"];
  resolvedPronunciation: PronunciationRuntimeConfig;
  writer: Writer;
  applyGapSpellings: GapSpellingApplicator;
  doubleMedialOnset: ReturnType<typeof createMedialOnsetDoubler>;
  nucleusRepair: NucleusRepairPolicy;
  stressedRootOpening?: StressedRootOpening;
  onsetPrependerSet?: Set<string>;
  rootLengthPolicy: RootLengthPolicy;
  rootEdgePolicy: RootEdgePolicy;
}

const copyWeights = (weights: [number, number][]): [number, number][] =>
  weights.map(([value, weight]) => [value, weight]);

export function buildRuntime(config: LanguageConfig): GeneratorRuntime {
  validateConfig(config);
  const phonology = rootPhonologyFromLanguage(config);
  const { tables, stress: resolvedStress, nucleusRepair } = phonology;
  const resolvedPronunciation: PronunciationRuntimeConfig = {
    aspiration: resolveAspirationRules(config.pronunciation.aspiration),
    vowelReduction: config.pronunciation.vowelReduction,
    secondaryStressBan: resolvedStress.nucleus.secondaryStressBan,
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
    rootEngine: createRootEngineFromLanguage(config, phonology),
    ...resolveRootReadings(config),
    nucleusRepair,
    resolvedStress,
    resolvedPronunciation,
    writer: createWriterFromLanguage(config),
    applyGapSpellings: createGapSpellingApplicator(config),
    doubleMedialOnset: createMedialOnsetDoubler(config),
    onsetPrependerSet: cl?.onsetPrependers
      ? new Set(cl.onsetPrependers)
      : undefined,
    rootLengthPolicy: {
      // Copied: validateConfig checked the stress table against these weights.
      phonemeLengthWeights: copyWeights(config.phonemeLengthWeights),
      phonemeToSyllableWeights: Object.fromEntries(Object.entries(config.phonemeToSyllableWeights)
        .map(([phonemes, weights]) => [phonemes, copyWeights(weights)])),
      maxOnsetLength: cl?.maxOnset ?? config.syllableStructure.maxOnsetLength,
      maxCodaLength: cl?.maxCoda ?? config.syllableStructure.maxCodaLength,
    },
    rootEdgePolicy: {
      ...lengthLimits,
      rootInitial: optionalSetting(config.generationWeights.onsetLength, "rootInitial"),
      rootFinal: optionalSetting(config.generationWeights.codaLength, "rootFinal"),
      planGuardProbability: config.hiatusPolicy?.planGuardProbability,
    },
  };
}

/**
 * One root attempt's context. Its stage streams travel with it, so every stage
 * of the attempt, including the finishing stages of a selected attempt, binds
 * that attempt's streams with {@link inStage}.
 */
type AttemptContext = WordGenerationContext & StreamContext & {
  targetPhonemeCount: number;
  attemptIndex: number;
  bareScheduleRoll?: number;
};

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
  syllableCount: number;
  options: WordGenerationOptions;
}

function resolveGenerationOptions(
  options: WordGenerationOptions,
): ResolvedGenerationOptions {
  return {
    rand: resolveRng(options),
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

function rootLengthScore(rt: GeneratorRuntime, context: AttemptContext, root: Syllable[], letters: number) {
  const rules = rt.config.syllableStructure;
  const phonemes = countPhonemes(root);
  const licensed = letters !== 1 || (phonemes === 1 &&
    rt.config.writtenFormConstraints?.oneLetterWords?.some(rule => rule.phoneme === root[0].nucleus[0]?.sound));
  return {
    score: scoreGenerationAttempt(phonemes, context.targetPhonemeCount, letters, root.length, rules.letterLengthTargets),
    lengths: { syllables: root.length, phonemes, letters },
    relaxedAfter: resolveLetterLengthRelaxedAfter(
      rules, root.length, letters, rt.rootEngine.id === "sound-first", licensed ? context.bareScheduleRoll : undefined,
    ),
  };
}

/**
 * Spell base-root syllables into `context.word.written` and return their base
 * spelling; their indices stay root-relative in the orthography trace.
 * `following` is the planned suffix's spelling, so the root's last grapheme can
 * respect letter conditions across the root edge.
 */
function spellLexicalRoot(
  rt: GeneratorRuntime,
  context: AttemptContext,
  root: Syllable[],
  wordSyllableStart: number,
  following?: string,
  attachment?: RootAttachment,
): BaseSpelling {
  const source: OrthographySource = { kind: "lexical-root", wordSyllableStart };
  assertRootRimeCompatibility(root, rt.nucleusRepair.rimes);
  const input: WriterInput = {
    syllables: root, rand: context.rand, trace: context.trace, source, following, attachment,
    acceptsLength: letters => {
      const { score, relaxedAfter } = rootLengthScore(rt, context, root, letters);
      return assessAttempt(score, context.attemptIndex, ROOT_ATTEMPT_CRITERIA, relaxedAfter).acceptedBy !== null;
    },
  };
  const { written, spelling } = traceStage(
    context.trace,
    "generateWrittenForm",
    input,
    () => writeRoot(rt.writer, input),
  );
  context.word.written = written;
  return spelling;
}

function realizeSurface(
  rt: GeneratorRuntime,
  context: WordGenerationContext,
): void {
  traceStage(context.trace, "generatePronunciation", context.word, () =>
    realizePronunciation(context, rt.resolvedPronunciation),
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
 * spelled `root`. Only {@link selectAttempt} makes the detached lexical form
 * that is returned to the caller.
 */
type SpelledRoot = (Pick<LexicalForm, "root"> | AffixedRoot) & { baseSpelling: BaseSpelling };

/** Match the bare root's initial stressed vowel reading when one is configured. */
function selectedOpening(rt: GeneratorRuntime, spelled: SpelledRoot, affixes?: NonBareMorphologyPlan) {
  const opening = rt.stressedRootOpening;
  if (!affixes && opening && matchesOpening(spelled.root, opening)
    && spelled.baseSpelling.surface().startsWith(opening.letter)) return opening;
  return undefined;
}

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
  // Affix-side random choices (host-condition affix redraws, boundary nucleus
  // repairs, hiatus bridges, stressed-nucleus re-picks) draw from the
  // attempt's preview_morphology stream.
  return inStage(context, "preview_morphology", () => {
    const resolved = rt.config.morphology
      ? resolvePlanForRoot(rt.config.morphology, morphPlan, context.word.syllables, context.rand)
      : undefined;
    const activePlan = resolved?.plan ?? morphPlan;
    if (traceCollector?.morphologyTrace && resolved && (resolved.hostRedraws.length || resolved.inflection)) {
      traceCollector.morphologyTrace.prefix = activePlan.prefix?.written;
      traceCollector.morphologyTrace.suffix = activePlan.suffix?.written;
      traceCollector.morphologyTrace.syllableReduction = resolved.syllableReduction;
      if (resolved.hostRedraws.length) traceCollector.morphologyTrace.hostRedraws = resolved.hostRedraws;
      if (resolved.inflection) traceCollector.morphologyTrace.inflection = resolved.inflection;
    }
    if (activePlan.suffix?.openFinalNucleusReplacements?.length) {
      repairAffixBoundaryNucleus(
        context,
        rt.nucleusRepair,
        activePlan.suffix.openFinalNucleusReplacements,
        activePlan.suffix.written,
      );
    }
    const lexicalRoot = cloneSyllables(context.word.syllables);
    const prepared = traceStage(
      traceCollector,
      "assembleMorphology",
      context.word,
      () => prepareMorphology(rt, context, activePlan),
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

/** Spell a bare root and realize its surface segments for exact gap spellings. */
function spellBareWord(
  rt: GeneratorRuntime,
  context: AttemptContext,
): SpelledRoot {
  const syllables = context.word.syllables;
  const baseSpelling = inStage(context, "spell", () => spellLexicalRoot(rt, context, syllables, 0));
  // Pronunciation detaches the surface from these working lexical syllables.
  context.word.lexical = {
    root: syllables,
    syllables,
    rootSyllableStart: 0,
  };
  inStage(context, "render_pronunciation", () => realizeSurface(rt, context));
  // Exact bare-word overrides retain their existing place in root scoring. They
  // match the realized syllables, so pronunciation draws can change which applies.
  inStage(context, "spell", () => rt.applyGapSpellings(context, baseSpelling));
  return { root: syllables, baseSpelling };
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

/** Detach the selected word's lexical root and assembled syllables for output. */
function selectAttempt(
  context: AttemptContext,
  spelled: SpelledRoot,
): SelectedAttempt {
  const { root, baseSpelling } = spelled;
  if (!isAffixedRoot(spelled)) {
    const lexicalRoot = cloneSyllables(root);
    context.word.lexical = {
      root: lexicalRoot,
      syllables: cloneSyllables(root),
      rootSyllableStart: 0,
    };
    return { context, root: lexicalRoot, baseSpelling };
  }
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
  context.word.pronunciation = renderPronunciation(context.word.syllables);
  if (traceCollector && selection) {
    traceCollector.random = { scheme: STAGE_STREAM_SCHEME, key: formatStreamKey(key) };
    traceCollector.engine = rt.rootEngine.id;
    traceCollector.writer = rt.writer.id;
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
  { rand, syllableCount, options }: ResolvedGenerationOptions,
): Word {
  // Vowel reduction reads the pipeline's own repetition policy.
  const rootRepetition = optionalSetting(rt.config, "rootRepetition");
  const applyMorph = options.morphology ?? true;
  const enableTrace = options.trace ?? false;
  const morphConfig = applyMorph && rt.config.morphology?.enabled
    ? rt.config.morphology
    : undefined;
  const wordStreams = createWordStreams(rand);
  const constraintsRand = wordStreams.word("set_constraints");
  const { phonemes: targetPhonemeCountRoot, syllables: sampledSyllableCount } = sampleRootLengths(
    rt.rootLengthPolicy, constraintsRand, syllableCount > 0 ? syllableCount : undefined,
  );
  // The affix plan has its own stream, so affix changes leave root shapes alone.
  const morphPlan = morphConfig
    ? planMorphology(morphConfig, wordStreams.word("plan_morphology"), sampledSyllableCount)
    : undefined;
  const affixPlan = morphPlan && morphPlan.plan.template !== "bare"
    ? morphPlan.plan
    : undefined;
  const useBareSchedule = !affixPlan && rt.rootEngine.id === "joint-rime-onset"
    && rt.writer.id === "fitted-pair-trigram" && !rt.config.gapSpellings?.length;
  const finalCodaLength = sampleRootFinalCodaLength(
    rt.rootEdgePolicy, targetPhonemeCountRoot, sampledSyllableCount, constraintsRand,
  );
  // Keep root edges fixed through retries so acceptance cannot reweight these draws.
  const edges = {
    finalCodaLength,
    initialOnsetLength: sampleRootInitialOnsetLength(
      rt.rootEdgePolicy, targetPhonemeCountRoot, sampledSyllableCount, finalCodaLength, constraintsRand,
    ),
  };
  // Share one rounding draw across retries, writer length checks and winner replay.
  const bareScheduleRoll = useBareSchedule ? constraintsRand() : undefined;
  const rejectionTrace = enableTrace ? new RejectionTraceCollector(ROOT_ATTEMPT_CRITERIA) : undefined;

  const rootTargets = {
    syllables: sampledSyllableCount,
    phonemes: targetPhonemeCountRoot,
    edges,
  };
  const propose = (attempt: number, streams = wordStreams.attempt(attempt)) => {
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
      bareScheduleRoll,
      attemptIndex: attempt,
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
      trace: traceCollector,
    };
    runPipeline(rt, context, affixPlan, () => wordStreams.freshWord("engine_word"), rootTargets);
    return {
      context,
      lengths: { syllables: context.word.syllables.length, phonemes: countPhonemes(context.word.syllables) },
    };
  };
  const spell = (context: AttemptContext) => {
    const affixed = affixPlan ? resolveAffixedRoot(rt, context, affixPlan) : undefined;
    const spelled = spellAttempt(rt, context, affixed);
    return {
      value: { context, spelled },
      ...rootLengthScore(rt, context, spelled.root, context.word.written.clean.length),
    };
  };
  const selection = chooseRootAttempt(ROOT_ATTEMPT_CRITERIA, targetPhonemeCountRoot, propose,
    ({ context }) => spell(context), rejectionTrace);
  const { context, spelled } = selection.selected.value;
  const evidence = rejectionTrace?.finish(selection);
  const original = finishWord(rt, selectAttempt(context, spelled), wordStreams.key, evidence);
  if (!selection.acceptedBy) return original;
  const opening = selectedOpening(rt, spelled, affixPlan);
  if (!opening) return original;

  // The search owns the retry history. Only replay its winner, starting from
  // the same seeds so the new root has its own complete spelling and trace.
  const winner = selection.selectedAttempt;
  const alternate = propose(winner, wordStreams.freshAttempt(winner)).context;
  if (!tryOpening(alternate, rt.nucleusRepair, opening)) return original;
  const candidate = spell(alternate);
  const { lengths } = selection.selected;
  if (candidate.lengths.letters !== lengths.letters || candidate.lengths.phonemes !== lengths.phonemes
    || candidate.lengths.syllables !== lengths.syllables) return original;

  const replay = candidate.value.spelled;
  const revised = finishWord(rt, selectAttempt(alternate, replay), wordStreams.key, evidence);
  return preservesOtherSoundsAndLetters(original, revised, spelled.baseSpelling, replay.baseSpelling, opening)
    ? revised : original;
}

/**
 * Build a lexical root; morphology, spelling and surface realization follow.
 * Selection, structural repairs and stress run inside the root engine.
 */
function runPipeline(
  rt: GeneratorRuntime,
  context: AttemptContext,
  affixes: NonBareMorphologyPlan | undefined,
  wordStream: () => RNG,
  targets: RootTargets,
): void {
  const input: RootBuildInput = {
    targets,
    affixes,
    streams: context.streams,
    wordStream,
    trace: context.trace,
  };
  const engine = rt.rootEngine;
  const rand = context.streams("plan_shape");
  if ("planInterludes" in engine) {
    const plan = engine.planInterludes(targets, rand);
    if (plan.interludeLengths.length !== targets.syllables - 1) {
      throw new Error("Interlude count must match the gaps between nuclei");
    }
    if (context.trace) context.trace.interludePlan = plan;
    context.word.syllables = engine.buildFromInterludes(plan, input);
  } else {
    const plans = [...engine.planShape(targets, rand)];
    if (plans.length !== context.syllableCount) {
      throw new Error(`Top-down syllable plan mismatch: expected ${context.syllableCount}, got ${plans.length}`);
    }
    context.syllablePlans = plans;
    context.word.syllables = engine.buildRoot(plans, input);
  }
  context.currSyllableIndex = context.word.syllables.length;
}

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
export function createGenerator(config: LanguageConfig): WordGenerator {
  const rt = buildRuntime(config);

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
