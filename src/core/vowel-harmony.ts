/** Vowel harmony: a root takes its vowels from one group, and its suffixes follow. */
import type { VowelHarmonyRules } from "../config/language.js";
import type { Syllable } from "../types.js";

/** One word's vowel group. The first grouped vowel it is shown decides, and nothing changes it after that. */
export class WordHarmony {
  private group: readonly string[] | undefined;

  constructor(private readonly rules: VowelHarmonyRules | undefined, syllables: readonly Syllable[] = []) {
    this.settle(syllables.map(({ nucleus }) => nucleus[0].sound));
  }

  private groupOf(sound: string): readonly string[] | undefined {
    return this.rules?.groups.find((sounds) => sounds.includes(sound));
  }

  settle(sounds: readonly string[]): this {
    for (const sound of sounds) this.group ??= this.groupOf(sound);
    return this;
  }

  /** A neutral vowel, in no group, fits every word. */
  fits(sound: string): boolean {
    return !this.group || this.group.includes(sound) || !this.groupOf(sound);
  }

  /** The vowel's counterpart in the word's group. */
  match(sound: string): string {
    const own = this.groupOf(sound);
    return own && this.group ? this.group[own.indexOf(sound)] : sound;
  }

  /** The group's first vowel, which tells two groups apart. */
  get key(): string {
    return this.group?.[0] ?? "";
  }

  clone(): WordHarmony {
    const copy = new WordHarmony(this.rules);
    copy.group = this.group;
    return copy;
  }
}
