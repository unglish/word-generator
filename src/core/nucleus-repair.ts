import type {
  OpenFinalNucleusReplacement,
  StressNucleusRules,
  SyllableStressLevel,
  UnstressedRootNuclei,
} from "../config/language.js";
import type { Phoneme, Syllable, WordGenerationContext } from "../types.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import { traceStage } from "./trace.js";
import {
  inventoryNucleusWeight,
  isNucleusWordPositionAllowed,
  nucleusWordEdges,
  nucleusWordPositionWeight,
} from "./nucleus-position.js";
import type { WordEdges } from "./nucleus-position.js";
import { excludedCodaAfterOnset, permitsRootNucleus } from "./rime-compatibility.js";
import type { RootRimePolicy } from "./rime-compatibility.js";
import type { MorphologyPlan } from "./morphology/plan.js";
import { fitsHarmony, harmonyGroup, WordHarmony, type VowelHarmony } from "./vowel-harmony.js";

export interface NucleusRepairPolicy {
  readonly phonemes: readonly Phoneme[];
  /** The root engine draws from inventory weights, including syllable-position exclusions. */
  readonly requireNucleusWeights?: boolean;
  readonly stress: { readonly nucleus: StressNucleusRules };
  readonly rimes: RootRimePolicy;
  /** A replacement stays in the root's vowel group. */
  readonly vowelHarmony?: VowelHarmony;
  /** Vowels that cannot end the base word. */
  readonly checkedVowels?: readonly string[];
  /** Rimes the engine can draw, by `rimeKey`. A repair picks from these when it can. */
  readonly attestedRimes?: ReadonlySet<string>;
}

/** Key for a whole rime: its vowel and every coda sound, in the fitted tables' form. */
export function rimeKey(vowel: string, coda: readonly Phoneme[]): string {
  return [vowel, ...coda.map(phoneme => phoneme.sound)].join(" ");
}

interface RootSpan {
  readonly syllables: readonly Syllable[];
  readonly start: number;
  /** The word's vowel group, once affixes are attached. */
  readonly harmony?: WordHarmony;
}

type RepairRule = "repairStressedNuclei" | "repairFinalStressedNuclei" | "repairNucleusWordPositions" | "repairNucleusRime";

/** No vowel can carry the affix's stress here. Another root might avoid it. */
export class UnrepairableStress extends Error {
  /** The suffix that moved the stress, or every affix if none did: a sound rule may be the cause. */
  affixes?: Pick<MorphologyPlan, "prefix" | "suffix">;
  /** `rootIndex` is undefined for a suffix, whose vowel depends on the root's vowel group. */
  constructor(readonly rootIndex?: number) {
    super(`No eligible stressed nucleus for ${rootIndex === undefined ? "a suffix" : `root syllable ${rootIndex}`} after affixation.`);
  }
}

function permitsWordPosition(phoneme: Phoneme, edges: WordEdges, policy: NucleusRepairPolicy): boolean {
  return isNucleusWordPositionAllowed(phoneme, edges)
    && !(edges.final && policy.checkedVowels?.includes(phoneme.sound));
}

function permitsRootPosition(
  policy: NucleusRepairPolicy, phoneme: Phoneme, edges: WordEdges, index: number, count: number,
): boolean {
  return permitsWordPosition(phoneme, edges, policy)
    && (!policy.requireNucleusWeights || inventoryNucleusWeight(phoneme, edges, index, count) > 0);
}

function positionWeight(phoneme: Phoneme, edges: WordEdges, initialSyllable: boolean, finalSyllable: boolean): number {
  const configured = nucleusWordPositionWeight(phoneme, edges);
  if (configured !== undefined) return configured;
  if ((initialSyllable && phoneme.startWord <= 0) || (finalSyllable && phoneme.endWord <= 0)) return 0;
  return (initialSyllable && phoneme.startWord) || (finalSyllable && phoneme.endWord) || phoneme.midWord || 1;
}

/** Keep the vowels whose rime with the retained coda is attested, or all of them if none is. */
function preferAttestedRimes(
  options: [Phoneme, number][],
  rootSyllable: Syllable | undefined,
  attested: ReadonlySet<string> | undefined,
): [Phoneme, number][] {
  if (!attested || rootSyllable?.nucleus.length !== 1) return options;
  const preferred = options.filter(([phoneme]) => attested.has(rimeKey(phoneme.sound, rootSyllable.coda)));
  return preferred.length ? preferred : options;
}

