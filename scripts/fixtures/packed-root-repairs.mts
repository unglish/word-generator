import {
  createGenerator, DEFAULT_ROOT_REPAIRS, englishConfig, type LanguageConfig, type RootRepairId, type Word,
} from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";

function check(condition: boolean | undefined, problem: string): void {
  if (!condition) throw new Error(`The installed package ${problem}`);
}

const rootRepairs: readonly RootRepairId[] = DEFAULT_ROOT_REPAIRS.filter(id => id !== "repairHAfterBackVowel");
const root: LanguageConfig["root"] = { ...englishConfig.root, engine: "joint-rime-onset", rootRepairs };
const generator = createGenerator({ ...englishConfig, root });
type GenerationOptions = NonNullable<Parameters<typeof generator.generateWord>[0]>;
// @ts-expect-error Generation options no longer have a mode field.
type RemovedGenerationMode = GenerationOptions["mode"];
// @ts-expect-error The engine belongs to the root section.
type RemovedRootEngine = LanguageConfig["rootEngine"];

const unrepaired = generator.generateWord({ seed: 97_236, morphology: false, trace: true }).trace;
check(unrepaired?.engine === "joint-rime-onset", "used another root engine");
check(unrepaired?.stages.every(stage => stage.name !== "repairHAfterBackVowel"), "ran the omitted repair");

const fourSounds = createGenerator({
  ...englishConfig,
  targets: { phonemeLengthWeights: [[4, 1]], phonemeToSyllableWeights: { 4: [[1, 1]] } },
}).generateWord({ seed: 42, morphology: false, trace: true }).trace;
check(fourSounds?.targetPhonemeCount === 4 && fourSounds.syllableCount === 1, "ignored the configured root lengths");

const british: LanguageConfig = britishEnglishConfig;
check(british.id === "en-GB", "has another config for British English");

const fromSounds: LanguageConfig = {
  ...englishConfig,
  phonology: { ...englishConfig.phonology, stress: { rule: "penultimate" } },
  root: { engine: "phonotactics", generationWeights: englishConfig.root.generationWeights },
};
const options = { seed: 42, syllableCount: 3, trace: true };
const stressed = createGenerator(fromSounds).generateWord({ ...options, morphology: false });
check(stressed.trace?.engine === "phonotactics", "ignored the phonotactics engine");
check(stressed.trace?.stressRule === "penultimate" && !stressed.trace.fittedStress, "ignored the stress rule");
check(stressed.lexical?.root.map(({ stress }) => stress ?? "-").join("") === "-ˈ-", "put the stress elsewhere");
// @ts-expect-error A fixed rule and fitted stress counts are mutually exclusive.
const mixedStress: LanguageConfig["phonology"]["stress"] = { ...englishConfig.phonology.stress, rule: "first" };
// @ts-expect-error The default engine still requires its fitted root counts.
const missingCounts: LanguageConfig["root"] = { generationWeights: englishConfig.root.generationWeights };

const { spelling: _spelling, ...unwritten } = fromSounds;
const mapping = Object.fromEntries(unwritten.phonology.phonemes.map(({ sound }) => [sound, sound]));
const mapped = createGenerator({ ...unwritten, spelling: { writer: "direct", mapping } }).generateWord(options);
const spoken = createGenerator(unwritten).generateWord(options);
const lexicalSounds = ({ lexical }: Word) =>
  lexical?.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda]).map(({ sound }) => sound).join("");
check(mapped.trace?.writer === "direct", "ignored the direct writer");
check(mapped.written.clean === lexicalSounds(mapped), "did not spell the sounds directly");
check(spoken.trace?.writer === "none", "found a writer where there is none");
check(spoken.written.clean + spoken.written.hyphenated === "", "spelled a word without a writer");
check(spoken.pronunciation === mapped.pronunciation, "changed the pronunciation with the spelling");
// @ts-expect-error Direct spelling requires a mapping.
const missingMapping: LanguageConfig["spelling"] = { writer: "direct" };
