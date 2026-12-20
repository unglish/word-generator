import type { ClusterContext, Phoneme, Syllable } from "../../types.js";
import { computeSonorityLevels, expandClusterConstraintBans, type LanguageConfig } from "../../config/language.js";
import { clusterCandidateRejection, type ClusterLegalityRuntime } from "./cluster-legality.js";
import { codaShapeRejection } from "../coda-shape.js";
import { buildBannedWordFinalCodas, buildClusterHardBans, buildPrefixSet } from "../phonotactic-tables.js";
import {
  projectMorphologyReplacement,
  type MorphologyPhonePosition,
  type MorphologyPhoneSource,
  type MorphophonemicTarget,
  type ProposedMorphologyPhone,
} from "./morphology-projection.js";
import type { AffixForm } from "./realization.js";
import { noDraws } from "../stage-streams.js";
import type { CodaExtensionRejectionReason } from "../trace.js";

export interface MorphophonemicGuardRuntime extends ClusterLegalityRuntime {
  config: Pick<LanguageConfig, "codaConstraints" | "syllableStructure">;
  positionPhonemes: Record<MorphologyPhonePosition, Phoneme[]>;
  phonemeBySound: Map<string, Phoneme>;
  allowedFinalSet?: Set<string>;
  bannedSet?: Set<string>;
}

export interface MorphophonemicRejection {
  reason: CodaExtensionRejectionReason | "inventory" | "boundary";
  syllableIndex: number;
  segment: MorphologyPhonePosition;
  index: number;
  sounds: string[];
  parts: Array<"root" | "prefix" | "suffix">;
}

export interface MorphophonemicBoundaryRepetitionLicense {
  syllableIndex: number;
  segment: MorphologyPhonePosition;
  sound: string;
  members: Array<{ index: number; source: MorphologyPhoneSource }>;
}

export interface MorphophonemicGuardResult {
  accepted: boolean;
  rootTarget: MorphophonemicTarget;
  assembledTarget: MorphophonemicTarget;
  soundBefore: string;
  soundProposed: string;
  syllableBefore: Record<MorphologyPhonePosition, string[]>;
  syllableProposed: Record<MorphologyPhonePosition, string[]>;
  rejections: MorphophonemicRejection[];
  boundaryRepetitionLicenses: MorphophonemicBoundaryRepetitionLicense[];
}

const NO_IGNORES: ReadonlySet<string> = new Set();
const NO_RNG = noDraws("Morphophonemic eligibility must not consume RNG.");

const evidence = (
  reason: MorphophonemicRejection["reason"],
  syllableIndex: number,
  segment: MorphologyPhonePosition,
  index: number,
  phones: readonly ProposedMorphologyPhone[],
): MorphophonemicRejection => ({
  reason, syllableIndex, segment, index,
  sounds: phones.map((p) => p.phoneme.sound),
  parts: phones.map((p) => p.source.part),
});

interface ClusterLicenseGroup {
  phoneme: Phoneme;
  members: Array<{ index: number; phone: ProposedMorphologyPhone }>;
}

function clusterLicenseGroups(phones: readonly ProposedMorphologyPhone[]): ClusterLicenseGroup[] {
  const groups: ClusterLicenseGroup[] = [];
  for (const [index, phone] of phones.entries()) {
    const prev = groups.at(-1);
    if (prev?.phoneme.sound === phone.phoneme.sound && prev.members.every((m) => m.phone.source.part !== phone.source.part)) {
      prev.members.push({ index, phone });
    } else {
      groups.push({ phoneme: phone.phoneme, members: [{ index, phone }] });
    }
  }
  return groups;
}

function maximumSegmentLength(rt: MorphophonemicGuardRuntime, segment: MorphologyPhonePosition): number {
  if (segment === "onset") return rt.clusterLimits?.maxOnset ?? rt.config.syllableStructure.maxOnsetLength;
  if (segment === "coda") return rt.clusterLimits?.maxCoda ?? rt.config.syllableStructure.maxCodaLength;
  return rt.config.syllableStructure.maxNucleusLength;
}

