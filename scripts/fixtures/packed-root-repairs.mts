import {
  createGenerator,
  createLegacyWeightedEngine,
  DEFAULT_ROOT_REPAIRS,
  englishConfig,
  englishLegacyWeighted,
  type LegacyWeightedConfig,
  type RootRepairId,
} from "@unglish/word-generator";

const rootRepairs: readonly RootRepairId[] = DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel");
const generator = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted", rootRepairs });
const word = generator.generateWord({ seed: 914390, mode: "lexicon", morphology: false, trace: true });
if (word.written.clean !== "enuggiroho" || word.trace?.engine !== "legacy-weighted") {
  throw new Error("The packed generator did not retain the expected legacy /h/");
}
if (word.trace.stages.some(stage => stage.name === "repairHAfterBackVowel")) {
  throw new Error("The packed generator ran the omitted repair");
}

// The same repairs, configured on the engine itself rather than the language config.
const engineConfig: LegacyWeightedConfig = { ...englishLegacyWeighted, name: "english-keep-h", repairs: rootRepairs };
const engineWord = createGenerator(englishConfig, { rootEngine: createLegacyWeightedEngine(engineConfig) })
  .generateWord({ seed: 914390, mode: "lexicon", morphology: false });
if (engineWord.written.clean !== "enuggiroho") {
  throw new Error("The packed legacy engine config did not retain the expected /h/");
}
