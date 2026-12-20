import { createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig, type RootRepairId } from "@unglish/word-generator";

const rootRepairs: readonly RootRepairId[] = DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel");
const generator = createGenerator({ ...englishConfig, rootEngine: "joint-rime-onset", rootRepairs });
type GenerationOptions = NonNullable<Parameters<typeof generator.generateWord>[0]>;
// @ts-expect-error Generation options no longer have a mode field.
type RemovedGenerationMode = GenerationOptions["mode"];

const word = generator.generateWord({ seed: 97_236, morphology: false, trace: true });
if (word.trace?.engine !== "joint-rime-onset") {
  throw new Error(`Expected joint-rime-onset engine, got ${word.trace?.engine}`);
}
if (word.trace.stages.some(stage => stage.name === "repairHAfterBackVowel")) {
  throw new Error("The packed generator ran the omitted repair");
}

const lengthGenerator = createGenerator({
  ...englishConfig,
  phonemeLengthWeights: [[4, 1]],
  phonemeToSyllableWeights: { 4: [[1, 1]] },
});
const { trace } = lengthGenerator.generateWord({ seed: 42, morphology: false, trace: true });
if (trace?.targetPhonemeCount !== 4 || trace.syllableCount !== 1) {
  throw new Error("The packed generator ignored the configured root length weights");
}
