import type { Phrase, Plan } from "../vocal/chimera/wasm/types.ts";
import { composeSolemnDedication, dedicationWordSizes, type DedicationConfig } from "./dedication.ts";
import type { KaraokeTrack, KaraokeNote, KaraokeLine } from "./karaoke.ts";

// The display uses the sender's spelling and punctuation. The voice planner
// normalizes both, and may skip a symbol or expand a number into several words.
export function greetingTrack(
  config: DedicationConfig,
  phrases: readonly Phrase[],
  plan: Plan,
  plannedCounts: (ipa: string[]) => number[],
): KaraokeTrack {
  const lines = greetingLines(composeSolemnDedication(config));
  const counts = plannedCounts(phrases.flatMap((p) => p.segments.map((s) => s.ipa)));
  let source = 0;
  let cursor = 0;
  const times = dedicationWordSizes(config, phrases).map((size) => {
    const first = plan.segments[cursor];
    for (let i = 0; i < size; i++) cursor += counts[source++];
    const last = plan.segments[cursor - 1];
    return { startSec: first?.t0 ?? plan.end, endSec: last?.t1 ?? plan.end };
  });
  const notes: KaraokeNote[] = [];
  if (!times.length) return { lines, notes };
  const printedCount = lines.reduce((count, line) => count + line.words.length, 0);
  const scale = times.length / Math.max(1, printedCount);
  let index = 0;
  // Interpolate only when the printed and spoken word counts disagree.
  lines.forEach((line, lineIndex) => {
    for (let i = 0; i < line.words.length; i++) {
      const start = Math.min(times.length - 1, Math.round(index * scale));
      const end = Math.max(start, Math.round(++index * scale) - 1);
      notes.push({ startSec: times[start].startSec, endSec: times[end].endSec, lineIndex });
    }
  });
  return { lines, notes };
}

export function greetingLines({
  body,
  signature,
}: ReturnType<typeof composeSolemnDedication>): KaraokeLine[] {
  const lines: KaraokeLine[] = [];
  let index = 0;
  for (const paragraph of [body, signature].join("\n").split("\n")) {
    // Keep symbols with a neighbour so the ball never waits for an unspoken emoji.
    const words: string[] = [];
    let prefix = "";
    for (const token of paragraph.match(/\S+/gu) ?? []) {
      if (/[\p{L}\p{N}]/u.test(token)) {
        words.push(prefix + token);
        prefix = "";
      } else if (words.length) words[words.length - 1] += " " + token;
      else prefix += token + " ";
    }
    if (prefix) words.push(prefix.trim());
    let row: KaraokeLine["words"][number][] = [];
    let length = 0;
    for (const [i, written] of words.entries()) {
      const prev = words[i - 1] ?? "";
      const finish = /[.!?…]$/u.test(written) || i === words.length - 1;
      if (
        !row.length ||
        /[.!?…]$/u.test(prev) ||
        (prev.endsWith(",") && length > 11 && paragraph !== signature) ||
        length + written.length > (finish ? 34 : 26) ||
        row.length >= (finish ? 8 : 6)
      ) {
        row = [];
        lines.push({ words: row, refrain: false });
        length = 0;
      }
      row.push({ written, syllables: [{ text: written, noteIndex: index++ }] });
      length += written.length + 1;
    }
  }
  return lines;
}