function replaceNucleus(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  root: RootSpan,
  syllableIndex: number,
  nucleusIndex: number,
  rule: RepairRule,
): void {
  const word = context.word.syllables;
  const syllable = word[syllableIndex];
  const rootIndex = syllableIndex - root.start;
  const rootSyllable = root.syllables[rootIndex];
  const followingOnset = nucleusIndex === (rootSyllable?.nucleus.length ?? 0) - 1
    ? root.syllables[rootIndex + 1]?.onset
    : undefined;
  const edges = nucleusWordEdges(syllable, syllableIndex, word.length, nucleusIndex);
  // A suffix can move stress and turn a root-final vowel into a word-medial one.
  // A replacement copied back into the root must be legal in both positions.
  const rootEdges = rootSyllable && policy.requireNucleusWeights
    ? nucleusWordEdges(rootSyllable, rootIndex, root.syllables.length, nucleusIndex)
    : undefined;
  const stressRepair = rule === "repairStressedNuclei" || rule === "repairFinalStressedNuclei";
  const stressBan = syllable.stress === "ˈ" ? policy.stress.nucleus.stressedNucleusBan : undefined;
  // A prefix keeps its own vowels, so it has no group.
  const harmony = syllableIndex < root.start ? undefined : root.harmony ?? new WordHarmony(policy.vowelHarmony, root.syllables);
  const legal: [Phoneme, number][] = [];
  let positivePairExclusions = 0;

  for (const phoneme of policy.phonemes) {
    if (stressBan?.includes(phoneme.sound) || !permitsWordPosition(phoneme, edges, policy)) continue;
    if (harmony && !harmony.fits(phoneme.sound)) continue;
    if (rootEdges && !permitsRootPosition(policy, phoneme, rootEdges, rootIndex, root.syllables.length)) continue;
    const weight = stressRepair
      ? phoneme.nucleus ?? 1
      : (phoneme.nucleus ?? 0) * positionWeight(phoneme, edges, syllableIndex === 0, syllableIndex === word.length - 1);
    if (!Number.isFinite(weight) || weight <= 0) continue;
    if (rootSyllable && !permitsRootNucleus(phoneme.sound, rootSyllable, followingOnset, policy.rimes)) {
      positivePairExclusions++;
      continue;
    }
    legal.push([phoneme, weight]);
  }
  const options = preferAttestedRimes(legal, rootSyllable, policy.attestedRimes);
  if (!options.length && policy.requireNucleusWeights && rule === "repairFinalStressedNuclei") {
    if (rootSyllable) throw new UnrepairableStress(rootIndex);
    if (harmony && policy.vowelHarmony) throw new UnrepairableStress();
  }
  const totalWeight = options.reduce((total, [, weight]) => total + weight, 0);
  if (!options.length || !Number.isFinite(totalWeight)) {
    const segment = stressRepair ? "stressed nucleus" : "nucleus";
    throw new Error(`No eligible ${segment} with finite positive weight for the realized lexical-root position and retained coda.`);
  }
  const original = syllable.nucleus[nucleusIndex];
  const replacement = getWeightedOption(options, context.rand);
  syllable.nucleus[nucleusIndex] = replacement;
  harmony?.settle([replacement.sound]);
  const detail = stressRepair
    ? `replaced banned stressed nucleus /${original.sound}/`
    : `base syllable ${syllableIndex}, nucleus ${nucleusIndex}; segment initial=${edges.initial}, final=${edges.final}`;
  context.trace?.recordRepair(rule, original.sound, replacement.sound, detail,
    rootSyllable ? {
      domain: "lexical-root", syllableIndex: rootIndex, nucleusIndex,
      coda: rootSyllable.coda.map(phoneme => phoneme.sound), edges,
      weighting: stressRepair ? "nucleus-only" : "nucleus-times-word-position",
      eligibleCandidateEntries: options.length, positivePairExclusions, totalWeight,
      ...(options.length < legal.length && { unattestedRimeExclusions: legal.length - options.length }),
    } : undefined);
}

