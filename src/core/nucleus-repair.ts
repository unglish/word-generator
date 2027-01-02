/** Replaces vowels that cannot stand where the root, its stress or an affix has put them. */
import type { OpenFinalNucleusReplacement, StressLevel, UnstressedFinalNuclei } from "../config/language.js";
import type { Phoneme, Syllable } from "../types.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import { hasSounds, soundsOf } from "../utils/phonemes.js";
import type { RNG } from "../utils/random.js";
import type { Phonology } from "./phonology.js";
import { recordRepair, type WordTrace } from "./trace.js";
import { WordHarmony } from "./vowel-harmony.js";

/** The draws and the trace of the stage that is running. */
export interface Stage {
  readonly rand: RNG;
  readonly trace: WordTrace | undefined;
}

/** The root inside a word. Its vowels have to be legal in the bare root too. */
export interface RootSpan {
  readonly syllables: readonly Syllable[];
  readonly start: number;
  readonly harmony: WordHarmony;
}

/** No vowel can carry the stress that an affix puts here. Another root might avoid it. */
export class UnrepairableStress extends Error {}

export const stressLevel = ({ stress }: Syllable): StressLevel =>
  stress === "ˈ" ? "primary" : stress === "ˌ" ? "secondary" : "unstressed";

const isOneOf = (sounds: readonly string[] | undefined, sound: string): boolean => sounds?.includes(sound) ?? false;

export function isStressBanned({ config: { stressBans } }: Phonology, syllable: Syllable, sound: string): boolean {
  const level = stressLevel(syllable);
  return (level === "primary" && isOneOf(stressBans?.primaryBan, sound)) || (level === "secondary" && isOneOf(stressBans?.secondaryBan, sound));
}

/** A vowel's weight in one syllable of a word, by the edges it touches. Zero rules it out. */
export function vowelWeight(vowel: Phoneme, syllables: readonly Pick<Syllable, "onset" | "coda">[], index: number, count = syllables.length): number {
  const { onset, coda } = syllables[index];
  const [first, last] = [index === 0, index === count - 1];
  const [startsWord, endsWord] = [first && !onset.length, last && !coda.length];
  const own = vowel.nucleus ?? 0;
  const places = vowel.nucleusWordPosition;
  if (places) {
    if ((startsWord && !places.initial) || (endsWord && !places.final)) return 0;
    return own * (startsWord ? places.initial : endsWord ? places.final : places.medial);
  }
  if ((first && !vowel.startWord) || (last && !vowel.endWord)) return 0;
  return own * (first ? vowel.startWord : last ? vowel.endWord : vowel.midWord);
}

/** Whether a vowel can stand in this syllable, wherever it came from. */
function fitsPlace({ config, attestedRimes }: Phonology, vowel: Phoneme, syllables: readonly Syllable[], index: number): boolean {
  if (index === syllables.length - 1 && !syllables[index].coda.length && isOneOf(config.checkedVowels, vowel.sound)) return false;
  // A dictionary's own counts already decide which syllables each vowel is in.
  return (attestedRimes && !vowel.nucleusWordPosition) || vowelWeight(vowel, syllables, index) > 0;
}

type RepairRule = "repairStressedNuclei" | "repairFinalStressedNuclei" | "repairNucleusWordPositions" | "repairNucleusRime";

function replaceVowel(phonology: Phonology, syllables: readonly Syllable[], index: number, root: RootSpan, rule: RepairRule, { rand, trace }: Stage): void {
  const { attestedRimes, inventory, rimes } = phonology;
  const syllable = syllables[index];
  const forStress = rule === "repairStressedNuclei" || rule === "repairFinalStressedNuclei";
  const rootIndex = index - root.start;
  const own: Syllable | undefined = root.syllables[rootIndex];
  const legal = inventory.nucleus.filter((vowel) => !(syllable.stress === "ˈ" && isStressBanned(phonology, syllable, vowel.sound))
    && fitsPlace(phonology, vowel, syllables, index)
    && (rootIndex < 0 || root.harmony.fits(vowel.sound))
    && (!own || (fitsPlace(phonology, vowel, root.syllables, rootIndex)
      && rimes.nucleusFits(vowel.sound, own, root.syllables[rootIndex + 1]?.onset))));
  const attested = own && legal.filter(({ sound }) => attestedRimes?.has([sound, ...own.coda.map((phoneme) => phoneme.sound)].join(" ")));
  const options = (attested?.length ? attested : legal).map((vowel): [Phoneme, number] =>
    [vowel, forStress ? vowel.nucleus ?? 0 : vowelWeight(vowel, syllables, index)]).filter(([, weight]) => weight > 0);
  if (!options.length) throw new UnrepairableStress(`No vowel can stand in syllable ${index + 1} of /${syllables.map(({ onset, nucleus, coda }) => soundsOf([...onset, ...nucleus, ...coda], "")).join(".")}/.`);
  const replacement = getWeightedOption(options, rand);
  recordRepair(trace, rule, syllable.nucleus[0].sound, replacement.sound, `syllable ${index}`);
  syllable.nucleus = [replacement];
  root.harmony.settle([replacement.sound]);
}

