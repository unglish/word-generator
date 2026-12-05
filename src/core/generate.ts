import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import { measureSpellingBudgets } from "./spelling-budget.js";
import {
  Phoneme,
  WordGenerationContext,
  WordGenerationOptions,
  Word,
  LexicalForm,
  Syllable,
  GenerationMode,
} from "../types.js";
import { type RNG, createSeededRng, createDefaultRng } from "../utils/random.js";
import {
  LanguageConfig,
  validateConfig,
  resolveLetterLengthRelaxedAfter,
  ResolvedStressRules,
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
import { chooseRootAttempt, type RootSelection } from "./root-attempt-search.js";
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
import {
  ROOT_ATTEMPT_CRITERIA, assessAttempt, scoreGenerationAttempt, type AttemptAssessment, type AttemptScore,
} from "./length-semantics.js";
import { sampleRootLengths, type RootLengthPolicy } from "./syllable-sampling.js";
import {
  TraceCollector,
  traceStage,
  snapshotSyllables,
  type SelectionTrace,
  type OrthographySource,
  type AttemptLengths,
  type PrunedAttemptLengths,
  type WrittenTargetAttempt,
  type WrittenTargetCandidate,
  type WrittenTargetIdentity,
  type WrittenTargetTrace,
} from "./trace.js";
import { createMedialOnsetDoubler } from "./medial-onset-doubling.js";
import {
  BETWEEN_STAGES, createWordStreams, formatStreamKey, inStage, STAGE_STREAM_SCHEME,
  type StreamContext, type StreamKey, type WordStreams,
} from "./stage-streams.js";
import type { PhonotacticTables } from "./phonotactic-tables.js";
import { repetitionForMode, type RootBuildInput, type RootEngine, type RootTargets } from "./root-engine.js";
import {
  sampleRootFinalCodaLength,
  sampleRootInitialOnsetLength,
  type RootEdgePolicy,
} from "./shape-planner.js";
import { createRootEngineFromLanguage } from "./engines/registry.js";
import { rootPhonologyFromLanguage } from "./engines/language-adapters.js";
import "./engines/builtin.js";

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
  resolvedStress: ResolvedStressRules;
  resolvedPronunciation: PronunciationRuntimeConfig;
  generateWrittenForm: WrittenFormGenerator;
  applyGapSpellings: GapSpellingApplicator;
  doubleMedialOnset: ReturnType<typeof createMedialOnsetDoubler>;
  nucleusRepair: NucleusRepairPolicy;
  onsetPrependerSet?: Set<string>;
  rootLengthPolicy: RootLengthPolicy;
  rootEdgePolicy: RootEdgePolicy;
}

