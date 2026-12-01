import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { phonemes } from "../../src/elements/phonemes.js";
import { addCount, histogram, type Histogram } from "./joint.js";
import { jsonDigest } from "./identity.js";
import { E2_FITTING_ASSUMPTION } from "./fit-assumption.js";
import {
  CMU_ROOT_SYLLABIFICATION_V1,
  inferSyllables,
  type OnsetInventories,
  type Syllabification,
} from "./syllabified-reference.js";
import { countRetainedRootPairs } from "./uci-root-counts.js";
import type { MappedPhone } from "./variety-adapter.js";
import { parseCmuPhone } from "./cmu.js";

export const FIT_TABLES_VERSION = "e2-vowel-neighbor-tables-v1";

export interface MappedRootRow {
  source: { line: number; label: string; spelling: string };
  surfaces: readonly { line: number; spelling: string; stem: string }[];
  phones: readonly MappedPhone[];
  /** Optional precomputed splits from the X5 mapped-roots artifact. */
  splits?: Readonly<Record<string, Syllabification>>;
}

export interface NeighborTables {
  /** Vowel → following sound (or `#` at the edge). */
  vowelNext: Histogram;
  /** Preceding sound (or `#`) → vowel. */
  previousVowel: Histogram;
  /** Consonant run between consecutive vowels, including empty. */
  interlude: Histogram;
  /** Whole-root phoneme identity counts under the E2 mapping. */
  phonemes: Histogram;
}

export interface FitRawCounts {
  version: typeof FIT_TABLES_VERSION;
  assumption: typeof E2_FITTING_ASSUMPTION.version;
  weighting: "surface" | "distinct";
  roots: number;
  observations: number;
  neighbor: NeighborTables;
  /** audited-min3 onset/rime permitted+withheld totals for syllable reconciliation. */
  syllables: {
    policy: typeof CMU_ROOT_SYLLABIFICATION_V1.policy;
    onset: Histogram;
    rime: Histogram;
    withheldOnset: Histogram;
    withheldRime: Histogram;
  };
  /** Native (pre-ER-mapping) adjacent pairs for E1a census reconciliation. */
  nativePairs: {
    retained: { distinctStems: number; surfaceObservations: number };
    pairTotals: { stemWeightedOccurrences: number; surfaceWeightedOccurrences: number };
  };
}

const bySound = new Map(phonemes.map(phone => [phone.sound, phone]));

/** Natural class used for backoff; vowels and consonants share the same label space. */
export function naturalClass(sound: string): string {
  if (sound === "#") return "edge";
  const phone = bySound.get(sound);
  if (!phone) return `unknown:${sound}`;
  if (phone.mannerOfArticulation === "highVowel" || phone.mannerOfArticulation === "midVowel" ||
    phone.mannerOfArticulation === "lowVowel") {
    if (sound === "ɚ") return "vowel:rhotic";
    if (sound === "ə") return "vowel:schwa";
    if (phone.tense === false && ["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɜ"].includes(sound)) return "vowel:checked";
    return "vowel:free";
  }
  return `consonant:${phone.mannerOfArticulation}`;
}

/**
 * E2 fitting identity: X5 permitted sounds, plus the experimental ER→ɚ map.
 * Ambiguous non-ER phones and unavailable phones stay withheld.
 */
export function fitIdentity(phone: MappedPhone): string | null {
  const { fit } = phone;
  if (fit.status === "permitted") return fit.sound;
  if (fit.status === "ambiguous" && phone.raw.startsWith("ER")) {
    return E2_FITTING_ASSUMPTION.er.mapping.ER0;
  }
  return null;
}

function stressLabel(phone: MappedPhone): string {
  if (typeof phone.stress === "number") return String(phone.stress);
  if (phone.stress === "unmarked") return "0";
  return String(phone.stress);
}

function emptyNeighbor(): NeighborTables {
  return { vowelNext: histogram(), previousVowel: histogram(), interlude: histogram(), phonemes: histogram() };
}

function emptySyllableTables() {
  return {
    policy: CMU_ROOT_SYLLABIFICATION_V1.policy,
    onset: histogram(), rime: histogram(), withheldOnset: histogram(), withheldRime: histogram(),
  };
}