export function evaluateMorphophonemicReplacement(
  rt: MorphophonemicGuardRuntime,
  root: readonly Syllable[],
  target: MorphophonemicTarget,
  replacement: Phoneme,
  prefix: AffixForm | undefined,
  suffix: AffixForm | undefined,
  resolve: (sound: string) => Phoneme,
): MorphophonemicGuardResult {
  const before = root[target.syllableIndex]?.[target.segment]?.[target.index];
  if (!before) throw new Error("Morphophonemic target is outside the lexical root.");
  const proposal = projectMorphologyReplacement(root, target, replacement, prefix, suffix, resolve);
  const coord = proposal.target;
  const syllable = proposal.syllables[coord.syllableIndex];
  const syllableProposed = {
    onset: syllable.onset.map((p) => p.phoneme.sound),
    nucleus: syllable.nucleus.map((p) => p.phoneme.sound),
    coda: syllable.coda.map((p) => p.phoneme.sound),
  };
  const syllableBefore = { onset: [...syllableProposed.onset], nucleus: [...syllableProposed.nucleus], coda: [...syllableProposed.coda] };
  syllableBefore[coord.segment][coord.index] = before.sound;
  const rejections: MorphophonemicRejection[] = [];
  const boundaryRepetitionLicenses: MorphophonemicBoundaryRepetitionLicense[] = [];
  const assembledPhones = [...syllable.onset, ...syllable.nucleus, ...syllable.coda];
  if (rt.phonemeBySound.get(replacement.sound) !== replacement
    || !rt.positionPhonemes[target.segment].some((p) => p.sound === replacement.sound)) {
    rejections.push(evidence("inventory", coord.syllableIndex, coord.segment, coord.index, [proposal.selected]));
  }
  const affected = new Set<MorphologyPhonePosition>([target.segment]);
  if (target.segment === "nucleus") affected.add("coda");
  for (const segment of affected) {
    const whole = syllable[segment];
    const lexical = whole.filter((p) => p.source.part === "root");
    const maxLength = maximumSegmentLength(rt, segment);
    const contextFor = (cluster: Phoneme[], first: ProposedMorphologyPhone, last = first): ClusterContext => ({
      rand: NO_RNG,
      position: segment,
      cluster,
      clusterSounds: cluster.map((p) => p.sound),
      ignoreSet: NO_IGNORES,
      isStartOfWord: coord.syllableIndex === 0 && assembledPhones[0] === first,
      isEndOfWord: coord.syllableIndex === proposal.syllables.length - 1 && assembledPhones.at(-1) === last,
      maxLength,
      syllableCount: proposal.syllables.length,
      ...(segment === "coda" ? { nucleus: syllable.nucleus.map((p) => p.phoneme) } : {}),
    });
    if ((segment === "onset" || segment === "nucleus") && whole.length > maxLength) {
      rejections.push(evidence("length", coord.syllableIndex, segment, whole.length - 1, whole));
    }
    const cluster: Phoneme[] = [];
    for (const phone of lexical) {
      const reason = clusterCandidateRejection(phone.phoneme, rt, contextFor(cluster, phone));
      if (reason) rejections.push(evidence(reason, coord.syllableIndex, segment, whole.indexOf(phone), lexical));
      cluster.push(phone.phoneme);
    }
    if (whole.some((p) => p.source.part !== "root")) {
      const licensed: Phoneme[] = [];
      for (const group of clusterLicenseGroups(whole)) {
        if (group.members.length > 1) {
          boundaryRepetitionLicenses.push({
            syllableIndex: coord.syllableIndex, segment, sound: group.phoneme.sound,
            members: group.members.map(({ index, phone }) => ({ index, source: { ...phone.source } })),
          });
        }
        const first = whole[group.members[0].index];
        const last = whole[group.members.at(-1)!.index];
        const reason = clusterCandidateRejection(group.phoneme, rt, contextFor(licensed, first, last));
        if (reason) rejections.push(evidence(reason, coord.syllableIndex, segment, group.members.at(-1)!.index, whole));
        licensed.push(group.phoneme);
      }
    }
    if (segment === "coda") {
      const accumulated: Phoneme[] = [];
      for (const [index, phone] of whole.entries()) {
        const shapeReason = codaShapeRejection(accumulated, phone.phoneme, rt.clusterLimits, rt.codaAppendantSet, rt.config.codaConstraints);
        if (shapeReason) rejections.push(evidence(shapeReason, coord.syllableIndex, segment, index, whole));
        if (rt.bannedCodaSet?.has(phone.phoneme.sound)) rejections.push(evidence("banned-coda", coord.syllableIndex, segment, index, whole));
        if (syllable.nucleus.some((n) => rt.bannedNucleusCodaMap?.get(n.phoneme.sound)?.has(phone.phoneme.sound))) {
          rejections.push(evidence("nucleus-coda", coord.syllableIndex, segment, index, whole));
        }
        accumulated.push(phone.phoneme);
      }
      if (!rt.clusterLimits && whole.length > maxLength) {
        rejections.push(evidence("length", coord.syllableIndex, segment, whole.length - 1, whole));
      }
      if (coord.syllableIndex === proposal.syllables.length - 1 && whole.length && rt.allowedFinalSet
        && !rt.allowedFinalSet.has(whole.at(-1)!.phoneme.sound)) {
        rejections.push(evidence("word-final", coord.syllableIndex, segment, whole.length - 1, whole));
      }
    }
  }
  for (const leftIndex of [coord.syllableIndex - 1, coord.syllableIndex]) {
    const left = proposal.syllables[leftIndex];
    const right = proposal.syllables[leftIndex + 1];
    const coda = left?.coda.at(-1);
    const onset = right?.onset[0];
    if (coda && onset && rt.bannedSet?.has(`${coda.phoneme.sound}|${onset.phoneme.sound}`)) {
      rejections.push(evidence("boundary", leftIndex, "coda", left.coda.length - 1, [coda, onset]));
    }
  }
  const uniqueRejections = [...new Map(rejections.map((r) => [JSON.stringify(r), r])).values()];
  return {
    accepted: uniqueRejections.length === 0,
    rootTarget: { ...target },
    assembledTarget: { ...coord },
    soundBefore: before.sound,
    soundProposed: replacement.sound,
    syllableBefore,
    syllableProposed,
    rejections: uniqueRejections,
    boundaryRepetitionLicenses,
  };
}

