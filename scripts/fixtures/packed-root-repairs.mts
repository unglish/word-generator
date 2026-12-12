import { createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig, type RootRepairId } from "@unglish/word-generator";

const rootRepairs: readonly RootRepairId[] = DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel");
const generator = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted", rootRepairs });
type GenerationOptions = NonNullable<Parameters<typeof generator.generateWord>[0]>;
// @ts-expect-error Generation options no longer have a mode field.
type RemovedGenerationMode = GenerationOptions["mode"];

// The same first-attempt /ʌ.h/ witness as the public root repair test.
const word = generator.generateWord({ seed: 97_236, morphology: false, trace: true });
if (word.trace?.engine !== "legacy-weighted" || word.trace.selection?.selectedAttempt !== 0 ||
    word.lexical?.root[1]?.onset[0]?.sound !== "h" || word.written.clean !== "ahinart") {
  throw new Error("The packed generator did not retain the expected legacy /h/");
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
