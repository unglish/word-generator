/** Joins affixes to a word by sound: their own syllables, the root sounds they change and the stress they move. */
import type { Affix, AffixForm, AffixSyllable, SoundRule, StressEffect, SyllableWeight } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import { matchesPhoneme } from "../../utils/phonemes.js";
import { isBannedJoin, isLegalCluster, type Phonology } from "../phonology.js";
import type { WordHarmony } from "../vowel-harmony.js";
import { matchesSyllable } from "./plan.js";

/** A sound rule that applied to the syllable beside the suffix, with the sound it changed, if it did. */
export interface AppliedSoundRule {
  readonly rule: SoundRule;
  readonly change?: { readonly segment: "nucleus" | "coda"; readonly before: string; readonly after: Phoneme };
}

export interface JoinedAffix {
  readonly affix: Affix;
  readonly form: AffixForm;
}

export interface JoinedSuffix extends JoinedAffix {
  readonly soundRules: readonly AppliedSoundRule[];
}

/** The first form that fits the root sound and syllable beside the affix. */
const formOf = (affix: Affix, neighbor: Phoneme, syllable: Syllable): AffixForm => affix.allomorphs?.find((form) =>
  (!form.neighbor || matchesPhoneme(neighbor, form.neighbor)) && (!form.syllable || matchesSyllable(form.syllable, syllable))) ?? affix;

function isHeavy({ nucleus: [{ sound }], coda }: Syllable, next: Syllable, { longVowels, rhoticVowels }: SyllableWeight): boolean {
  return longVowels.includes(sound) || coda.length + next.onset.length + Number(rhoticVowels.includes(sound)) >= 2;
}

/** Every vowel that a suffix can bring. They decide the vowel group of a word whose root has none. */
export function suffixVowels({ sounds, allomorphs = [], stressedNucleus, soundRules = [], openFinalNucleusReplacements = [] }: Affix): readonly string[] {
  return [
    ...[sounds, ...allomorphs.map((form) => form.sounds)].flatMap((form) => "consonants" in form ? [] : form.flatMap(({ nucleus }) => nucleus)),
    ...soundRules.map(({ replaceSound }) => replaceSound),
    ...openFinalNucleusReplacements.flatMap(({ replacements }) => replacements.map(([sound]) => sound)),
    ...(stressedNucleus === undefined ? [] : [stressedNucleus]),
  ];
}

function demoteMainStress(word: readonly Syllable[]): void {
  for (const syllable of word) if (syllable.stress === "ˈ") syllable.stress = "ˌ";
}

/** Stress the syllable before the suffix, or the one before that if the first is light. */
function attractStress(word: readonly Syllable[], suffixStart: number, rootStart: number, skipLight: SyllableWeight | undefined): void {
  const last = suffixStart - 1;
  const skips = skipLight && last > rootStart && word[last].stress !== "ˈ" && !isHeavy(word[last], word[suffixStart], skipLight);
  demoteMainStress(word);
  word[skips ? last - 1 : last].stress = "ˈ";
  if (!skips) return;
  // The root syllables beside the new main stress lose theirs: personal, not PER-SON-al.
  word[last].stress = undefined;
  if (last - 2 >= rootStart) word[last - 2].stress = undefined;
}

function moveStress(effect: StressEffect, word: readonly Syllable[], start: number, rootStart: number): void {
  switch (effect.kind) {
  case "none": return;
  case "secondary":
    word[start].stress = "ˌ";
    return;
  case "primary":
    demoteMainStress(word);
    word[start].stress = "ˈ";
    if (effect.clearBefore && start > 0) word[start - 1].stress = undefined;
    return;
  case "attract-preceding":
    attractStress(word, start, rootStart, effect.skipLight);
    return;
  case "pull-distant": {
    const main = word.findIndex(({ stress }) => stress === "ˈ");
    if (main >= 0 && start - main > effect.beyond) attractStress(word, start, rootStart, effect.weight);
  }
  }
}

