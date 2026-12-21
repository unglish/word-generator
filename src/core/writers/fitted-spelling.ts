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
  for (let syllableIndex = 0; syllableIndex < syllables.length; syllableIndex++) {
    const syllable = syllables[syllableIndex];
    for (let si = 0; si < 3; si++) {
      const segment = SEGMENTS[si];
      const list = syllable[segment];
      for (let segmentIndex = 0; segmentIndex < list.length; segmentIndex++) {
        phones.push({
          id: phones.length,
          part: "root",
          syllableIndex,
          segment,
          segmentIndex,
          soundAtSpelling: list[segmentIndex].sound,
        });
      }
    }
  }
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
  const parts = new Array<string>(syllables.length);
  for (let i = 0; i < parts.length; i++) parts[i] = "";
  const unit = (phone: SpellingPhone, letters: string, { weights, roll }: FittedDraw) => {
    spelling.appendChoice(phone.id, letters, letters);
    parts[phone.syllableIndex] += letters;
    if (!trace) return;
    const count = weights.length;
    const candidates = new Array<string>(count);
    const afterCondition = new Array<string>(count);
    const afterPosition = new Array<string>(count);
    const traceWeights = new Array<[string, number]>(count);
    for (let i = 0; i < count; i++) {
      const entry = weights[i];
      const form = entry[0];
      candidates[i] = form;
      afterCondition[i] = form;
      afterPosition[i] = form;
      traceWeights[i] = [form, entry[1]];
    }
    trace.recordGraphemeSelection({
      index: phone.id, phoneme: phone.soundAtSpelling, position: phone.segment, syllableIndex: phone.syllableIndex,
      candidates, afterCondition, afterPosition,
      weights: traceWeights,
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
