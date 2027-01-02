/** A language's sounds and rules, indexed once for the root engine, the repairs and the affixes. */
import type {
  BoundaryRule, ClusterLimits, CodaConstraints, LanguageConfig, MedialOnsetAlternation, PhonologyConfig, SonorityRules, VowelHarmonyRules,
} from "../config/language.js";
import { SEGMENTS, type Phoneme, type Segment, type Syllable } from "../types.js";
import { hasSounds, isObstruent, matchesPhoneme, soundsOf } from "../utils/phonemes.js";
import { createRimeRules, type RimeRules } from "./rime-rules.js";
import { attestedRimes } from "./engines/fitted-data.js";

interface AttestedClusters {
  readonly whole: ReadonlySet<string>;
  readonly starts: ReadonlySet<string>;
}

export interface Phonology {
  readonly config: PhonologyConfig;
  readonly limits: ClusterLimits;
  readonly codaConstraints: CodaConstraints;
  /** The sounds each part of a syllable can have. */
  readonly inventory: Readonly<Record<Segment, readonly Phoneme[]>>;
  readonly phonemeBySound: ReadonlyMap<string, Phoneme>;
  readonly attested: { readonly onset?: AttestedClusters; readonly coda?: AttestedClusters };
  /** Coda and onset sounds that may not meet, as `k|g`. */
  readonly bannedJoins: ReadonlySet<string>;
  readonly rimes: RimeRules;
  readonly vowelHarmony?: VowelHarmonyRules;
  /** Whether the language has no stress, so that its affixes have none either. */
  readonly stressless: boolean;
  /** The rimes that dictionary roots have, for a root engine that draws from one. */
  readonly attestedRimes?: ReadonlySet<string>;
}

const attestedClusters = (clusters: readonly (readonly string[])[] | undefined): AttestedClusters | undefined => clusters && {
  whole: new Set(clusters.map((sounds) => sounds.join(" "))),
  starts: new Set(clusters.flatMap((sounds) => sounds.slice(1).map((_, i) => sounds.slice(0, i + 1).join(" ")))),
};

const agrees = (relation: "same" | "different" | undefined, same: boolean) => relation === undefined || (relation === "same") === same;

function bannedJoins(rules: readonly BoundaryRule[], { coda: codas, onset: onsets }: Phonology["inventory"]): Set<string> {
  const banned = new Set<string>();
  for (const { mode, coda: left, onset: right, relation = {}, except = [] } of rules) {
    const licensed = new Set(except.map((pair) => pair.join("|")));
    for (const coda of codas.filter((phoneme) => matchesPhoneme(phoneme, left))) {
      for (const onset of onsets) {
        const matches = matchesPhoneme(onset, right)
          && agrees(relation.place, coda.placeOfArticulation === onset.placeOfArticulation)
          && agrees(relation.voiced, coda.voiced === onset.voiced);
        const join = `${coda.sound}|${onset.sound}`;
        if (matches === (mode === "ban") && !licensed.has(join)) banned.add(join);
      }
    }
  }
  return banned;
}

export function buildPhonology({ phonology: config, root }: Pick<LanguageConfig, "phonology" | "root">): Phonology {
  const { phonemes, clusterLimits, codaConstraints = {} } = config;
  const inventory = Object.fromEntries(SEGMENTS.map((segment) =>
    [segment, phonemes.filter((phoneme) => (phoneme[segment] ?? 0) > 0)])) as Record<Segment, Phoneme[]>;
  return {
    config,
    limits: clusterLimits,
    codaConstraints,
    inventory,
    phonemeBySound: new Map(phonemes.map((phoneme) => [phoneme.sound, phoneme])),
    attested: { onset: attestedClusters(clusterLimits.attestedOnsets), coda: attestedClusters(clusterLimits.attestedCodas) },
    bannedJoins: bannedJoins(config.boundaryRules ?? [], inventory),
    rimes: createRimeRules(codaConstraints),
    stressless: root.engine === "phonotactics" && root.stress === "none",
    ...(root.engine === "phonotactics" ? { vowelHarmony: root.vowelHarmony } : { attestedRimes: attestedRimes(root.fittedRoots) }),
  };
}

// ---------------------------------------------------------------------------
// Clusters
// ---------------------------------------------------------------------------

