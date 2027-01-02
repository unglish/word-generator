/** Rewrites the generator's broad IPA for Chimera, a speech synthesizer that knows narrower symbols. See docs/narrow-ipa.md. */
import type { Word } from "../types.js";
import { phonemes } from "../elements/phonemes.js";
import { renderPronunciation } from "../utils/pronunciation.js";

const SHARED = { r: "ɹ", "ɡ": "g", "i:": "i", "iː": "i" };
const PROFILES = {
  "chimera-english-v1": { ...SHARED, "əʊ": "oʊ", "ɜ": "ɝ" },
  // Chimera has no ɜ. "Uh" is the nearest vowel it knows that adds no "r". It can say əʊ as written.
  "chimera-british-v1": { ...SHARED, "ɜ": "ə" },
} satisfies Record<string, Readonly<Record<string, string>>>;

/** Whose sounds to write: American or British words. */
export type NarrowIpaProfile = keyof typeof PROFILES;

export function toNarrowSound(sound: string, profile: NarrowIpaProfile = "chimera-english-v1"): string {
  const sounds: Readonly<Partial<Record<string, string>>> = PROFILES[profile];
  return sounds[sound] ?? sound;
}

export const toNarrowPronunciation = ({ syllables }: Pick<Word, "syllables">, profile?: NarrowIpaProfile): string =>
  renderPronunciation(syllables, (sound) => toNarrowSound(sound, profile));

/** The longest sounds first, so that "əʊ" is not read as "ə" and "ʊ". */
const KNOWN_SOUNDS = [...new Set([...phonemes.map(({ sound }) => sound), ...Object.values(PROFILES).flatMap((sounds) => Object.entries(sounds).flat())])]
  .sort((a, b) => b.length - a.length);
const SOUND = new RegExp(KNOWN_SOUNDS.join("|"), "g");

/** The same for a pronunciation that is only text. */
export const toNarrowIpa = (ipa: string, profile?: NarrowIpaProfile): string =>
  ipa.trim() && ipa.normalize("NFC").replace(SOUND, (sound) => toNarrowSound(sound, profile));
