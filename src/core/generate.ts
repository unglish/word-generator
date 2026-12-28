import type { NonBareMorphologyPlan } from "./morphology/plan.js";
import type {
  LexicalForm,
  Phoneme,
  Syllable,
  Word,
  WordGenerationContext,
  WordGenerationOptions,
} from "../types.js";
import { createDefaultRng, createSeededRng, type RNG } from "../utils/random.js";
import {
  type LanguageConfig,
  type MorphologyConfig,
  type StressedRootOpening,
  type WrittenFormConstraints,
} from "../config/language.js";
import { optionalSetting } from "../config/optional-setting.js";
import { compileVowelReduction, realizePronunciation, type PronunciationRuntimeConfig } from "./pronounce.js";
import { repairConsonantLetters } from "./consonant-letter-cap.js";
import { clearBannedSecondaryStress } from "./stress-repair.js";
import {
  repairAffixBoundaryNucleus,
  repairStressedNuclei,
  UnrepairableStress,
  type NucleusRepairPolicy,
} from "./nucleus-repair.js";
import { RejectionTraceCollector } from "./rejection-trace.js";
import { matchesOpening, preservesOtherSoundsAndLetters, tryOpening } from "./selected-ending.js";
import { chooseRootAttempt } from "./root-attempt-search.js";
import { assertRootRimeCompatibility } from "./rime-compatibility.js";
import {
  chooseSecondSuffix,
  drawsSuffixes,
  planMorphology,
  changeRepairedVowel,
  prepareMorphology,
  prepareSecondSuffix,
  resolvePlanForRoot,
  suffixVowels,
  writeMorphology,
  type PreparedMorphology,
} from "./morphology/index.js";
import { clonePhoneme, cloneSyllables } from "./lexical.js";
import { renderPronunciation } from "../utils/pronunciation.js";
import {
  MAX_FORCED_SYLLABLE_COUNT,
  ROOT_ATTEMPT_CRITERIA,
  scoreGenerationAttempt,
} from "./length-semantics.js";
import { sampleRootLengths, type RootLengthPolicy } from "./syllable-sampling.js";
import { TraceCollector, traceStage, type SelectionTrace } from "./trace.js";
import {
  BETWEEN_STAGES,
  createWordStreamsFromKey,
  drawStreamKey,
  formatStreamKey,
  inStage,
  STAGE_STREAM_SCHEME,
  type StreamContext,
  type StreamKey,
  type AttemptStreams,
  type WordStreams,
} from "./stage-streams.js";
import type { PhonotacticTables } from "./phonotactic-tables.js";
import {
  NoLegalRoot,
  type RootBuildInput,
  type RootEngine,
  type RootPhonology,
  type RootTargets,
} from "./root-engine.js";
import { validatedSections, type ConfigSections, type PronunciationSection } from "./config-sections.js";
import { createRootParts, type RootParts } from "./engines/registry.js";
import "./engines/builtin.js";
import {
  createWriter,
  writeChecked,
  writeRoot,
  type Writer,
  type WriterInput,
} from "./writers/registry.js";
import "./writers/builtin.js";
import type { BaseSpelling } from "./base-spelling.js";
import { screenWords } from "./word-search.js";
import { shareGroup, WordHarmony } from "./vowel-harmony.js";

export interface GeneratorRuntime extends PhonotacticTables {
  rootEngine: RootEngine;
  resolvedStress: RootPhonology["stress"];
  resolvedPronunciation: PronunciationRuntimeConfig;
  writer: Writer;
  nucleusRepair: NucleusRepairPolicy;
  stressedRootOpening?: StressedRootOpening;
  rootRepetition: PronunciationSection["rootRepetition"];
  morphology?: MorphologyConfig;
  writtenFormConstraints: WrittenFormConstraints;
  rootLengthPolicy: RootLengthPolicy;
  /** Holding this object lets other generators find and share the engine and tables. */
  rootParts: RootParts;
}

export function buildRuntime(config: LanguageConfig): GeneratorRuntime {
  return runtimeFrom(validatedSections(config));
}