const isStop = ({ mannerOfArticulation }: Phoneme) => mannerOfArticulation === "stop";

export const isHeterorganicNasalStop = (left: Phoneme, right: Phoneme): boolean =>
  left.mannerOfArticulation === "nasal" && isStop(right) && left.placeOfArticulation !== right.placeOfArticulation;

export const voicingClashes = (left: Phoneme, right: Phoneme): boolean =>
  isObstruent(left) && isObstruent(right) && left.voiced !== right.voiced;

export const maxCodaLength = ({ maxCoda, codaAppendants }: ClusterLimits, last: Phoneme): number =>
  maxCoda + (codaAppendants?.includes(last.sound) ? 1 : 0);

function sonority(rules: SonorityRules, phoneme: Phoneme): number {
  return (rules.mannerOfArticulation[phoneme.mannerOfArticulation] ?? 0)
    + (rules.placeOfArticulation[phoneme.placeOfArticulation] ?? 0)
    + (phoneme.voiced ? rules.voicedBonus : 0) + (phoneme.tense ? rules.tenseBonus : 0);
}

function risesInOnset(rules: SonorityRules, cluster: readonly Phoneme[], next: Phoneme): boolean {
  const last = cluster[cluster.length - 1];
  if (cluster.length === 1 && rules.exempt.includes(last.sound) && isStop(next) && !next.voiced) return true;
  if (next.placeOfArticulation === last.placeOfArticulation) return false;
  if (isStop(last)) return next.mannerOfArticulation === "glide" || next.mannerOfArticulation === "liquid";
  return sonority(rules, next) > sonority(rules, last);
}

const LEVEL_OR_RISING_CODAS = ["fricative fricative", "stop stop", "stop fricative", "stop sibilant", "nasal sibilant"];

const fallsInCoda = (rules: SonorityRules, last: Phoneme, next: Phoneme): boolean =>
  LEVEL_OR_RISING_CODAS.includes(`${last.mannerOfArticulation} ${next.mannerOfArticulation}`)
  || sonority(rules, next) < sonority(rules, last);

function fitsCodaShape({ limits, codaConstraints }: Phonology, coda: readonly Phoneme[], next: Phoneme): boolean {
  if (coda.length + 1 > maxCodaLength(limits, next)) return false;
  if (codaConstraints.voicingAgreement && coda.some((phoneme) => voicingClashes(phoneme, next))) return false;
  const last = coda.at(-1);
  return !(codaConstraints.homorganicNasalStop && last && isHeterorganicNasalStop(last, next));
}

/** Whether `next` can follow the sounds already in an onset or coda. An edge is the start of the word for an onset, the end for a coda. */
export function canExtend(
  phonology: Phonology, segment: "onset" | "coda", cluster: readonly Phoneme[], next: Phoneme, atEdge: boolean,
): boolean {
  if (!next[segment] || (atEdge && !(segment === "onset" ? next.startWord : next.endWord))) return false;
  if (segment === "coda" && !fitsCodaShape(phonology, cluster, next)) return false;
  const key = soundsOf([...cluster, next]);
  if (segment === "coda" && atEdge && phonology.config.bannedWordFinalCodas?.some((ban) => ` ${key}`.endsWith(` ${ban.join(" ")}`))) return false;
  const last = cluster.at(-1);
  if (!last) return true;
  const attested = phonology.attested[segment];
  const repeats = segment === "coda" && attested ? last.sound === next.sound : cluster.some(({ sound }) => sound === next.sound);
  if (repeats) return false;
  if (attested) return attested.whole.has(key) || attested.starts.has(key);
  const rules = phonology.config.sonority;
  if (!rules) return true;
  return segment === "onset" ? risesInOnset(rules, cluster, next) : fallsInCoda(rules, last, next);
}

/** Whether a whole onset or coda is legal, and not just the start of a longer one. */
export function isLegalCluster(phonology: Phonology, segment: "onset" | "coda", cluster: readonly Phoneme[], atEdge: boolean): boolean {
  if (!cluster.length) return true;
  const { allowedFinal } = phonology.codaConstraints;
  const attested = phonology.attested[segment];
  if (segment === "onset" && cluster.length > phonology.limits.maxOnset) return false;
  if (segment === "coda" && atEdge && allowedFinal && !allowedFinal.includes(cluster[cluster.length - 1].sound)) return false;
  if (cluster.length > 1 && attested && !attested.whole.has(soundsOf(cluster))) return false;
  return cluster.every((phoneme, i) => canExtend(phonology, segment, cluster.slice(0, i), phoneme, atEdge));
}