/** Count vowel-anchored events. Independent of medial syllabification. */
export function countNeighborEvents(tables: NeighborTables, phones: readonly MappedPhone[], weight: number) {
  if (!Number.isSafeInteger(weight) || weight <= 0) throw new Error("Fit weights must be positive safe integers.");
  const identities = phones.map(fitIdentity);
  for (const [index, phone] of phones.entries()) {
    const id = identities[index];
    if (id) addCount(tables.phonemes, id, weight);
  }
  const nuclei = phones.flatMap((phone, index) => phone.kind === "vowel" ? [index] : []);
  for (const [n, vowelIndex] of nuclei.entries()) {
    const vowel = phones[vowelIndex];
    const vowelId = identities[vowelIndex];
    if (!vowelId) continue;
    const stress = stressLabel(vowel);
    const initial = n === 0;
    const final = n === nuclei.length - 1;
    const next = phones[vowelIndex + 1];
    const prev = phones[vowelIndex - 1];
    const nextId = next ? identities[vowelIndex + 1] : "#";
    const prevId = prev ? identities[vowelIndex - 1] : "#";
    if (nextId !== null) {
      addCount(tables.vowelNext, `${final ? "final" : "medial"}:${stress}|${vowelId} ${nextId}`, weight);
    }
    if (prevId !== null) {
      addCount(tables.previousVowel, `${initial ? "initial" : "medial"}:${stress}|${prevId} ${vowelId}`, weight);
    }
    if (!final) {
      const rightIndex = nuclei[n + 1];
      const rightId = identities[rightIndex];
      if (!rightId) continue;
      const cluster = identities.slice(vowelIndex + 1, rightIndex);
      if (cluster.some(id => id === null)) continue;
      addCount(tables.interlude,
        `${stress}>${stressLabel(phones[rightIndex])}|${vowelId} [${cluster.join(" ")}] ${rightId}`, weight);
    }
  }
}

function countSyllableSlots(tables: FitRawCounts["syllables"], phones: readonly MappedPhone[],
  analysis: Syllabification, weight: number) {
  if (analysis.status === "unavailable") return;
  analysis.syllables.forEach(({ onset, nucleus, coda }, index) => {
    const stressKnown = nucleus.every(i => typeof phones[i].stress === "number");
    const stress = nucleus.map(i => phones[i].stress).join("+");
    const onsetContext = `${index === 0 ? "initial" : "medial"}:${stress}`;
    const rimeContext = `${index === analysis.syllables.length - 1 ? "final" : "medial"}:${stress}`;
    const onsetIds = onset.map(i => fitIdentity(phones[i]));
    const rimeIds = [...nucleus, ...coda].map(i => fitIdentity(phones[i]));
    // Onset cells need fitted onset identities and observed nucleus stress (X5).
    if (onsetIds.every(id => id !== null) && stressKnown) {
      addCount(tables.onset, `${onsetContext}|${onsetIds.join(" ")}`, weight);
    } else {
      addCount(tables.withheldOnset, `${onsetContext}|${onset.map(i => phones[i].raw).join(" ")}`, weight);
    }
    // Rime cells need fitted nucleus+coda identities and observed nucleus stress.
    if (rimeIds.every(id => id !== null) && stressKnown) {
      addCount(tables.rime, `${rimeContext}|${rimeIds.join(" ")}`, weight);
    } else {
      addCount(tables.withheldRime, `${rimeContext}|${[...nucleus, ...coda].map(i => phones[i].raw).join(" ")}`, weight);
    }
  });
}

function* censusInputs(roots: readonly MappedRootRow[]) {
  for (const root of roots) {
    const phones = root.phones.map((mapped, index) => {
      const native = parseCmuPhone(mapped.raw);
      if (!native || mapped.index !== index || mapped.kind !== native.kind || mapped.comparison !== native.base ||
        mapped.stress !== (native.kind === "vowel" ? native.stress : "not-applicable")) {
        throw new Error(`Mapped phone disagrees with its native CMU token: ${mapped.raw} at index ${index}.`);
      }
      return native;
    });
    yield { phones, surfaceWeight: root.surfaces.length };
  }
}

export function reconcileNativePairs(roots: readonly MappedRootRow[]) {
  return countRetainedRootPairs(censusInputs(roots));
}

function analysisFor(root: MappedRootRow, inventories: OnsetInventories | null): Syllabification {
  const policy = CMU_ROOT_SYLLABIFICATION_V1.policy;
  const precomputed = root.splits?.[policy];
  if (precomputed) return precomputed;
  if (!inventories) throw new Error("audited-min3 inventories are required when mapped roots omit splits.");
  return inferSyllables(root.phones, policy, inventories);
}

export interface FitOptions {
  weighting?: "surface" | "distinct";
  inventories?: OnsetInventories | null;
}

/** Build raw integer tables from X5 mapped roots under the E2 assumption. */
export function fitRawTables(roots: readonly MappedRootRow[], options: FitOptions = {}): FitRawCounts {
  const weighting = options.weighting ?? "surface";
  const inventories = options.inventories ?? null;
  const neighbor = emptyNeighbor();
  const syllables = emptySyllableTables();
  let observations = 0;
  for (const root of roots) {
    const weight = weighting === "surface" ? root.surfaces.length : 1;
    if (!Number.isSafeInteger(weight) || weight <= 0) throw new Error(`Root ${root.source.spelling} needs a positive weight.`);
    observations += weight;
    countNeighborEvents(neighbor, root.phones, weight);
    countSyllableSlots(syllables, root.phones, analysisFor(root, inventories), weight);
  }
  const native = reconcileNativePairs(roots);
  return {
    version: FIT_TABLES_VERSION,
    assumption: E2_FITTING_ASSUMPTION.version,
    weighting,
    roots: roots.length,
    observations,
    neighbor,
    syllables,
    nativePairs: {
      retained: native.retained,
      pairTotals: native.pairTotals,
    },
  };
}