/** Build a generator from the sections of a valid config. */
export function runtimeFrom({ root, phonology, targets, pronunciation, spelling, morphology }: ConfigSections): GeneratorRuntime {
  const rootParts = createRootParts({ root, phonology });
  const { tables, stress: resolvedStress, nucleusRepair } = rootParts.phonology;
  const resolvedPronunciation: PronunciationRuntimeConfig = {
    aspiration: pronunciation.aspiration,
    vowelReduction: compileVowelReduction(pronunciation.vowelReduction, tables.phonemeBySound),
    secondaryStressBan: resolvedStress.nucleus.secondaryStressBan,
    prevocalicOnly: new Set(pronunciation.prevocalicOnly),
  };
  const { maxOnsetLength, maxCodaLength } = tables;
  const writer = createWriter(spelling);
  if (tables.vowelHarmony && morphology && drawsSuffixes(morphology)) {
    if ((writer.scope ?? "root") === "root") {
      throw new Error("phonology.vowelHarmony changes suffix vowels, so suffixes need the direct writer or no writer.");
    }
    for (const suffix of morphology.suffixes) {
      if (!shareGroup(tables.vowelHarmony, suffixVowels(suffix, tables.positionPhonemes))) {
        throw new Error(`Suffix "-${suffix.written}" lists vowels from two phonology.vowelHarmony groups. List them all from one group: they change to match the root.`);
      }
    }
  }
  return {
    ...tables,
    rootParts,
    rootEngine: rootParts.engine,
    stressedRootOpening: pronunciation.stressedRootOpening,
    rootRepetition: pronunciation.rootRepetition,
    morphology,
    writtenFormConstraints: spelling.constraints,
    nucleusRepair,
    resolvedStress,
    resolvedPronunciation,
    writer,
    rootLengthPolicy: {
      ...targets,
      maxOnsetLength,
      maxCodaLength,
    },
  };
}

type AttemptContext = WordGenerationContext & StreamContext & {
  targetPhonemeCount: number;
  /** Consonants that a suffix has added to the root. The target does not count them. */
  addedConsonants: number;
  attemptIndex: number;
  targets: RootTargets;
};

export interface WordGenerator {
  generateWord: (options?: WordGenerationOptions) => Word;
  /** Every word draws from one stream, so a seed gives the same batch each time. */
  generateWords: (count: number, options?: WordGenerationOptions) => Word[];
}

function resolveRng(options: WordGenerationOptions): RNG {
  return options.rand ?? (options.seed !== undefined ? createSeededRng(options.seed) : createDefaultRng());
}

interface ResolvedGenerationOptions {
  rand: RNG;
  syllableCount: number;
  options: WordGenerationOptions;
}