/** Replace each main-stressed vowel that cannot carry it. */
export function repairStressedVowels(phonology: Phonology, syllables: readonly Syllable[], root: RootSpan, rule: RepairRule, stage: Stage): void {
  for (const [index, syllable] of syllables.entries()) {
    if (syllable.stress === "ˈ" && isStressBanned(phonology, syllable, syllable.nucleus[0].sound)) replaceVowel(phonology, syllables, index, root, rule, stage);
  }
}

/** Replace the root vowels that later drops have put next to the wrong sounds. */
export function repairRootVowels(phonology: Phonology, syllables: readonly Syllable[], root: RootSpan, stage: Stage): void {
  for (const [index, syllable] of syllables.entries()) {
    const [vowel] = syllable.nucleus;
    const rule = !fitsPlace(phonology, vowel, syllables, index) ? "repairNucleusWordPositions"
      : !phonology.rimes.nucleusFits(vowel.sound, syllable, syllables[index + 1]?.onset) ? "repairNucleusRime" : undefined;
    if (rule) replaceVowel(phonology, syllables, index, root, rule, stage);
  }
}

/** A new vowel or an affix can leave secondary stress on a vowel too weak for it. */
export function clearBannedSecondaryStress(phonology: Phonology, syllables: readonly Syllable[], trace: WordTrace | undefined): void {
  for (const [index, syllable] of syllables.entries()) {
    if (syllable.stress !== "ˌ" || !isStressBanned(phonology, syllable, syllable.nucleus[0].sound)) continue;
    syllable.stress = undefined;
    recordRepair(trace, "clearBannedSecondaryStress", "ˌ", "", `syllable ${index}`);
  }
}

/** The inventory's vowel, if it can replace the one in this root syllable. */
export function allowedRootVowel(phonology: Phonology, root: readonly Syllable[], index: number, sound: string): Phoneme | undefined {
  const vowel = phonology.inventory.nucleus.find((phoneme) => phoneme.sound === sound);
  return vowel && fitsPlace(phonology, vowel, root, index) && new WordHarmony(phonology.vowelHarmony, root).fits(sound)
    && phonology.rimes.nucleusFits(sound, root[index], root[index + 1]?.onset) ? vowel : undefined;
}

/** Give an unstressed last syllable the vowel that dictionary roots prefer before its coda. */
export function alternateFinalVowel(
  { preserveCodaInitials, alternations }: UnstressedFinalNuclei, phonology: Phonology, root: readonly Syllable[],
  suffixed: "no" | "neutral" | "other", { rand, trace }: Stage,
): void {
  const index = root.length - 1;
  const syllable = root[index];
  const { onset, nucleus: [{ sound: source }], coda } = syllable;
  if (index === 0 || syllable.stress || isOneOf(preserveCodaInitials, coda[0]?.sound)) return;
  const rule = alternations.find((entry) => entry.source === source && hasSounds(coda, entry.coda));
  if (!rule || suffixed === "other" || (suffixed === "neutral" && !rule.beforeNeutralSuffix)) return;
  if (isOneOf(rule.preserveAfter, onset.at(-1)?.sound ?? "") || rule.target === root[index - 1].nucleus[0].sound) return;
  const target = allowedRootVowel(phonology, root, index, rule.target);
  if (!target || rand() * 100 >= rule.probability) return;
  syllable.nucleus = [target];
  recordRepair(trace, "alternateUnstressedRootNucleus", source, target.sound, `root syllable ${index}`);
}

/** Swap an open vowel that ends the root before a suffix. Returns how many consonants the new vowel brought. */
export function replaceOpenFinalVowel(
  replacements: readonly OpenFinalNucleusReplacement[], phonology: Phonology, root: readonly Syllable[], harmony: WordHarmony, { rand, trace }: Stage,
): number {
  const index = root.length - 1;
  const syllable = root[index];
  const original = syllable.nucleus[0].sound;
  const rule = syllable.coda.length ? undefined
    : replacements.find(({ sources, stress }) => sources.includes(original) && stress.includes(stressLevel(syllable)));
  if (!rule) return 0;
  const options = rule.replacements.flatMap(([listed, weight, sounds = []]): [Pick<Syllable, "nucleus" | "coda">, number][] => {
    const sound = harmony.match(listed);
    const coda = sounds.flatMap((consonant) => phonology.phonemeBySound.get(consonant) ?? []);
    if ((sound === original && !coda.length) || isStressBanned(phonology, syllable, sound)) return [];
    const replaced = root.with(index, { ...syllable, coda });
    const vowel = allowedRootVowel(phonology, replaced, index, sound);
    return vowel && phonology.rimes.syllableFits({ ...syllable, nucleus: [vowel], coda }) ? [[{ nucleus: [vowel], coda }, weight]] : [];
  });
  if (!options.length) return 0;
  const chosen = options.length === 1 ? options[0][0] : getWeightedOption(options, rand);
  Object.assign(syllable, chosen);
  recordRepair(trace, "repairAffixBoundaryNucleus", original, soundsOf([...chosen.nucleus, ...chosen.coda]), `root syllable ${index}`);
  return chosen.coda.length;
}
