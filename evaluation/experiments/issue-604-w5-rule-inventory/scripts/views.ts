// Common view of a spelled root for the W5 detectors: sounds, letter groups and the word around them.
// The same shape is built for `legacy` and the fitted writer (from collect.ts output) and for dictionary
// roots (from the writer alignment's aligned.jsonl).
import { readFileSync } from "node:fs";

export interface Sound { s: string; syl: number; slot: "onset" | "nucleus" | "coda"; stress: string }
/** Letters and the phone ids (indices into sounds) they spell. A legacy group after a rewrite can own several. */
export type Group = [string, number[]];
export interface View {
  id: string;            // seed, or the dictionary spelling
  order: number;         // seed order / alphabetical order, for examples
  source: "legacy" | "other" | "dict";
  sounds: Sound[];
  groups: Group[];
  root: string;          // root letters as the writer (and, for legacy, its pipeline stages) left them
  final: string;         // the finished word
  affixed: boolean;
  prefix?: string | null;
  suffix?: string | null;   // planned suffix (its base written form)
  parts?: string[];         // finished parts: [prefix], root after the join, [suffix]
  joinedRoot?: string;
  steps?: string[];         // steps after the writer that fired
  soundOnly?: string[];
  events?: Record<string, number>; // legacy only: named edits and repairs in the selected attempt
  lost?: number[];          // phone ids with no letters
  pron?: string;
}

export const VOWEL_SOUNDS = new Set(["i:", "ɪ", "eɪ", "ɛ", "æ", "ɑ", "ɔ", "əʊ", "ʊ", "u", "ʌ", "ə", "ɚ", "ɜ", "aɪ", "aʊ", "ɔɪ", "ɛə", "ɪə", "ʊə", "oʊ", "ɒ"]);
export const isVowelSound = (s: string) => VOWEL_SOUNDS.has(s);
export const LONG = new Set(["eɪ", "aɪ", "i:", "əʊ", "u"]);
export const SHORT = new Set(["æ", "ɛ", "ɪ", "ʌ", "ʊ", "ɑ", "ɔ"]);
export const CHECKED = new Set(["æ", "ɛ", "ɪ", "ʌ"]);

export function loadFixed(path: string): { legacy: View[]; other: View[]; rows: any[] } {
  const rows = readFileSync(path, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.error);
  const legacy: View[] = [], other: View[] = [];
  rows.forEach((r, i) => {
    const common = { id: String(r.seed), order: i, sounds: r.sounds, affixed: r.affixed, prefix: r.prefix, suffix: r.suffix, pron: r.pron };
    const L = r.legacy;
    legacy.push({ ...common, source: "legacy", groups: L.groups, root: L.root, final: L.final, parts: L.parts, joinedRoot: L.joinedRoot, steps: L.steps, soundOnly: L.soundOnly, events: L.events, lost: L.lost });
    const T = r.other;
    if (!T.error) other.push({ ...common, source: "other", groups: T.groups, root: T.root, final: T.final, parts: T.parts, joinedRoot: T.joinedRoot, steps: T.steps, soundOnly: T.soundOnly, lost: T.lost });
  });
  return { legacy, other, rows };
}

export function loadDict(path: string): View[] {
  const out: View[] = [];
  const lines = readFileSync(path, "utf8").trim().split("\n");
  lines.forEach((line, i) => {
    const r = JSON.parse(line);
    const sounds: Sound[] = [];
    const groups: Group[] = [];
    for (const p of r.pairs) {
      const ids: number[] = [];
      for (const s of p.sounds) { ids.push(sounds.length); sounds.push({ s: s.sound, syl: s.syllable, slot: s.slot, stress: s.stress }); }
      groups.push([p.letters, ids]);
    }
    // Swaps (a group whose sounds run in the other order, as le for /ə l/) keep the aligner's order of sounds.
    out.push({ id: r.spelling, order: i, source: "dict", sounds, groups, root: r.spelling, final: r.spelling, affixed: false });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Helpers on a view
// ---------------------------------------------------------------------------
/** Start offset of each group in the root. */
export function offsets(v: View): number[] {
  const o: number[] = []; let n = 0;
  for (const [l] of v.groups) { o.push(n); n += l.length; }
  return o;
}
export const soundsOfGroup = (v: View, g: Group) => g[1].map((i) => v.sounds[i]);
export const groupIs = (v: View, g: Group, sound: string) => g[1].length === 1 && v.sounds[g[1][0]]?.s === sound;
/** Group index that owns letter offset `at` of the root. */
export function groupAt(v: View, at: number): number {
  let n = 0;
  for (let i = 0; i < v.groups.length; i++) { n += v.groups[i][0].length; if (at < n) return i; }
  return -1;
}
/** Syllable of a group: the syllable of its first phone. */
export const sylOf = (v: View, g: Group) => (g[1].length ? v.sounds[g[1][0]].syl : -1);
/** Letters of the root per syllable, by the syllable of each group's first phone. */
export function syllableLetters(v: View): string[] {
  const n = Math.max(...v.sounds.map((s) => s.syl)) + 1;
  const parts = Array.from({ length: n }, () => "");
  let last = 0;
  for (const g of v.groups) { const s = g[1].length ? sylOf(v, g) : last; parts[s] += g[0]; last = s; }
  return parts;
}
export const lastSyl = (v: View) => Math.max(...v.sounds.map((s) => s.syl));
export const sylSounds = (v: View, syl: number) => v.sounds.filter((s) => s.syl === syl);
/** The suffix as written after the join (empty when bare). */
export const suffixWritten = (v: View) => (v.affixed && v.suffix ? (v.parts?.at(-1) ?? "") : "");
export const prefixWritten = (v: View) => (v.affixed && v.prefix ? (v.parts?.[0] ?? "") : "");
export function describe(v: View): string {
  const g = v.groups.map(([l, ids]) => `${l}=${ids.map((i) => v.sounds[i]?.s).join("+") || "∅"}`).join(" ");
  const shown = v.source === "dict" ? v.root : (v.parts ? v.parts.join("·") : v.final);
  const sounds = v.pron ? `/${v.pron}/` : "";
  return `${v.source === "dict" ? "" : v.id + " · "}**${shown}** ${sounds} · root ${g}`;
}
