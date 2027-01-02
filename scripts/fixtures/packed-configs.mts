import { createGenerator, englishConfig, type LanguageConfig, type Word, type WordGenerationOptions } from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";

function check(condition: boolean, problem: string): void {
  if (!condition) throw new Error(`The installed package ${problem}`);
}

// @ts-expect-error Generation options no longer have a mode field.
type RemovedGenerationMode = WordGenerationOptions["mode"];

const fourSounds = createGenerator({ ...englishConfig, rootLengths: { 4: { 1: 1 } } }).generateWord({ seed: 42, morphology: false, trace: true }).trace;
check(fourSounds?.engine === "joint-rime-onset", "used another root engine");
check(fourSounds?.targetPhonemeCount === 4 && fourSounds.syllableCount === 1, "ignored the configured root lengths");

const british: LanguageConfig = britishEnglishConfig;
check(british.id === "en-GB", "has another config for British English");

const { generationWeights } = englishConfig.root;
const fromSounds: LanguageConfig = { ...englishConfig, root: { engine: "phonotactics", stress: "penultimate", generationWeights } };
const options = { seed: 42, syllableCount: 3, trace: true };
const stressed = createGenerator(fromSounds).generateWord({ ...options, morphology: false });
check(stressed.trace?.engine === "phonotactics", "ignored the phonotactics engine");
check(stressed.lexical?.root.map(({ stress }) => stress ?? "-").join("") === "-ˈ-", "put the stress elsewhere");
// @ts-expect-error Without a dictionary's stress counts, a root needs a fixed rule.
const missingStress: LanguageConfig["root"] = { engine: "phonotactics", generationWeights };
// @ts-expect-error The dictionary engine needs its counts.
const missingCounts: LanguageConfig["root"] = { engine: "joint-rime-onset", generationWeights };

const { spelling: _spelling, ...unwritten } = fromSounds;
const mapping = Object.fromEntries(unwritten.phonology.phonemes.map(({ sound }) => [sound, sound]));
const mapped = createGenerator({ ...unwritten, spelling: { writer: "direct", mapping } }).generateWord(options);
const spoken = createGenerator(unwritten).generateWord(options);
const lexicalSounds = ({ lexical }: Word) =>
  lexical?.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda]).map(({ sound }) => sound).join("");
check(mapped.trace?.writer === "direct", "ignored the direct writer");
check(mapped.written.clean === lexicalSounds(mapped), "did not spell the sounds directly");
check(spoken.trace?.writer === undefined, "found a writer where there is none");
check(spoken.written.clean + spoken.written.hyphenated === "", "spelled a word without a writer");
check(spoken.pronunciation === mapped.pronunciation, "changed the pronunciation with the spelling");
// @ts-expect-error Direct spelling requires a mapping.
const missingMapping: LanguageConfig["spelling"] = { writer: "direct" };
