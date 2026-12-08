/**
 * WX2 (#604): what the existing `reading` data can say about a whole spelling.
 *
 * The data is a certificate per (sound, letter group) in the hand-set
 * grapheme inventory (`src/elements/graphemes/reading.ts`), plus the doubled
 * forms in `doubling.ts`. It cannot read: it has no sounds for a letter group
 * it was not told about. The closest it comes is to check a spelling against
 * its intended sounds: split the spelling into inventory units, one per sound,
 * and ask whether every unit's reading obligation holds where it stands.
 *
 * Unit verdicts:
 *  - `ok`: `single-phone`; `following-letter` with the next letter allowed;
 *    `open-vowel-or-split-marker` before a vowel letter, at the end of the
 *    word, or before one consonant letter and a final `e` (approximated from
 *    letters, since the checker has no syllables).
 *  - `context`: a `following-letter` or open-vowel obligation fails.
 *  - `unsupported`: `unsupported-construction` (lexical, coalescence, marker,
 *    suffix, rhotic).
 *  - `uncertified`: the inventory has the unit but no reading for it.
 *  - `absent`: no inventory unit spells this sound with these letters. Such a
 *    unit gets a stand-in so the split can continue.
 * A word-final silent `e` after a consonant letter is allowed as a free unit,
 * because the legacy writer adds it by rule rather than through the inventory.
 *
 * Score: the split with the fewest units that are not `ok`.
 */
import { englishDoublingRealizations } from "../../../src/elements/graphemes/doubling.js";
import { graphemes } from "../../../src/elements/graphemes/index.js";
import type { GraphemeReading } from "../../../src/types.js";

export type UnitVerdict = "ok" | "context" | "unsupported" | "uncertified" | "absent";

const VOWEL_LETTERS = new Set("aeiouy");

function buildTable(): Map<string, Map<string, GraphemeReading | null>> {
  const table = new Map<string, Map<string, GraphemeReading | null>>();
  const add = (sound: string, form: string, reading: GraphemeReading | undefined) => {
    if (!table.has(sound)) table.set(sound, new Map());
    const forms = table.get(sound)!;
    const prior = forms.get(form);
    // Several inventory entries can share a form; keep the most permissive certificate.
    if (prior === undefined || prior === null || (reading && rank(reading) < rank(prior))) forms.set(form, reading ?? null);
  };
  for (const grapheme of graphemes) add(grapheme.phoneme, grapheme.form.toLowerCase(), grapheme.reading);
  for (const doubling of englishDoublingRealizations) add(doubling.phoneme, doubling.to, doubling.reading);
  return table;
}

const rank = (reading: GraphemeReading) =>
  reading.kind === "single-phone" ? 0 : reading.kind === "following-letter" ? 1 : reading.kind === "open-vowel-or-split-marker" ? 2 : 3;

const TABLE = buildTable();

function verdict(reading: GraphemeReading | null, word: string, j: number): UnitVerdict {
  if (reading === null) return "uncertified";
  switch (reading.kind) {
    case "single-phone": return "ok";
    case "unsupported-construction": return "unsupported";
    case "following-letter": {
      const next = word[j] ?? "";
      if (reading.require && !reading.require.includes(next)) return "context";
      if (reading.forbid?.includes(next)) return "context";
      return "ok";
    }
    case "open-vowel-or-split-marker": {
      const next = word[j];
      if (next === undefined || VOWEL_LETTERS.has(next)) return "ok";
      if (word.length === j + 2 && word[j + 1] === "e" && !VOWEL_LETTERS.has(next)) return "ok";
      return "context";
    }
  }
}

export interface InventoryCheck {
  /** Units of the best split. `null` sounds mark a free silent e. */
  units: Array<{ letters: string; sound: string | null; verdict: UnitVerdict }>;
  bad: number;
}

/** Split `word` into one inventory unit per intended sound, minimising units that are not `ok`. */
export function checkWithInventory(word: string, intended: readonly string[]): InventoryCheck {
  const n = word.length;
  const m = intended.length;
  const cost = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity));
  const from = Array.from({ length: n + 1 }, () => new Array<{ i: number; k: number; verdict: UnitVerdict; sound: string | null } | null>(m + 1).fill(null));
  cost[0][0] = 0;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k <= m; k++) {
      if (cost[i][k] === Infinity) continue;
      // Final silent e after a consonant letter.
      if (k === m && i === n - 1 && word[i] === "e" && i > 0 && !VOWEL_LETTERS.has(word[i - 1]) && cost[i][k] < cost[n][m]) {
        cost[n][m] = cost[i][k];
        from[n][m] = { i, k, verdict: "ok", sound: null };
      }
      if (k === m) continue;
      const sound = intended[k];
      const forms = TABLE.get(sound);
      for (let l = 1; l <= 4 && i + l <= n; l++) {
        const letters = word.slice(i, i + l);
        const reading = forms?.get(letters);
        // An absent unit covers one letter only, so a split exists whenever letters ≥ sounds.
        if (reading === undefined && l > 1) continue;
        const unit: UnitVerdict = reading === undefined ? "absent" : verdict(reading, word, i + l);
        const next = cost[i][k] + (unit === "ok" ? 0 : 1);
        if (next < cost[i + l][k + 1]) {
          cost[i + l][k + 1] = next;
          from[i + l][k + 1] = { i, k, verdict: unit, sound };
        }
      }
    }
  }
  const units: InventoryCheck["units"] = [];
  for (let i = n, k = m; i > 0;) {
    const step = from[i][k];
    if (!step) return { units: [{ letters: word, sound: intended.join(" "), verdict: "absent" }], bad: Math.max(m, n) };
    units.unshift({ letters: word.slice(step.i, i), sound: step.sound, verdict: step.verdict });
    i = step.i; k = step.k;
  }
  return { units, bad: cost[n][m] };
}