export function buildRuntime(input: LanguageConfig): GeneratorRuntime {
  validateConfig(input);
  // The no-target comparator removes both uses of the written length policy:
  // root acceptance and the score-neutral guard in the late medial writer.
  const config = input.experimentalWrittenTargeting === "off"
    ? {
      ...input,
      syllableStructure: {
        ...input.syllableStructure,
        letterLengthTargets: undefined,
        letterLengthRelaxedAfter: undefined,
      },
    }
    : input;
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
    nucleusRepair,
    resolvedStress,
    resolvedPronunciation,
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

/**
 * One root attempt's context. Its stage streams travel with it, so every stage
 * of the attempt, including the finishing stages of a selected attempt, binds
 * that attempt's streams with {@link inStage}.
 */
type AttemptContext = WordGenerationContext & StreamContext & { targetPhonemeCount: number };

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

type WrittenTargetMode = NonNullable<LanguageConfig["experimentalWrittenTargeting"]>;

interface RetainedSounds {
  index: number;
  context: AttemptContext;
  root: Syllable[];
  affixed?: AffixedRoot;
  lengths: PrunedAttemptLengths;
  trace?: WrittenTargetAttempt;
}

interface WriterCandidate {
  attemptIndex: number;
  index: number;
  value: { context: AttemptContext; spelled: SpelledRoot };
  score: AttemptScore;
  assessment: AttemptAssessment;
  lengths: AttemptLengths;
}

const MAX_WRITER_CANDIDATES = 3;

function snapshotWriterInput(
  root: Syllable[],
  assembled: Syllable[],
  prepared: PreparedMorphology | undefined,
): WrittenTargetIdentity {
  return {
    root: snapshotSyllables(root),
    assembled: snapshotSyllables(assembled),
    affixes: prepared
      ? {
        template: prepared.plan.template,
        rootSyllableStart: prepared.rootSyllableStart,
        prefix: prepared.prefix,
        suffix: prepared.suffix,
      }
      : { template: "bare", rootSyllableStart: 0 },
  };
}

function prepareWriterInput(
  rt: GeneratorRuntime,
  index: number,
  context: AttemptContext,
  affixPlan: NonBareMorphologyPlan | undefined,
): RetainedSounds {
  const proposalRoot = context.trace ? snapshotSyllables(context.word.syllables) : undefined;
  const affixed = affixPlan ? resolveAffixedRoot(rt, context, affixPlan) : undefined;
  const root = affixed?.root ?? context.word.syllables;
  const trace: WrittenTargetAttempt | undefined = proposalRoot && {
    ...snapshotWriterInput(root, context.word.syllables, affixed?.morphology),
    index,
    proposalRoot,
    outcome: "sound-rejection",
    candidates: [],
  };
  return { index, context, affixed, root, trace, lengths: { syllables: root.length, phonemes: countPhonemes(root) } };
}

function betterWriterCandidate(candidate: WriterCandidate, best: WriterCandidate | undefined): boolean {
  if (!best) return true;
  if (candidate.score.phonemeDistance !== best.score.phonemeDistance) {
    return candidate.score.phonemeDistance < best.score.phonemeDistance;
  }
  // In iteration order, a tie keeps the earlier root, then its earlier spelling.
  return candidate.score.letterPenalty < best.score.letterPenalty;
}

function writeExperimentalCandidates(
  rt: GeneratorRuntime,
  retained: RetainedSounds,
  wordStreams: WordStreams,
  phase: WrittenTargetCandidate["phase"],
): WriterCandidate {
  const { context, root, affixed, trace, lengths } = retained;
  const { targetPhonemeCount } = context;
  const rules = rt.config.syllableStructure;
  const { letterLengthTargets: letterTargets } = rules;
  const maxCandidates = letterTargets ? MAX_WRITER_CANDIDATES : 1;

  // Bare overrides match the realized phones. Realize the shared bare surface
  // once on its own stream; each writer candidate runs the override on that same surface.
  const assembled = context.word.syllables;
  if (!affixed) {
    context.word.lexical = {
      root: cloneSyllables(root),
      syllables: cloneSyllables(root),
      rootSyllableStart: 0,
    };
    inStage(context, "render_pronunciation", () => realizeSurface(rt, context));
  }

  let best: WriterCandidate | undefined;
  for (let index = 0; index < maxCandidates; index++) {
    // The original spell stream supplies candidate zero. Alternates use disjoint
    // indices in that namespace and leave sound, affix, surface and finalizer draws alone.
    const entropyIndex = retained.index + index * ROOT_ATTEMPT_CRITERIA.maxAttempts;
    const replay = index > 0 ? wordStreams.experimentalSpelling(entropyIndex) : undefined;
    const candidateContext: AttemptContext = {
      ...context,
      streams: replay
        ? (stage) => stage === "spell" ? replay : context.streams(stage)
        : context.streams,
      trace: context.trace?.forkBeforeSpelling(),
      word: { ...context.word, syllables: cloneSyllables(context.word.syllables), written: { clean: "", hyphenated: "" } },
    };
    const candidateRoot = cloneSyllables(root);
    const identity = trace && snapshotWriterInput(
      candidateRoot,
      affixed ? candidateContext.word.syllables : assembled,
      affixed?.morphology,
    );
    let spelled: SpelledRoot;
    if (affixed) {
      spelled = spellAttempt(rt, candidateContext, { root: candidateRoot, morphology: affixed.morphology });
    } else {
      const baseSpelling = inStage(candidateContext, "spell", () =>
        spellLexicalRoot(rt, candidateContext, candidateRoot, 0));
      inStage(candidateContext, "spell", () => rt.applyGapSpellings(candidateContext, baseSpelling));
      spelled = { root: candidateRoot, baseSpelling };
    }

    // Score the spelling before written attachment, retaining the full root
    // writer (including its licensed repairs) and any bare-only exact override.
    const written = candidateContext.word.written.clean;
    const candidateLengths = { ...lengths, letters: written.length };
    const score = scoreGenerationAttempt(
      lengths.phonemes, targetPhonemeCount, candidateLengths.letters, lengths.syllables, letterTargets,
    );
    const relaxedAfter = letterTargets
      ? resolveLetterLengthRelaxedAfter(rules, lengths.syllables, candidateLengths.letters)
      : undefined;
    const assessment = assessAttempt(score, retained.index, ROOT_ATTEMPT_CRITERIA, relaxedAfter);
    if (trace && identity) {
      trace.candidates.push({
        ...identity, index, entropyIndex, phase, written, score,
        acceptedBy: assessment.acceptedBy,
        scheduledRelaxedAfter: assessment.scheduledRelaxedAfter,
      });
    }
    const candidate = {
      attemptIndex: retained.index, index, value: { context: candidateContext, spelled },
      score, assessment, lengths: candidateLengths,
    };
    if (assessment.acceptedBy) return candidate;
    if (betterWriterCandidate(candidate, best)) best = candidate;
  }
  if (!best) throw new Error("The retained root must receive at least one spelling");
  return best;
}

function chooseExperimentalWrittenTarget({
  rt, mode, propose, affixPlan, wordStreams, targetPhonemes, observer,
}: {
  rt: GeneratorRuntime;
  mode: WrittenTargetMode;
  propose: (index: number) => { context: AttemptContext };
  affixPlan: NonBareMorphologyPlan | undefined;
  wordStreams: WordStreams;
  targetPhonemes: number;
  observer: RejectionTraceCollector | undefined;
}): {
  selection: RootSelection<WriterCandidate["value"]>;
  trace?: WrittenTargetTrace;
} {
  const soundsRejected: RetainedSounds[] = [];
  const attempts: WrittenTargetAttempt[] = [];
  let best: WriterCandidate | undefined;
  let attemptsExecuted = 0;
  const { maxAttempts } = ROOT_ATTEMPT_CRITERIA;
  for (let index = 0; index < maxAttempts; index++) {
    const retained = prepareWriterInput(rt, index, propose(index).context, affixPlan);
    attemptsExecuted++;
    if (retained.trace) attempts.push(retained.trace);
    if (retained.lengths.phonemes !== targetPhonemes) {
      soundsRejected.push(retained);
      continue;
    }
    const candidate = writeExperimentalCandidates(rt, retained, wordStreams, "selection");
    observer?.record(candidate.lengths, candidate.assessment);
    if (retained.trace) retained.trace.outcome = candidate.assessment.acceptedBy ? "accepted" : "writer-veto";
    if (candidate.assessment.acceptedBy) {
      best = candidate;
      break;
    }
    if (betterWriterCandidate(candidate, best)) best = candidate;
  }

  // There is no sound match to re-use only if every root misses. Spelling any
  // closest ties here can affect fallback ranking, but cannot accept a root.
  const closestMiss = best ? Infinity : Math.min(
    ...soundsRejected.map(({ lengths }) => Math.abs(lengths.phonemes - targetPhonemes)),
  );
  const useLetterTieBreak = Boolean(rt.config.syllableStructure.letterLengthTargets);
  for (const retained of soundsRejected) {
    const distance = Math.abs(retained.lengths.phonemes - targetPhonemes);
    if (distance !== closestMiss || (!useLetterTieBreak && best)) {
      observer?.recordPruned(retained.lengths);
      continue;
    }
    const candidate = writeExperimentalCandidates(rt, retained, wordStreams, "exhaustion");
    observer?.record(candidate.lengths, candidate.assessment);
    if (betterWriterCandidate(candidate, best)) best = candidate;
  }
  if (!best) throw new Error("Failed to generate word");
  const { acceptedBy, scheduledRelaxedAfter } = best.assessment;
  return {
    selection: {
      selected: best, selectedAttempt: best.attemptIndex, attemptsExecuted, acceptedBy, scheduledRelaxedAfter,
    },
    trace: observer && {
      mode,
      soundRejections: soundsRejected.length,
      writerVetoes: attempts.filter((attempt) => attempt.outcome === "writer-veto").length,
      writerCalls: attempts.reduce((total, attempt) => total + attempt.candidates.length, 0),
      selectedSpelling: best.index,
      attempts,
    },
  };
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
  const proposeRoot = (attempt: number) => {
    const streams = wordStreams.attempt(attempt);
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
      trace: traceCollector,
    };
    runPipeline(rt, context, mode, affixPlan, () => wordStreams.freshWord("engine_word"), rootTargets);
    return {
      context,
      lengths: { syllables: context.word.syllables.length, phonemes: countPhonemes(context.word.syllables) },
    };
  };

  const writtenTargetMode = rt.config.experimentalWrittenTargeting;
  const experiment = writtenTargetMode && chooseExperimentalWrittenTarget({
    rt, mode: writtenTargetMode, propose: proposeRoot, affixPlan, wordStreams,
    targetPhonemes: targetPhonemeCountRoot, observer: rejectionTrace,
  });
  const selection = experiment?.selection ?? chooseRootAttempt(
    ROOT_ATTEMPT_CRITERIA, targetPhonemeCountRoot, proposeRoot, ({ context }) => {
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
    }, rejectionTrace,
  );
  const { context, spelled } = selection.selected.value;
  const word = finishWord(rt, selectAttempt(context, spelled), wordStreams.key, rejectionTrace?.finish(selection));
  if (word.trace && experiment?.trace) word.trace.writtenTargeting = experiment.trace;
  return word;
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
  targets: RootTargets,
): void {
  const input: RootBuildInput = {
    mode,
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
