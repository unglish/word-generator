import { englishVariety } from "../../src/config/english-variety.js";
import { americanEnglish } from "../../src/config/english.js";
import { createGenerator, englishConfig, type FittedInflections } from "../../src/index.js";

/** Moves -ed and -ing to -s after endings that rarely take them. English used this before `fittedSuffixes`. */
export const rareEndings: FittedInflections = {
  targets: ["ed", "ing"],
  alternative: "s",
  onlyContexts: [
    "rime U ɪ ŋ", "rime U ɪ k", "rime U ɪ v", "rime U ɪ s t", "rime U ɪ d", "rime U ə d",
    "rime U ə n t", "rime U ə m", "syllable U ʃ ə n", "rime 2 U i:", "rime 3+ U i:",
    "rime U ə",
  ],
  skipIfIncomplete: true,
  counts: {
    "rime U ɪ ŋ": [0, 34], // ceiling
    "rime U ɪ k": [1, 131], // music, panic
    "rime U ɪ v": [0, 34], // native
    "rime U ɪ s t": [0, 69], // artist
    "rime U ɪ d": [0, 4], // pyramid
    "rime U ə d": [0, 17], // orchid
    "rime U ə n t": [12, 174], // student, patent
    "rime U ə m": [9, 82], // album, blossom
    "syllable U ʃ ə n": [50, 467], // station, mention
    "rime 2 U i:": [77, 173], // party, carry
    "rime 3+ U i:": [17, 297], // family, remedy
    "rime U ə": [2, 116], // camera, sofa
  },
  oddsByFinal: {},
  // Zero where the dictionary has no -ed or -ing. The others undo the
  // smoothing, so each ending keeps the dictionary's own share.
  oddsByRime: {
    "rime U ɪ ŋ": 0, "rime U ɪ v": 0, "rime U ɪ s t": 0, "rime U ɪ d": 0, "rime U ə d": 0,
    "rime U ɪ k": 0.0721, "rime U ə n t": 0.494, "rime U ə m": 0.46,
    "rime 2 U i:": 0.924, "rime 3+ U i:": 0.568, "rime U ə": 0.1376,
  },
  oddsBySyllable: { "syllable U ʃ ə n": 0.801 },
};

/** These endings were fitted to the counts of words with one suffix. */
const oneSuffix = englishVariety({ ...americanEnglish, stackedSuffixes: undefined }).morphology!;
export const inflectionMorphology = { ...oneSuffix, fittedSuffixes: undefined, fittedInflections: rareEndings };
export const inflectionGenerator = createGenerator({ ...englishConfig, morphology: inflectionMorphology });
export const { generateWord } = inflectionGenerator;