function resolveGenerationOptions(options: WordGenerationOptions): ResolvedGenerationOptions {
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

function spellLexicalRoot(
  rt: GeneratorRuntime,
  context: AttemptContext,
  root: Syllable[],
  morphology?: PreparedMorphology,
): BaseSpelling {
  assertRootRimeCompatibility(root, rt.nucleusRepair.rimes);
  const input: WriterInput = {
    syllables: root,
    rand: context.rand,
    trace: context.trace,
    following: morphology?.suffixWritten,
    affixed: morphology !== undefined,
    prefixed: !!morphology?.prefixWritten,
    acceptsLength: () => countPhonemes(root) - context.addedConsonants === context.targetPhonemeCount,
  };
  if (rt.writer.scope === "none") return writeRoot(rt.writer, input).spelling;
  const { written, spelling } = traceStage(context.trace, "generateWrittenForm", input, () => writeRoot(rt.writer, input));
  context.word.written = written;
  return spelling;
}

function realizeSurface(rt: GeneratorRuntime, context: WordGenerationContext): void {
  traceStage(context.trace, "generatePronunciation", context.word, () =>
    realizePronunciation(context, rt.resolvedPronunciation));
}

/** Copy repaired vowels to the lexical root. Returns whether its last syllable had one. */
function carryRootStressRepairs(
  lexicalRoot: Syllable[],
  assembled: Syllable[],
  nucleiBeforeRepair: Phoneme[][],
  rootSyllableStart: number,
): boolean {
  let repaired = false;
  for (let rootIndex = 0; rootIndex < lexicalRoot.length; rootIndex++) {
    const finalIndex = rootSyllableStart + rootIndex;
    const finalSyllable = assembled[finalIndex];
    repaired = false;
    for (let index = 0; index < finalSyllable.nucleus.length; index++) {
      if (finalSyllable.nucleus[index] === nucleiBeforeRepair[finalIndex][index]) continue;
      lexicalRoot[rootIndex].nucleus[index] = clonePhoneme(finalSyllable.nucleus[index]);
      repaired = true;
    }
    if (repaired) lexicalRoot[rootIndex].stress = finalSyllable.stress;
  }
  return repaired;
}

interface AffixedRoot {
  root: Syllable[];
  morphology: PreparedMorphology;
}

type SpelledRoot = (Pick<LexicalForm, "root"> | AffixedRoot) & { baseSpelling: BaseSpelling };

function selectedOpening(rt: GeneratorRuntime, spelled: SpelledRoot, affixes?: NonBareMorphologyPlan) {
  const opening = rt.stressedRootOpening;
  if (!affixes && opening && matchesOpening(spelled.root, opening)
    && spelled.baseSpelling.surface().startsWith(opening.letter)) {
    return opening;
  }
  return undefined;
}

function isAffixedRoot(spelled: SpelledRoot): spelled is AffixedRoot & { baseSpelling: BaseSpelling } {
  return "morphology" in spelled;
}

interface SelectedAttempt {
  context: AttemptContext;
  morphology?: PreparedMorphology;
  root: Syllable[];
  baseSpelling: BaseSpelling;
}

function resolveAffixedRoot(
  rt: GeneratorRuntime,
  context: AttemptContext,
  morphPlan: NonBareMorphologyPlan,
): AffixedRoot {
  const traceCollector = context.trace;
  return inStage(context, "preview_morphology", () => {
    const resolved = rt.morphology
      ? resolvePlanForRoot(rt.morphology, morphPlan, context.word.syllables, context.rand)
      : undefined;
    const activePlan = resolved?.plan ?? morphPlan;
    if (traceCollector?.morphologyTrace && resolved && (resolved.hostRedraws.length || resolved.inflection || resolved.suffixChoice)) {
      traceCollector.morphologyTrace.prefix = activePlan.prefix?.written;
      traceCollector.morphologyTrace.suffix = activePlan.suffix?.written;
      traceCollector.morphologyTrace.syllableReduction = resolved.syllableReduction;
      if (resolved.hostRedraws.length) traceCollector.morphologyTrace.hostRedraws = resolved.hostRedraws;
      if (resolved.inflection) traceCollector.morphologyTrace.inflection = resolved.inflection;
      if (resolved.suffixChoice) traceCollector.morphologyTrace.suffixChoice = resolved.suffixChoice;
    }
    const harmony = new WordHarmony(rt.vowelHarmony, context.word.syllables);
    if (rt.vowelHarmony && activePlan.suffix) harmony.settle(suffixVowels(activePlan.suffix, rt.positionPhonemes));
    if (activePlan.suffix?.openFinalNucleusReplacements?.length) {
      context.addedConsonants = repairAffixBoundaryNucleus(
        context,
        rt.nucleusRepair,
        rt.positionPhonemes.coda,
        activePlan.suffix.openFinalNucleusReplacements,
        activePlan.suffix.written,
        harmony,
      );
    }
    const lexicalRoot = cloneSyllables(context.word.syllables);
    const prepared = traceStage(
      traceCollector,
      "assembleMorphology",
      context.word,
      () => prepareMorphology(rt, context, activePlan, harmony),
    );
    const rootSyllableStart = prepared.rootSyllableStart;
    const repairStress = (affixes: UnrepairableStress["affixes"]) => {
      const nucleiBeforeRepair = context.word.syllables.map((s) => [...s.nucleus]);
      try {
        repairStressedNuclei(context, rt.nucleusRepair, { syllables: lexicalRoot, start: rootSyllableStart, harmony });
      } catch (error) {
        if (error instanceof UnrepairableStress) error.affixes = affixes;
        throw error;
      }
      clearBannedSecondaryStress(context, rt.resolvedStress.nucleus);
      const finalVowelChanged = carryRootStressRepairs(lexicalRoot, context.word.syllables, nucleiBeforeRepair, rootSyllableStart);
      if (finalVowelChanged && !prepared.second) {
        changeRepairedVowel(rt, context, prepared, lexicalRoot.length);
      }
    };
    traceStage(traceCollector, "repairFinalStressedNuclei", context.word, () => repairStress(activePlan));
    const second = rt.morphology && activePlan.suffix && morphPlan.secondRoll !== undefined
      ? chooseSecondSuffix(rt.morphology, activePlan.suffix, context.word.syllables.at(-1), morphPlan.secondRoll)
      : undefined;
    if (second) {
      prepareSecondSuffix(rt, context, prepared, second);
      // The second suffix can promote a root vowel or demote a primary to a forbidden secondary.
      repairStress({ suffix: second });
      if (traceCollector?.morphologyTrace) traceCollector.morphologyTrace.secondSuffix = second.written;
    }
    return { root: lexicalRoot, morphology: prepared };
  });
}

function spellBareWord(rt: GeneratorRuntime, context: AttemptContext): SpelledRoot {
  const syllables = context.word.syllables;
  const baseSpelling = inStage(context, "spell", () => spellLexicalRoot(rt, context, syllables));
  context.word.lexical = { root: syllables, syllables, rootSyllableStart: 0 };
  inStage(context, "render_pronunciation", () => realizeSurface(rt, context));
  return { root: syllables, baseSpelling };
}

function spellAttempt(rt: GeneratorRuntime, context: AttemptContext, affixed: AffixedRoot | undefined): SpelledRoot {
  if (!affixed) return spellBareWord(rt, context);
  const { root, morphology } = affixed;
  const baseSpelling = inStage(context, "spell", () => spellLexicalRoot(rt, context, root, morphology));
  return { ...affixed, baseSpelling };
}

function selectAttempt(context: AttemptContext, spelled: SpelledRoot): SelectedAttempt {
  const { root, baseSpelling } = spelled;
  if (!isAffixedRoot(spelled)) {
    const lexicalRoot = cloneSyllables(root);
    context.word.lexical = { root: lexicalRoot, syllables: cloneSyllables(root), rootSyllableStart: 0 };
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

function spellAffixes(rt: GeneratorRuntime, context: AttemptContext, prepared: PreparedMorphology): void {
  if (rt.writer.scope === "none") return;
  if (rt.writer.scope === "word") {
    // The root spelling belongs to the attempt. Only the winner needs the full word.
    const { word, trace } = context;
    word.written = inStage(context, "spell", () => traceStage(trace, "spellAffixedWord", word, () =>
      writeChecked(rt.writer, { syllables: word.syllables, trace, rand: context.rand }).written));
    return;
  }
  const root = context.word.lexical?.root;
  if (!root) throw new Error("An affixed word's lexical form is built before its morphology is written");
  const morphology = writeMorphology(context, prepared, root);
  const { maxConsonantLetters: maxCons, policy } = rt.writtenFormConstraints;
  if (maxCons) {
    const activeParts = morphology.parts.filter((part) => part.text);
    const cleanParts = activeParts.map((part) => part.text);
    const hyphParts: string[] = [];
    for (let i = 0; i < cleanParts.length; i++) {
      hyphParts.push(cleanParts[i]);
      if (i < cleanParts.length - 1) hyphParts.push("");
    }
    if (policy !== "preserve-phones") repairConsonantLetters(cleanParts, hyphParts, maxCons);
    for (let i = 0; i < activeParts.length; i++) activeParts[i].text = cleanParts[i];
    context.word.written.clean = cleanParts.join("");
    context.word.written.hyphenated = hyphParts.join("");
  }
  const realization = context.trace?.morphologyTrace?.realization;
  if (realization) realization.emittedParts = morphology.parts.map((part) => ({ ...part }));
}

function finishWord(
  rt: GeneratorRuntime,
  { context, morphology }: SelectedAttempt,
  key: StreamKey,
  selection: SelectionTrace | undefined,
): Word {
  const traceCollector = context.trace;
  const morphApplied = !!morphology;
  if (morphology) {
    spellAffixes(rt, context, morphology);
    inStage(context, "render_pronunciation", () => realizeSurface(rt, context));
  }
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

/** The draws before any root is built: its length and the word's affixes. */
function planWord(
  rt: GeneratorRuntime,
  wordStreams: WordStreams,
  syllableCount: number,
  options: Pick<WordGenerationOptions, "morphology">,
) {
  const applyMorph = options.morphology ?? true;
  const morphConfig = applyMorph && rt.morphology?.enabled ? rt.morphology : undefined;
  const constraintsRand = wordStreams.word("set_constraints");
  const rootLengths = sampleRootLengths(
    rt.rootLengthPolicy,
    constraintsRand,
    syllableCount > 0 ? syllableCount : undefined,
  );
  const morphPlan = morphConfig
    ? planMorphology(morphConfig, wordStreams.word("plan_morphology"), rootLengths.syllables)
    : undefined;
  const affixPlan: NonBareMorphologyPlan | undefined = morphPlan && morphPlan.plan.template !== "bare" ? { ...morphPlan.plan } : undefined;
  if (affixPlan?.suffix && morphConfig && optionalSetting(morphConfig, "secondSuffixes")) {
    affixPlan.secondRoll = wordStreams.word("plan_second_suffix")();
  }
  return { rootLengths, morphPlan, affixPlan, constraintsRand };
}

/** Enough to find a root even if only one in a thousand works. */
const MAX_HARMONY_REDRAWS = 10_000;

/** A prefix can only stress itself, so a suffix that moves the stress is the one to name. */
function affixNames({ prefix, suffix }: NonNullable<UnrepairableStress["affixes"]>): string {
  const suffixMoves = suffix && (!["none", "secondary"].includes(suffix.stressEffect) || optionalSetting(suffix, "pullDistantStress"));
  return [!suffixMoves && prefix && `"${prefix.written}-"`, suffix && `"-${suffix.written}"`].filter(Boolean).join(" and ");
}

function generateOneWordFromKey(
  rt: GeneratorRuntime,
  key: StreamKey,
  syllableCount: number,
  options: Omit<WordGenerationOptions, "seed" | "rand">,
): Word {
  const enableTrace = options.trace ?? false;
  const wordStreams = createWordStreamsFromKey(key);
  const { rootLengths, morphPlan, affixPlan, constraintsRand } = planWord(rt, wordStreams, syllableCount, options);
  const { phonemes: targetPhonemeCountRoot, syllables: sampledSyllableCount } = rootLengths;
  const rootTargets: RootTargets = { ...rootLengths, edges: rt.rootEngine.sampleEdges(rootLengths, constraintsRand) };
  const rejectionTrace = enableTrace ? new RejectionTraceCollector(ROOT_ATTEMPT_CRITERIA) : undefined;

  const proposeExactly = (attempt: number, streams: AttemptStreams, targets: RootTargets) => {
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
      attemptIndex: attempt,
      targets,
      rand: BETWEEN_STAGES,
      streams,
      word: { syllables: [], pronunciation: "", written: { clean: "", hyphenated: "" } },
      syllableCount: sampledSyllableCount,
      currSyllableIndex: 0,
      rootRepetition: rt.rootRepetition,
      targetPhonemeCount: targetPhonemeCountRoot,
      addedConsonants: 0,
      trace: traceCollector,
    };
    runPipeline(rt, context, affixPlan, () => wordStreams.freshWord("engine_word"), targets);
    return {
      context,
      lengths: { syllables: context.word.syllables.length, phonemes: countPhonemes(context.word.syllables) },
    };
  };
  /** Harmony can rule out every root with the drawn edge lengths, so try the other lengths before giving up. */
  const propose = (attempt: number, stream = attempt, edges = rootTargets.edges) => {
    const tried = new Set<string>();
    for (let streams = wordStreams.attempt(stream); ; streams = wordStreams.freshAttempt(stream)) {
      try {
        return proposeExactly(attempt, streams, { ...rootTargets, edges });
      } catch (error) {
        if (!rt.vowelHarmony || !(error instanceof NoLegalRoot)) throw error;
        tried.add(JSON.stringify(edges));
        for (let draws = 0; tried.has(JSON.stringify(edges)); draws++) {
          if (draws === MAX_HARMONY_REDRAWS) throw error;
          edges = rt.rootEngine.sampleEdges(rootLengths, constraintsRand);
        }
      }
    }
  };
  const spell = (context: AttemptContext) => {
    let affixed: AffixedRoot | undefined;
    const stressable = new Set<number>();
    const attempt = context.attemptIndex;
    let harmonyRedraws = 0;
    // Try another root with the same affix plan only if replacing the vowel was impossible.
    while (affixPlan) {
      try {
        affixed = resolveAffixedRoot(rt, context, affixPlan);
        break;
      } catch (error) {
        if (!(error instanceof UnrepairableStress)) throw error;
        if (rt.vowelHarmony) {
          // Whether a root works depends on its vowel group and on which suffix form it takes, so draw a new one.
          if (harmonyRedraws === MAX_HARMONY_REDRAWS) {
            throw new Error(`None of ${MAX_HARMONY_REDRAWS + 1} roots had a legal vowel for the stress of ${affixNames(error.affixes ?? affixPlan)}.`);
          }
          harmonyRedraws++;
          const edges = rt.rootEngine.sampleEdges(rootLengths, constraintsRand);
          context = propose(attempt, attempt + harmonyRedraws * ROOT_ATTEMPT_CRITERIA.maxAttempts, edges).context;
          if (context.trace?.morphologyTrace) context.trace.morphologyTrace.harmonyRedraws = harmonyRedraws;
          continue;
        }
        if (error.rootIndex === undefined || stressable.has(error.rootIndex)) throw error;
        // Replay the same shape. Each replay constrains one more position, so at most one per root syllable.
        stressable.add(error.rootIndex);
        context = proposeExactly(attempt, wordStreams.freshAttempt(attempt), { ...rootTargets, stressable }).context;
        if (context.trace?.morphologyTrace) context.trace.morphologyTrace.stressRedraws = [...stressable];
      }
    }
    const spelled = spellAttempt(rt, context, affixed);
    const phonemes = countPhonemes(spelled.root) - context.addedConsonants;
    return {
      value: { context, spelled },
      score: scoreGenerationAttempt(phonemes, context.targetPhonemeCount),
      lengths: { syllables: spelled.root.length, phonemes, letters: context.word.written.clean.length },
    };
  };

  const selection = chooseRootAttempt(
    ROOT_ATTEMPT_CRITERIA,
    targetPhonemeCountRoot,
    attempt => propose(attempt),
    ({ context }) => spell(context),
    rejectionTrace,
  );
  const { context, spelled } = selection.selected.value;
  const evidence = rejectionTrace?.finish(selection);
  const original = finishWord(rt, selectAttempt(context, spelled), wordStreams.key, evidence);
  if (!selection.acceptedBy) return original;
  const opening = selectedOpening(rt, spelled, affixPlan);
  if (!opening) return original;

  const winner = selection.selectedAttempt;
  const alternate = proposeExactly(winner, wordStreams.freshAttempt(winner), context.targets).context;
  if (!tryOpening(alternate, rt.nucleusRepair, opening)) return original;
  const candidate = spell(alternate);
  const { lengths } = selection.selected;
  if (
    candidate.lengths.letters !== lengths.letters
    || candidate.lengths.phonemes !== lengths.phonemes
    || candidate.lengths.syllables !== lengths.syllables
  ) {
    return original;
  }

  const replay = candidate.value.spelled;
  const revised = finishWord(rt, selectAttempt(alternate, replay), wordStreams.key, evidence);
  return preservesOtherSoundsAndLetters(original, revised, spelled.baseSpelling, replay.baseSpelling, opening)
    ? revised
    : original;
}

function generateOneWord(rt: GeneratorRuntime, { rand, syllableCount, options }: ResolvedGenerationOptions): Word {
  return generateOneWordFromKey(rt, drawStreamKey(rand), syllableCount, options);
}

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
  const plans = [...engine.planShape(targets, context.streams("plan_shape"))];
  if (plans.length !== context.syllableCount) {
    throw new Error(`Top-down syllable plan mismatch: expected ${context.syllableCount}, got ${plans.length}`);
  }
  context.syllablePlans = plans;
  context.word.syllables = engine.buildRoot(plans, input);
  context.currSyllableIndex = context.word.syllables.length;
}

const MAX_BATCH_COUNT = 1_000_000;

function resolveForcedSyllableCount(options: WordGenerationOptions): number {
  const syllableCount = options.syllableCount;
  if (syllableCount === undefined || syllableCount === 0) return 0;
  if (!Number.isInteger(syllableCount) || syllableCount < 1 || syllableCount > MAX_FORCED_SYLLABLE_COUNT) {
    throw new RangeError(
      "options.syllableCount must be an integer from 1 to 7 (or 0/undefined for automatic sampling).",
    );
  }
  return syllableCount;
}

function resolveBatchCount(count: number): number {
  if (!Number.isInteger(count) || count < 0) throw new RangeError("count must be a non-negative integer.");
  if (count > MAX_BATCH_COUNT) throw new RangeError(`count must be less than or equal to ${MAX_BATCH_COUNT}.`);
  return count;
}

/** Generate words from tables that are already built. */
export function generatorFrom(rt: GeneratorRuntime): WordGenerator {
  return {
    generateWord: (options = {}) => generateOneWord(rt, resolveGenerationOptions(options)),
    generateWords: (count, options = {}) => {
      const total = resolveBatchCount(count);
      const resolved = resolveGenerationOptions(options);
      const results = new Array<Word>(total);
      for (let i = 0; i < total; i++) results[i] = generateOneWord(rt, resolved);
      return results;
    },
  };
}

export function createGenerator(config: LanguageConfig): WordGenerator {
  return generatorFrom(buildRuntime(config));
}

/**
 * Make the same draws as `generateWord`, but give up on each word as soon as it
 * cannot be one of `words`. Each call of the result makes one draw, and returns
 * the word if it is one of them. To narrow the search, create another with the same `rand`.
 */
export function createWordSearch(base: GeneratorRuntime, words: Iterable<string>, options: WordGenerationOptions = {}): () => string | undefined {
  const { rand, syllableCount } = resolveGenerationOptions(options);
  const wanted = new Set(words);
  const { allows, writer } = screenWords([...wanted], base.writer, base.morphology ?? { prefixes: [], suffixes: [] });
  const rt = { ...base, writer };
  return () => {
    const key = drawStreamKey(rand);
    const { morphPlan } = planWord(rt, createWordStreamsFromKey(key), syllableCount, options);
    if (!allows[morphPlan?.plan.template ?? "bare"]) return undefined;
    const { clean } = generateOneWordFromKey(rt, key, syllableCount, options).written;
    return wanted.has(clean) ? clean : undefined;
  };
}

export interface CompactWord {
  clean: string;
  hyphenated: string;
  pronunciation: string;
}

export type KeyedWordGenerationOptions = Omit<WordGenerationOptions, "seed" | "rand">;

function resolveKeyCount(keys: Uint32Array): number {
  if (keys.length % 2 !== 0) {
    throw new RangeError("keys length must be even (hi, lo pairs).");
  }
  return keys.length >>> 1;
}

export function drawBatchKeys(count: number, options: WordGenerationOptions = {}): Uint32Array {
  const total = resolveBatchCount(count);
  resolveForcedSyllableCount(options);
  const rand = resolveRng(options);
  const keys = new Uint32Array(total * 2);
  for (let i = 0; i < total; i++) {
    const key = drawStreamKey(rand);
    keys[i * 2] = key.hi;
    keys[i * 2 + 1] = key.lo;
  }
  return keys;
}

function mapWordsFromKeys<T>(
  rt: GeneratorRuntime,
  keys: Uint32Array,
  options: KeyedWordGenerationOptions,
  project: (word: Word) => T,
): T[] {
  const total = resolveKeyCount(keys);
  const syllableCount = resolveForcedSyllableCount(options);
  const results = new Array<T>(total);
  for (let i = 0; i < total; i++) {
    results[i] = project(generateOneWordFromKey(
      rt,
      { hi: keys[i * 2], lo: keys[i * 2 + 1] },
      syllableCount,
      options,
    ));
  }
  return results;
}

export function generateWordsFromKeys(
  rt: GeneratorRuntime,
  keys: Uint32Array,
  options: KeyedWordGenerationOptions = {},
): Word[] {
  return mapWordsFromKeys(rt, keys, options, (word) => word);
}

export function generateCompactWordsFromKeys(
  rt: GeneratorRuntime,
  keys: Uint32Array,
  options: KeyedWordGenerationOptions = {},
): CompactWord[] {
  return mapWordsFromKeys(rt, keys, options, (word) => ({
    clean: word.written.clean,
    hyphenated: word.written.hyphenated,
    pronunciation: word.pronunciation,
  }));
}

export function generateWordStringsFromKeys(
  rt: GeneratorRuntime,
  keys: Uint32Array,
  options: KeyedWordGenerationOptions = {},
): string[] {
  return mapWordsFromKeys(rt, keys, options, (word) => word.written.clean);
}
