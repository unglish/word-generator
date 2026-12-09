/**
 * What the fitted writers (#604 W4) share: the phone order the seam expects,
 * the base spelling they append to, and the grapheme selections they trace.
 */
import type { Syllable } from "../../types.js";
import { BaseSpelling, type SpellingPhone } from "../base-spelling.js";
import type { TraceCollector } from "../trace.js";
import type { WrittenRoot } from "./registry.js";

const SEGMENTS = ["onset", "nucleus", "coda"] as const;

/** The letter groups a choice was drawn from, with their weights, and the roll that picked one. */
export interface FittedDraw {
  readonly weights: ReadonlyArray<readonly [string, number]>;
  readonly roll: number;
}

/** One phone per sound, syllable by syllable in onset, nucleus, coda order, with `id` equal to its index. */
export function spellingPhones(syllables: readonly Syllable[]): SpellingPhone[] {
  const phones: SpellingPhone[] = [];
  syllables.forEach((syllable, syllableIndex) => {
    for (const segment of SEGMENTS) {
      syllable[segment].forEach((phoneme, segmentIndex) => {
        phones.push({ id: phones.length, part: "root", syllableIndex, segment, segmentIndex, soundAtSpelling: phoneme.sound });
      });
    }
  });
  return phones;
}

/** A root's base spelling, built one letter group at a time in phone order. */
export interface FittedSpelling {
  readonly phones: readonly SpellingPhone[];
  /**
   * Give `letters` to `phone`. A group that spells two sounds names the
   * second phone, which gets an empty unit.
   */
  append(phone: SpellingPhone, letters: string, draw: FittedDraw, second?: SpellingPhone): void;
  finish(): WrittenRoot;
}

export function startFittedSpelling(syllables: readonly Syllable[], trace?: TraceCollector): FittedSpelling {
  const phones = spellingPhones(syllables);
  const spelling = new BaseSpelling(phones, !!trace);
  const parts = syllables.map(() => "");
  const unit = (phone: SpellingPhone, letters: string, { weights, roll }: FittedDraw) => {
    spelling.appendChoice(phone.id, letters, letters);
    parts[phone.syllableIndex] += letters;
    if (!trace) return;
    const candidates = weights.map(([form]) => form);
    trace.recordGraphemeSelection({
      index: phone.id, phoneme: phone.soundAtSpelling, position: phone.segment, syllableIndex: phone.syllableIndex,
      candidates, afterCondition: [...candidates], afterPosition: [...candidates],
      weights: weights.map(([form, weight]) => [form, weight]),
      roll, selected: letters, emitted: letters, doubled: false,
    });
  };
  return {
    phones,
    append(phone, letters, draw, second) {
      unit(phone, letters, draw);
      if (second) unit(second, "", { weights: [], roll: 0 });
    },
    finish: () => ({ written: { clean: parts.join(""), hyphenated: parts.join("&shy;") }, spelling }),
  };
}
