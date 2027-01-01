import { createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig, type LanguageConfig, type RootRepairId } from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";

const rootRepairs: readonly RootRepairId[] = DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel");
const generator = createGenerator({ ...englishConfig, root: { ...englishConfig.root, engine: "joint-rime-onset", rootRepairs } });
type GenerationOptions = NonNullable<Parameters<typeof generator.generateWord>[0]>;
// @ts-expect-error Generation options no longer have a mode field.
type RemovedGenerationMode = GenerationOptions["mode"];
// @ts-expect-error The engine belongs to the root section.
type RemovedRootEngine = LanguageConfig["rootEngine"];

const word = generator.generateWord({ seed: 97_236, morphology: false, trace: true });
if (word.trace?.engine !== "joint-rime-onset") {
  throw new Error(`Expected joint-rime-onset engine, got ${word.trace?.engine}`);
}
if (word.trace.stages.some(stage => stage.name === "repairHAfterBackVowel")) {
  throw new Error("The packed generator ran the omitted repair");
}

const lengthGenerator = createGenerator({
  ...englishConfig,
  targets: { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[1, 1]] } },
});
const { trace } = lengthGenerator.generateWord({ seed: 42, morphology: false, trace: true });
if (trace?.targetPhonemeCount !== 4 || trace.syllableCount !== 1) {
  throw new Error("The packed generator ignored the configured root length weights");
}

const british: LanguageConfig = britishEnglishConfig;
if (british.id !== "en-GB") throw new Error(`Expected the British config, got ${british.id}`);

const fromSounds: LanguageConfig = {
  ...englishConfig,
  phonology: { ...englishConfig.phonology, stress: { rule: "penultimate" } },
  root: { engine: "phonotactics", generationWeights: englishConfig.root.generationWeights },
};
const fromInventory = createGenerator(fromSounds).generateWord({ seed: 42, syllableCount: 3, morphology: false, trace: true });
if (fromInventory.trace?.engine !== "phonotactics") throw new Error("The installed generator ignored the phonotactics engine");
if (fromInventory.trace.stressRule !== "penultimate" || fromInventory.trace.fittedStress ||
    fromInventory.lexical?.root.map(s => s.stress ?? "-").join("") !== "-ˈ-") {
  throw new Error("The installed generator ignored penultimate stress");
}
// @ts-expect-error A fixed rule and fitted stress counts are mutually exclusive.
const mixedStress: LanguageConfig["phonology"]["stress"] = { ...englishConfig.phonology.stress, rule: "first" };
// @ts-expect-error The default engine still requires its fitted root counts.
const missingCounts: LanguageConfig["root"] = { generationWeights: englishConfig.root.generationWeights };

const { spelling: _spelling, ...unwritten } = fromSounds;
const mapping = Object.fromEntries(unwritten.phonology.phonemes.map(({ sound }) => [sound, sound]));
const direct = createGenerator({ ...unwritten, spelling: { writer: "direct", mapping } });
const options = { seed: 42, syllableCount: 3, trace: true };
const mapped = direct.generateWord(options);
const spoken = createGenerator(unwritten).generateWord(options);
const sounds = mapped.lexical?.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda]).map(p => p.sound).join("");
if (!sounds || mapped.written.clean !== sounds || mapped.trace?.writer !== "direct") {
  throw new Error("The packed generator did not spell the lexical sounds directly");
}
if (spoken.written.clean || spoken.written.hyphenated || spoken.pronunciation !== mapped.pronunciation || spoken.trace?.writer !== "none") {
  throw new Error("The packed generator did not preserve pronunciation without spelling");
}
// @ts-expect-error Direct spelling requires a mapping.
const missingMapping: LanguageConfig["spelling"] = { writer: "direct" };