export function repairStressedNuclei(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  retainedRoot?: RootSpan,
): void {
  const ban = policy.stress.nucleus.stressedNucleusBan;
  if (!ban?.length) return;
  const root = retainedRoot ?? { syllables: context.word.syllables, start: 0 };
  const rule = retainedRoot ? "repairFinalStressedNuclei" : "repairStressedNuclei";
  for (const [index, syllable] of context.word.syllables.entries()) {
    const nucleus = syllable.nucleus[0];
    if (syllable.stress === "ˈ" && nucleus && ban.includes(nucleus.sound)) {
      replaceNucleus(context, policy, root, index, 0, rule);
    }
  }
}

export function repairRootNuclei(context: WordGenerationContext, policy: NucleusRepairPolicy): void {
  const syllables = context.word.syllables;
  const root = { syllables, start: 0 };
  for (const [si, syllable] of syllables.entries()) {
    for (const [ni, nucleus] of syllable.nucleus.entries()) {
      const edges = nucleusWordEdges(syllable, si, syllables.length, ni);
      const followingOnset = ni === syllable.nucleus.length - 1 ? syllables[si + 1]?.onset : undefined;
      if (!permitsWordPosition(nucleus, edges, policy)) {
        replaceNucleus(context, policy, root, si, ni, "repairNucleusWordPositions");
      } else if (!permitsRootNucleus(nucleus.sound, syllable, followingOnset, policy.rimes)) {
        replaceNucleus(context, policy, root, si, ni, "repairNucleusRime");
      }
    }
  }
}

/** Shared legality check for a single-vowel replacement at a root edge. */
export function allowedRootVowel(
  policy: NucleusRepairPolicy,
  syllables: readonly Syllable[],
  index: number,
  sound: string,
): Phoneme | undefined {
  const syllable = syllables[index];
  const edges = nucleusWordEdges(syllable, index, syllables.length, 0);
  const target = policy.phonemes.find(phoneme =>
    phoneme.sound === sound && permitsRootPosition(policy, phoneme, edges, index, syllables.length),
  );
  return target && fitsHarmony(policy.vowelHarmony, harmonyGroup(policy.vowelHarmony, syllables), sound)
    && permitsRootNucleus(sound, syllable, syllables[index + 1]?.onset, policy.rimes)
    ? target : undefined;
}

function alternateUnstressedNucleus(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  index: number,
  alternations: UnstressedRootNuclei,
  suffix?: MorphologyPlan["suffix"],
): void {
  const syllables = context.word.syllables;
  const syllable = syllables[index];
  if (syllable.stress || syllable.nucleus.length !== 1) return;
  const codaInitial = syllable.coda[0]?.sound;
  if (codaInitial && alternations.preserveCodaInitials?.includes(codaInitial)) return;

  const rules = index === 0 ? alternations.initial : alternations.final;
  const source = syllable.nucleus[0].sound;
  const specific = index === 0 ? undefined : alternations.finalByCoda?.find(entry =>
    entry.source === source && entry.coda.length === syllable.coda.length
      && entry.coda.every((sound, i) => syllable.coda[i].sound === sound),
  );
  if (suffix && (!specific?.beforeNeutralSuffix || suffix.stressEffect !== "none")) return;
  const onsetTail = syllable.onset.at(-1);
  if (onsetTail && specific?.preserveAfter?.includes(onsetTail.sound)) return;
  const rule = specific ?? rules.find(alternation => alternation.source === source);
  if (!rule) return;

  const neighbor = syllables[index === 0 ? 1 : index - 1];
  // This calibration must not add a repeated nucleus to the lexical root.
  if (rule.target === neighbor.nucleus[0]?.sound) return;

  const target = allowedRootVowel(policy, syllables, index, rule.target);
  if (!target) return;
  if (context.rand() * 100 >= rule.probability) return;

  syllable.nucleus[0] = target;
  context.trace?.recordRepair("alternateUnstressedRootNucleus", source, target.sound, `root syllable ${index}`);
}

function stressLevel(syllable: Syllable): SyllableStressLevel {
  if (syllable.stress === "ˈ") return "primary";
  if (syllable.stress === "ˌ") return "secondary";
  return "unstressed";
}