export function sortedHistogram(table: Histogram): Histogram {
  const counts = Object.fromEntries(Object.entries(table.counts).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  return { total: table.total, counts };
}

/** Canonical JSON artifact for byte-identical reproduction. */
export function serializeFitCounts(counts: FitRawCounts): string {
  const neighbor = {
    vowelNext: sortedHistogram(counts.neighbor.vowelNext),
    previousVowel: sortedHistogram(counts.neighbor.previousVowel),
    interlude: sortedHistogram(counts.neighbor.interlude),
    phonemes: sortedHistogram(counts.neighbor.phonemes),
  };
  const syllables = {
    policy: counts.syllables.policy,
    onset: sortedHistogram(counts.syllables.onset),
    rime: sortedHistogram(counts.syllables.rime),
    withheldOnset: sortedHistogram(counts.syllables.withheldOnset),
    withheldRime: sortedHistogram(counts.syllables.withheldRime),
  };
  return `${JSON.stringify({
    version: counts.version,
    assumption: counts.assumption,
    weighting: counts.weighting,
    roots: counts.roots,
    observations: counts.observations,
    neighbor,
    syllables,
    nativePairs: counts.nativePairs,
  })}\n`;
}

export function fitCountsDigest(counts: FitRawCounts): string {
  return createHash("sha256").update(serializeFitCounts(counts)).digest("hex");
}

export function assertExpectedPopulation(counts: FitRawCounts) {
  const expected = {
    distinctStems: 20_851,
    surfaceObservations: 42_670,
    stemPairs: 116_157,
    surfacePairs: 212_430,
  };
  if (counts.nativePairs.retained.distinctStems !== expected.distinctStems ||
    counts.nativePairs.retained.surfaceObservations !== expected.surfaceObservations ||
    counts.nativePairs.pairTotals.stemWeightedOccurrences !== expected.stemPairs ||
    counts.nativePairs.pairTotals.surfaceWeightedOccurrences !== expected.surfacePairs) {
    throw new Error(`Native pair totals disagree with the E1a audited census: ${JSON.stringify(counts.nativePairs)}`);
  }
}

export function assertSyllableSlotParity(counts: FitRawCounts) {
  const onset = counts.syllables.onset.total + counts.syllables.withheldOnset.total;
  const rime = counts.syllables.rime.total + counts.syllables.withheldRime.total;
  if (onset !== rime) throw new Error(`Onset (${onset}) and rime (${rime}) slot totals disagree.`);
}

/** Fold assignment shared with estimation: identical pronunciations stay together via stem spelling. */
export function foldOf(spelling: string, seed: string): "train" | "dev" | "heldOut" {
  const bucket = createHash("sha256").update(JSON.stringify([seed, spelling])).digest().readUInt32BE(0) % 10_000;
  if (bucket < 8_000) return "train";
  if (bucket < 9_000) return "dev";
  return "heldOut";
}

export function splitMappedRoots(roots: readonly MappedRootRow[], seed: string) {
  const folds = { train: [] as MappedRootRow[], dev: [] as MappedRootRow[], heldOut: [] as MappedRootRow[] };
  for (const root of roots) folds[foldOf(root.source.spelling, seed)].push(root);
  return folds;
}

export function parseMappedRootsJsonl(text: string): MappedRootRow[] {
  const rows: MappedRootRow[] = [];
  for (const line of text.split("\n")) {
    if (!line) continue;
    const row: unknown = JSON.parse(line);
    if (!row || typeof row !== "object" || !("source" in row) || !("phones" in row) || !("surfaces" in row)) {
      throw new Error("Mapped-root line is missing source, phones or surfaces.");
    }
    rows.push(row as MappedRootRow);
  }
  if (!rows.length) throw new Error("Mapped-roots input is empty.");
  return rows;
}

export function digestHistograms(tables: NeighborTables): string {
  return jsonDigest({
    vowelNext: sortedHistogram(tables.vowelNext),
    previousVowel: sortedHistogram(tables.previousVowel),
    interlude: sortedHistogram(tables.interlude),
    phonemes: sortedHistogram(tables.phonemes),
  });
}

export function histogramsEqual(left: Histogram, right: Histogram): boolean {
  return isDeepStrictEqual(sortedHistogram(left), sortedHistogram(right));
}