export type MorphophonemicGuard = (
  root: readonly Syllable[],
  target: MorphophonemicTarget,
  replacement: Phoneme,
  prefix: AffixForm | undefined,
  suffix: AffixForm | undefined,
  resolve: (sound: string) => Phoneme,
) => MorphophonemicGuardResult;

export type MorphophonemicEvaluationOutcome =
  | "accepted" | "rejected" | "condition-not-matched" | "identity" | "written-only" | "target-unavailable";

export interface MorphophonemicEvaluation {
  ruleIndex: number;
  affixIndex: number;
  boundary: "prefix-root" | "root-suffix";
  rule: string;
  outcome: MorphophonemicEvaluationOutcome;
  target?: MorphophonemicTarget;
  soundBefore?: string;
  soundProposed?: string;
  guard?: MorphophonemicGuardResult;
}

export function bindMorphophonemicGuard(rt: MorphophonemicGuardRuntime): MorphophonemicGuard {
  return (root, target, replacement, prefix, suffix, resolve) =>
    evaluateMorphophonemicReplacement(rt, root, target, replacement, prefix, suffix, resolve);
}

export function isMorphophonemicGuardRuntime(rt: unknown): rt is MorphophonemicGuardRuntime {
  if (!rt || typeof rt !== "object") return false;
  const candidate = rt as Partial<MorphophonemicGuardRuntime>;
  return candidate.sonorityLevels instanceof Map && candidate.phonemeBySound instanceof Map
    && !!candidate.positionPhonemes && !!candidate.invalidClusterRegexes && !!candidate.config?.syllableStructure;
}

export function buildMorphophonemicGuardRuntime(config: LanguageConfig): MorphophonemicGuardRuntime {
  const sonorityLevels = computeSonorityLevels(config);
  const phonemeBySound = new Map<string, Phoneme>();
  for (const [phoneme] of sonorityLevels) phonemeBySound.set(phoneme.sound, phoneme);
  const makeRegex = (patterns: string[]) => (patterns.length > 0 ? new RegExp(patterns.join("|"), "i") : null);
  const cl = config.clusterLimits;
  const bannedPairs = expandClusterConstraintBans(config);
  let bannedNucleusCodaMap: Map<string, Set<string>> | undefined;
  if (config.codaConstraints?.bannedNucleusCodaCombinations) {
    bannedNucleusCodaMap = new Map();
    for (const { nucleus, coda } of config.codaConstraints.bannedNucleusCodaCombinations) {
      for (const n of nucleus) {
        const set = bannedNucleusCodaMap.get(n) ?? new Set<string>();
        for (const c of coda) set.add(c);
        bannedNucleusCodaMap.set(n, set);
      }
    }
  }
  return {
    config,
    sonorityLevels,
    phonemeBySound,
    positionPhonemes: {
      onset: Array.from(config.phonemeMaps.onset.values()).flat(),
      coda: Array.from(config.phonemeMaps.coda.values()).flat(),
      nucleus: Array.from(config.phonemeMaps.nucleus.values()).flat(),
    },
    invalidClusterRegexes: {
      onset: makeRegex(config.invalidClusters.onset),
      coda: makeRegex(config.invalidClusters.coda),
      nucleus: makeRegex(config.invalidClusters.boundary),
    },
    clusterLimits: cl,
    codaAppendantSet: cl?.codaAppendants ? new Set(cl.codaAppendants) : undefined,
    bannedCodaSet: config.codaConstraints?.bannedCodas ? new Set(config.codaConstraints.bannedCodas) : undefined,
    bannedNucleusCodaMap,
    attestedOnsetSet: cl?.attestedOnsets ? new Set(cl.attestedOnsets.map((a) => a.join("|"))) : undefined,
    attestedCodaSet: cl?.attestedCodas ? new Set(cl.attestedCodas.map((a) => a.join("|"))) : undefined,
    attestedOnsetPrefixSet: cl?.attestedOnsets ? buildPrefixSet(cl.attestedOnsets) : undefined,
    attestedCodaPrefixSet: cl?.attestedCodas ? buildPrefixSet(cl.attestedCodas) : undefined,
    bannedWordFinalCodas: buildBannedWordFinalCodas(config),
    hardBannedClusters: buildClusterHardBans(config),
    allowedFinalSet: config.codaConstraints?.allowedFinal ? new Set(config.codaConstraints.allowedFinal) : undefined,
    bannedSet: bannedPairs.length > 0 ? new Set(bannedPairs.map(([a, b]) => `${a}|${b}`)) : undefined,
  };
}
