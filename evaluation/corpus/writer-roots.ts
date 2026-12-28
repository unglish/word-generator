import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { englishConfig } from "../../src/config/english.js";
import type { Phoneme, Syllable } from "../../src/types.js";
import { rootSyllables } from "./real-word-score.js";
import { loadAuditedPopulation, verifyMappedRootPairs } from "./syllabified-population.js";
import { CMU_ROOT_SYLLABIFICATION_V1, inferSyllables, onsetInventories, type SyllableIndices } from "./syllabified-reference.js";
import { loadPinnedRootPairCensus } from "./uci-root-counts.js";
import { cmuLegacyEnglishAdapter, mapReferenceTokens, type MappedPhone } from "./variety-adapter.js";

/** An audited root the writer tools can use: its syllables in the generator's sounds. */
export interface WriterRoot {
  spelling: string;
  /** Mapped CMU phones, indexed by `indices`. */
  phones: readonly MappedPhone[];
  /** Phone indices of each syllable's onset, nucleus and coda. */
  indices: readonly SyllableIndices[];
  /** Writer input: sounds as `fitIdentity` maps them, with stress marks. */
  syllables: Syllable[];
}

export interface WriterRoots {
  /** Audited roots before syllabification, in population order. */
  population: number;
  /** Roots that syllabify and map, in population order. */
  usable: WriterRoot[];
  /** Roots left out, with the reason, in population order. */
  unusable: Array<{ spelling: string; reason: string }>;
}

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * Load the audited roots (#604 W2 and W3), check them against their pins and
 * the audited root-pair census, and split each into syllables with
 * `audited-min3`. Sounds follow the E2 fitting identity (`rootSyllables`).
 */
export async function loadWriterRoots(source: string, phaseOne: string): Promise<WriterRoots> {
  const population = await loadAuditedPopulation({
    source, phaseOne,
    audit: join(repositoryRoot, "evaluation/corpus/root-coda-exclusions.json"),
    projection: join(repositoryRoot, "data/cmu/phoneme-normalization.json"),
  });
  const roots = population.roots.map(({ source: entry, surfaces }) =>
    ({ spelling: entry.spelling, surfaces, phones: mapReferenceTokens(entry.tokens, cmuLegacyEnglishAdapter) }));
  verifyMappedRootPairs(roots, await loadPinnedRootPairCensus());
  // Only audited-min3 is read below, so the #304 onsets and the config-legal license are left empty.
  const inventories = onsetInventories([], roots.map(row => row.phones), () => false);

  const phonemes = new Map<string, Phoneme>();
  for (const phoneme of englishConfig.phonology.phonemes) if (!phonemes.has(phoneme.sound)) phonemes.set(phoneme.sound, phoneme);

  const usable: WriterRoot[] = [];
  const unusable: WriterRoots["unusable"] = [];
  for (const { spelling, phones } of roots) {
    const analysis = inferSyllables(phones, CMU_ROOT_SYLLABIFICATION_V1.policy, inventories);
    if (analysis.status !== "inferred") {
      unusable.push({ spelling, reason: analysis.reason });
      continue;
    }
    const input = rootSyllables(phones, analysis, sound => phonemes.get(sound));
    if (input.status !== "mapped") {
      unusable.push({ spelling, reason: "unmapped-sound" });
      continue;
    }
    usable.push({ spelling, phones, indices: analysis.syllables, syllables: input.syllables });
  }
  return { population: roots.length, usable, unusable };
}
