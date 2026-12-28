/** Vowel harmony: a root takes its vowels from one group, and its suffixes follow. */
import type { VowelHarmonyRules } from "../config/language.js";
import type { Syllable } from "../types.js";

export interface VowelHarmony {
  readonly groups: readonly (readonly string[])[];
  /** Each vowel's group and its place there. A neutral vowel has no entry. */
  readonly places: ReadonlyMap<string, { readonly group: number; readonly index: number }>;
}

/** The index of a group, or undefined while every vowel so far is neutral. */
export type HarmonyGroup = number | undefined;

export function buildVowelHarmony(rules: VowelHarmonyRules | undefined): VowelHarmony | undefined {
  if (!rules) return undefined;
  const { groups } = rules;
  return {
    groups,
    places: new Map(groups.flatMap((sounds, group) => sounds.map((sound, index) => [sound, { group, index }] as const))),
  };
}

/** The group of the first vowel that has one. */
export function harmonyGroup(harmony: VowelHarmony | undefined, syllables: Iterable<Syllable>): HarmonyGroup {
  if (!harmony) return undefined;
  for (const { nucleus } of syllables) {
    for (const { sound } of nucleus) {
      const place = harmony.places.get(sound);
      if (place) return place.group;
    }
  }
  return undefined;
}

/** Whether these vowels all come from one group, apart from neutral ones. */
export function shareGroup({ places }: VowelHarmony, sounds: readonly string[]): boolean {
  return new Set(sounds.flatMap((sound) => places.get(sound)?.group ?? [])).size <= 1;
}

export function fitsHarmony(harmony: VowelHarmony | undefined, group: HarmonyGroup, sound: string): boolean {
  const place = harmony?.places.get(sound);
  return !place || group === undefined || place.group === group;
}

/** One word's group. The first grouped vowel it is shown decides, and nothing changes it after that. */
export class WordHarmony {
  private group: HarmonyGroup;

  constructor(private readonly harmony: VowelHarmony | undefined, root: Iterable<Syllable>) {
    this.group = harmonyGroup(harmony, root);
  }

  /** Whether vowels now have a group to match. */
  get follows(): boolean {
    return this.group !== undefined;
  }

  settle(sounds: Iterable<string>): void {
    if (!this.harmony || this.group !== undefined) return;
    for (const sound of sounds) this.group ??= this.harmony.places.get(sound)?.group;
  }

  fits(sound: string): boolean {
    return fitsHarmony(this.harmony, this.group, sound);
  }

  /** The vowel's counterpart in the word's group. A neutral vowel stays as it is. */
  match(sound: string): string {
    const place = this.harmony?.places.get(sound);
    return !place || this.group === undefined ? sound : this.harmony!.groups[this.group][place.index];
  }
}
