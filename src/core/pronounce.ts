/** Turns a word's dictionary sounds into the ones a speaker says: puffs of air, weak vowels and dropped sounds. */
import type { AspirationChances, PronunciationConfig, VowelReductionConfig, VowelReductionRule } from "../config/language.js";
import type { LexicalForm, Phoneme, Syllable } from "../types.js";
import { coinFlip } from "../utils/getWeightedOption.js";
import type { Stage } from "./nucleus-repair.js";
import type { Phonology } from "./phonology.js";
import { completesVowelTriple } from "./root-repetition.js";

function aspirationRule(syllables: readonly Syllable[], i: number): keyof AspirationChances {
  const previous: Syllable | undefined = syllables[i - 1];
  // eslint-disable-next-line no-restricted-syntax -- the config's `afterS` names this sound by definition.
  if (previous?.coda.at(-1)?.sound === "s") return "afterS";
  if (i === 0) return "wordInitial";
  if (syllables[i].stress) return "stressed";
  return previous?.stress ? "postStressed" : "otherwise";
}

function aspirate(syllables: readonly Syllable[], chances: AspirationChances, { rand, trace }: Stage): void {
  for (const [i, syllable] of syllables.entries()) {
    const first: Phoneme | undefined = syllable.onset[0];
    if (first?.mannerOfArticulation !== "stop" || first.voiced) continue;
    const rule = aspirationRule(syllables, i);
    const applied = coinFlip(rand, chances[rule]);
    if (applied) syllable.onset = syllable.onset.with(0, { ...first, aspirated: true });
    trace?.structural.push({ event: "aspirationDecision", rule, phoneme: first.sound, probability: chances[rule], applied, syllableIndex: i });
  }
}

/** How much less often a weak vowel joins two others like it in a root. */
const TRIPLE_VOWEL_MULTIPLIER = 0.2;

const keepsVowel = ({ keepBefore = [] }: VowelReductionRule, { coda }: Syllable): boolean => coda.length > 0 && keepBefore.includes(coda[0].sound);

function reduceVowels(syllables: readonly Syllable[], { root, rootSyllableStart }: LexicalForm, { rules, positionalModifiers }: VowelReductionConfig, phonology: Phonology, { rand }: Stage): void {
  if (syllables.length === 1) return;
  const last = syllables.length - 1;
  const rootEnd = rootSyllableStart + root.length;
  for (const [i, syllable] of syllables.entries()) {
    const [vowel] = syllable.nucleus;
    const rule = syllable.stress ? undefined : rules.find(({ source }) => source === vowel.sound);
    const target = rule && phonology.phonemeBySound.get(rule.target);
    const finalChance = i === last || i === rootEnd - 1 ? rule?.finalProbability : undefined;
    if (!target || (vowel.tense && finalChance === undefined)) continue;
    const place = i === 0 ? "wordInitial" : i === last ? "wordFinal" : "wordMedial";
    const chance = keepsVowel(rule, syllable) ? 0 : Math.round(finalChance ?? rule.probability * positionalModifiers[place]);
    const inRoot = i >= rootSyllableStart && i < rootEnd;
    const triple = inRoot && completesVowelTriple(syllables.slice(rootSyllableStart, rootEnd), i - rootSyllableStart, target.sound);
    if (coinFlip(rand, triple ? chance * TRIPLE_VOWEL_MULTIPLIER : chance)) syllable.nucleus = [{ ...target, reduced: true }];
  }
}

/** Drop sounds such as the British "r" unless a vowel follows. */
function dropUnlessPrevocalic(syllables: readonly Syllable[], sounds: readonly string[]): void {
  for (const [i, syllable] of syllables.entries()) {
    const vowelFollows = syllables[i + 1]?.onset.length === 0;
    syllable.coda = syllable.coda.filter(({ sound }, j) => !sounds.includes(sound) || (vowelFollows && j === syllable.coda.length - 1));
  }
}

/** Change `syllables`, a copy of the word's lexical ones, in place. */
export function pronounce(
  syllables: readonly Syllable[], lexical: LexicalForm, { aspiration, vowelReduction, prevocalicOnly }: PronunciationConfig, phonology: Phonology, stage: Stage,
): void {
  if (aspiration) aspirate(syllables, aspiration, stage);
  if (vowelReduction) reduceVowels(syllables, lexical, vowelReduction, phonology, stage);
  if (prevocalicOnly) dropUnlessPrevocalic(syllables, prevocalicOnly);
}
