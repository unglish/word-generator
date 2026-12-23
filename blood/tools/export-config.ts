/**
 * Writes the resolved English config and its fitted tables as one JSON file for the Blood port.
 * The TypeScript config stays the only source of truth: `node --import tsx blood/tools/export-config.ts`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { englishConfig } from "../../src/config/english.js";
import { isRegExp } from "../../src/config/language.js";
import { configSections } from "../../src/core/config-sections.js";
import { loadFittedEngineTables } from "../../src/core/engines/fitted-data.js";
import { loadFittedPairBigramTable } from "../../src/core/writers/fitted-pair-bigram-data.js";
import { loadFittedPairJoinTable } from "../../src/core/writers/fitted-pair-join-data.js";
import { loadFittedPairTrigramTable } from "../../src/core/writers/fitted-pair-trigram-data.js";
import { fittedPairTrigramConfig } from "../../src/core/writers/spelling-adapter.js";

const { phonology, root, targets, pronunciation, spelling, morphology } = configSections(englishConfig);
const { phonemes, phonemeMaps, attestedRimes, ...phonotactics } = phonology;
const pool = (position: "onset" | "nucleus" | "coda") =>
  [...phonemeMaps[position].values()].flat().map(({ sound }) => sound);

const bigram = loadFittedPairBigramTable();
const { misread, wordStartOnly, fallback, oneLetterWords, initialSpellings } = fittedPairTrigramConfig(spelling);

const data = {
  phonemes,
  // Ties between equal weights are broken with localeCompare, so its order travels with the data.
  collation: phonemes.map(({ sound }) => sound).sort((a, b) => a.localeCompare(b)),
  pools: { onset: pool("onset"), nucleus: pool("nucleus"), coda: pool("coda") },
  phonotactics,
  attestedRimes: [...(attestedRimes ?? [])],
  root,
  targets,
  pronunciation,
  morphology,
  writtenFormConstraints: spelling.constraints,
  engine: loadFittedEngineTables(),
  writer: {
    pairs: bigram.pairs,
    follows: bigram.follows,
    trigrams: loadFittedPairTrigramTable(bigram),
    joins: loadFittedPairJoinTable(bigram).windows,
    misread,
    wordStartOnly,
    fallback,
    oneLetterWords: [...(oneLetterWords ?? [])],
    initialSpellings,
  },
};

const out = fileURLToPath(new URL("../data/english.json", import.meta.url));
mkdirSync(new URL("../data", import.meta.url), { recursive: true });
writeFileSync(out, JSON.stringify(data, (_, value) =>
  isRegExp(value) ? { source: value.source, flags: value.flags } : value));
console.log(`${out}: ${data.phonemes.length} sounds`);
