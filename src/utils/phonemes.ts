import type { Phoneme } from "../types.js";

/** Every listed feature has to match. An empty selector matches any sound. */
export interface PhonemeSelector {
  readonly sounds?: readonly string[];
  readonly manner?: readonly Phoneme["mannerOfArticulation"][];
  readonly place?: readonly Phoneme["placeOfArticulation"][];
  readonly voiced?: boolean;
}

export function matchesPhoneme(phoneme: Phoneme, { sounds, manner, place, voiced }: PhonemeSelector): boolean {
  return (sounds?.includes(phoneme.sound) ?? true)
    && (manner?.includes(phoneme.mannerOfArticulation) ?? true)
    && (place?.includes(phoneme.placeOfArticulation) ?? true)
    && (voiced === undefined || voiced === phoneme.voiced);
}

const OBSTRUENTS: readonly Phoneme["mannerOfArticulation"][] = ["stop", "fricative", "affricate", "sibilant"];

export const isObstruent = ({ mannerOfArticulation }: Phoneme): boolean => OBSTRUENTS.includes(mannerOfArticulation);

/** The phonemes' sounds, joined by `separator`. */
export function soundsOf(phonemes: readonly Phoneme[], separator = " "): string {
  if (phonemes.length === 1) return phonemes[0].sound;
  return phonemes.map(({ sound }) => sound).join(separator);
}

/** Whether these are exactly the sounds of `phonemes`, in order. */
export const hasSounds = (phonemes: readonly Phoneme[], sounds: readonly string[]): boolean =>
  phonemes.length === sounds.length && phonemes.every(({ sound }, i) => sound === sounds[i]);