export function createAffixJoiner(phonology: Phonology) {
  const phonemeOf = (sound: string): Phoneme => {
    const phoneme = phonology.phonemeBySound.get(sound);
    if (!phoneme) throw new Error(`An affix has /${sound}/, which phonology.phonemes does not list.`);
    return phoneme;
  };
  const voice = (syllables: readonly AffixSyllable[], harmony?: WordHarmony): Syllable[] => syllables.map(({ onset, nucleus, coda, stress }) => ({
    onset: onset.map(phonemeOf), nucleus: nucleus.map((sound) => phonemeOf(harmony?.match(sound) ?? sound)), coda: coda.map(phonemeOf),
    stress: stress && !phonology.stressless ? "ˌ" : undefined,
  }));

  function stressAffix({ stressEffect }: Affix, word: readonly Syllable[], start: number, rootStart: number): void {
    if (!phonology.stressless) moveStress(stressEffect, word, start, rootStart);
  }

  /** Change the sounds of the syllable before the suffix, where the result is legal. */
  function applySoundRules(rules: readonly SoundRule[], word: readonly Syllable[], harmony: WordHarmony): AppliedSoundRule[] {
    const syllable = word[word.length - 1];
    const before: Syllable | undefined = word.at(-2);
    // After a prefix that the root joins badly, as in *dis-hazity*, the root keeps its sounds.
    const keepsSounds = before !== undefined && isBannedJoin(phonology, before.coda, syllable.onset);
    return rules.flatMap((rule): AppliedSoundRule[] => {
      const segment = rule.target === "nucleus" ? "nucleus" : "coda";
      const phonemes = syllable[segment];
      const current: Phoneme | undefined = phonemes.at(-1);
      if (!current || !matchesPhoneme(current, rule.source)
        || !(rule.boundarySyllable?.some((condition) => matchesSyllable(condition, syllable)) ?? true)) return [];
      const sound = harmony.match(rule.replaceSound);
      if (sound === current.sound) return [{ rule }];
      const after = phonemeOf(sound);
      const changed = phonemes.with(-1, after);
      if (keepsSounds || (segment === "coda" && !isLegalCluster(phonology, "coda", changed, false))) return [];
      syllable[segment] = changed;
      return [{ rule, change: { segment, before: current.sound, after } }];
    });
  }

  return {
    joinPrefix(word: Syllable[], affix: Affix): JoinedAffix {
      const form = formOf(affix, word[0].onset[0] ?? word[0].nucleus[0], word[0]);
      if ("consonants" in form.sounds) word[0].onset.unshift(...form.sounds.consonants.map(phonemeOf));
      else {
        word.unshift(...voice(form.sounds));
        stressAffix(affix, word, 0, 0);
      }
      return { affix, form };
    },

    /** `rootStart` is where the part of the word begins that the suffix may stress. */
    joinSuffix(word: Syllable[], affix: Affix, rootStart: number, harmony: WordHarmony): JoinedSuffix {
      const last = word[word.length - 1];
      const neighbor = last.coda.at(-1) ?? last.nucleus[0];
      const form = formOf(affix, neighbor, last);
      const soundRules = applySoundRules(affix.soundRules ?? [], word, harmony);
      if ("consonants" in form.sounds) {
        last.coda.push(...form.sounds.consonants.map(phonemeOf));
        return { affix, form, soundRules };
      }
      const start = word.length;
      const stress = last.stress;
      word.push(...voice(form.sounds, harmony));
      stressAffix(affix, word, start, rootStart);
      if (last.stress === stress) return { affix, form, soundRules };
      // The suffix may sound different after the stress it moved: *documentary* ends like *binary*.
      const refit = formOf(affix, neighbor, last);
      if (refit !== form && !("consonants" in refit.sounds)) word.splice(start, word.length - start, ...voice(refit.sounds, harmony));
      return { affix, form: refit, soundRules };
    },

    applySoundRules,
    phonemeOf,
  };
}

export type AffixJoiner = ReturnType<typeof createAffixJoiner>;
