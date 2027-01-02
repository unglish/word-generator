import type { Syllable } from "../types.js";

/** A word's IPA: a stress mark or a dot before each syllable, and a raised h after a puff of air. */
export function renderPronunciation(syllables: readonly Syllable[], write: (sound: string) => string = (sound) => sound): string {
  return syllables.map(({ onset, nucleus, coda, stress }, i) => {
    // A word's only syllable shows no main stress.
    const mark = stress === "ˌ" || (stress && syllables.length > 1) ? stress : i > 0 ? "." : "";
    return mark + [...onset, ...nucleus, ...coda].map(({ sound, aspirated }) => write(sound) + (aspirated ? "ʰ" : "")).join("");
  }).join("");
}