function isStressBanned(sound: string, syllable: Syllable, stress: NucleusRepairPolicy["stress"]): boolean {
  if (syllable.stress === "ˈ") return stress.nucleus.stressedNucleusBan?.includes(sound) ?? false;
  if (syllable.stress === "ˌ") return stress.nucleus.secondaryStressBan?.includes(sound) ?? false;
  return false;
}

/**
 * Replace an incompatible open root-final vowel before an attaching suffix,
 * respecting root-edge legality, stress bans, and rime compatibility. Returns
 * how many consonants the new vowel brought.
 */
export function repairAffixBoundaryNucleus(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  codas: readonly Phoneme[],
  replacements: readonly OpenFinalNucleusReplacement[] | undefined,
  affixLabel: string,
  harmony = new WordHarmony(policy.vowelHarmony, context.word.syllables),
): number {
  if (!replacements?.length) return 0;
  const syllables = context.word.syllables;
  const index = syllables.length - 1;
  if (index < 0) return 0;
  const syllable = syllables[index];
  if (syllable.coda.length > 0 || syllable.nucleus.length !== 1) return 0;

  const original = syllable.nucleus[0];
  const level = stressLevel(syllable);
  const rule = replacements.find(
    (entry) =>
      entry.sources.includes(original.sound) &&
      (!entry.stress || entry.stress.includes(level)),
  );
  if (!rule) return 0;

  const excludedCoda = excludedCodaAfterOnset(syllable.onset, policy.rimes.onsetRime);
  const options: [{ vowel: Phoneme; coda: Phoneme[]; edges: WordEdges }, number][] = [];
  let positivePairExclusions = 0;
  let totalWeight = 0;
  for (const [listed, weight, codaSounds = []] of rule.replacements) {
    const sound = harmony.match(listed);
    if (!Number.isFinite(weight) || weight <= 0 || (sound === original.sound && !codaSounds.length)) continue;
    if (isStressBanned(sound, syllable, policy.stress)) continue;
    const coda = codaSounds.map((consonant) => codas.find((phoneme) => phoneme.sound === consonant)!);
    const replaced = { ...syllable, coda };
    const edges = nucleusWordEdges(replaced, index, syllables.length, 0);
    const vowel = policy.phonemes.find(
      (phoneme) => phoneme.sound === sound && permitsRootPosition(policy, phoneme, edges, index, syllables.length),
    );
    if (!vowel) continue;
    if (!permitsRootNucleus(sound, replaced, undefined, policy.rimes)
      || codaSounds.some((consonant) => excludedCoda?.has(consonant))) {
      positivePairExclusions++;
      continue;
    }
    options.push([{ vowel, coda, edges }, weight]);
    totalWeight += weight;
  }
  if (!options.length || !Number.isFinite(totalWeight) || totalWeight <= 0) return 0;

  const probability = rule.probability ?? 100;
  if (probability <= 0) return 0;
  if (probability < 100 && context.rand() * 100 >= probability) return 0;

  const { vowel, coda, edges } = options.length === 1 ? options[0][0] : getWeightedOption(options, context.rand);
  traceStage(context.trace, "repairAffixBoundaryNucleus", context.word, () => {
    syllable.nucleus[0] = vowel;
    syllable.coda = coda;
    context.trace?.recordRepair(
      "repairAffixBoundaryNucleus",
      original.sound,
      rimeKey(vowel.sound, coda),
      `replaced open final /${original.sound}/ before -${affixLabel}`,
      {
        domain: "lexical-root",
        syllableIndex: index,
        nucleusIndex: 0,
        coda: coda.map(({ sound }) => sound),
        edges,
        weighting: "configured-boundary",
        eligibleCandidateEntries: options.length,
        positivePairExclusions,
        totalWeight,
      },
    );
  });
  return coda.length;
}

export function alternateUnstressedRootNuclei(
  context: WordGenerationContext,
  policy: NucleusRepairPolicy,
  alternations: UnstressedRootNuclei,
  affixes?: Pick<MorphologyPlan, "prefix" | "suffix">,
): void {
  const length = context.word.syllables.length;
  if (length < 2) return;
  // An attaching affix can retain or resound the stem vowel at its own edge.
  if (!affixes?.prefix) alternateUnstressedNucleus(context, policy, 0, alternations);
  alternateUnstressedNucleus(context, policy, length - 1, alternations, affixes?.suffix);
}