// ---------------------------------------------------------------------------
// Joins between two syllables
// ---------------------------------------------------------------------------

const MANNER_GROUPS: Partial<Record<Phoneme["mannerOfArticulation"], string>> = { sibilant: "fricative", lateralApproximant: "liquid" };
const mannerGroup = ({ mannerOfArticulation }: Phoneme) => MANNER_GROUPS[mannerOfArticulation] ?? mannerOfArticulation;
const isCoronal = ({ placeOfArticulation }: Phoneme) => ["dental", "alveolar", "postalveolar"].includes(placeOfArticulation);
const placeGroup = (phoneme: Phoneme) => {
  const place = phoneme.placeOfArticulation;
  if (isCoronal(phoneme)) return "coronal";
  if (["bilabial", "labiodental", "labial-velar"].includes(place)) return "labial";
  return place === "palatal" || place === "velar" ? "dorsal" : place;
};

/** Whether the mouth moves enough between two consonants that meet. */
function articulates(left: Phoneme, right: Phoneme): boolean {
  if (left.sound === right.sound) return false;
  const sameManner = mannerGroup(left) === mannerGroup(right);
  if (sameManner && left.placeOfArticulation === right.placeOfArticulation) return false;
  if (isStop(left) && isStop(right) && (left.voiced !== right.voiced || (!isCoronal(left) && !isCoronal(right)))) return false;
  return isCoronal(right) || !sameManner || placeGroup(left) !== placeGroup(right);
}

/** The level of a sound's manner alone, which joins compare. */
const openness = (rules: SonorityRules, { mannerOfArticulation }: Phoneme) => rules.mannerOfArticulation[mannerOfArticulation] ?? 0;

export const risesTowardEnd = (rules: SonorityRules, coda: readonly Phoneme[]): boolean =>
  coda.some((phoneme, i) => i > 0 && openness(rules, coda[i - 1]) < openness(rules, phoneme));

/** Whether a coda and the next onset can meet. `alternations` license the joins they make. */
export function isLegalJoin(
  { config: { sonority: rules } }: Phonology, coda: readonly Phoneme[], onset: readonly Phoneme[],
  alternations: readonly MedialOnsetAlternation[] = [],
): boolean {
  if (!rules || !coda.length || !onset.length) return true;
  const last = coda[coda.length - 1];
  const [first] = onset;
  if (!articulates(last, first)) return false;
  if (coda.length + onset.length === 2) return true;
  const exempt = ({ sound }: Phoneme) => rules.exempt.includes(sound);
  const falls = onset.some((phoneme, i) => i > 0 && openness(rules, onset[i - 1]) > openness(rules, phoneme)
    && !exempt(onset[i - 1]) && !exempt(phoneme));
  if (falls || risesTowardEnd(rules, coda)) return false;
  if (onset.length === 1 && alternations.some((rule) => rule.target === first.sound && hasSounds(coda, rule.coda))) return true;
  const step = openness(rules, first) - openness(rules, last);
  return step < 0 || exempt(first) || (step === 0 && exempt(last));
}

export const isBannedJoin = ({ bannedJoins: bans }: Phonology, coda: readonly Phoneme[], onset: readonly Phoneme[]): boolean =>
  coda.length > 0 && onset.length > 0 && bans.has(`${coda[coda.length - 1].sound}|${onset[0].sound}`);

export const sameSonority = (rules: SonorityRules, left: Phoneme, right: Phoneme): boolean =>
  sonority(rules, left) === sonority(rules, right);

/** Whether a root loses this onset after the syllable before it. */
export function dropsOnset({ config: { medialOnsetDrops = [] } }: Phonology, previous: Syllable, onset: readonly Phoneme[]): boolean {
  if (previous.coda.length > 0 || onset.length !== 1) return false;
  return medialOnsetDrops.some((drop) => drop.onset === onset[0].sound && drop.afterOpen.includes(previous.nucleus[0].sound));
}
