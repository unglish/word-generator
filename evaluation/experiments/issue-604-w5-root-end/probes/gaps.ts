// The three root-end gaps of the W5 inventory, as its analyze.ts and peek.ts define them, on one spelled root.
import type { RootSound } from "./common.ts";
export type Group = [string, number[]];
export const SHORT = new Set(["æ", "ɛ", "ɪ", "ʌ", "ʊ", "ɑ", "ɔ"]);
const BEFORE_K = new Set(["ɪ", "ɛ", "æ", "ʌ", "ɑ", "ɔ", "ʊ", "ə"]);
const DOUBLE: Record<string, string> = { f: "ff", s: "ss", l: "ll", z: "zz", k: "ck" };
const groupIs = (sounds: RootSound[], g: Group, s: string) => g[1].length === 1 && sounds[g[1][0]]?.s === s;

/** One-syllable root, one short vowel, one coda sound in /f s l z k/: that sound, or null. */
export function fslzkSite(sounds: RootSound[]): string | null {
  if (sounds.some((x) => x.syl !== 0)) return null;
  const nuc = sounds.filter((x) => x.slot === "nucleus"), coda = sounds.filter((x) => x.slot === "coda");
  if (nuc.length !== 1 || !SHORT.has(nuc[0].s) || coda.length !== 1 || !DOUBLE[coda[0].s]) return null;
  return coda[0].s;
}
/** The root ends in coda /k s/. */
export const ksSite = (sounds: RootSound[]) => { const k = sounds.length - 2; return k >= 0 && sounds[k].s === "k" && sounds[k + 1].s === "s" && sounds[k].slot === "coda"; };
/** /g z/ before a nucleus, each site's index. */
export const gzSites = (sounds: RootSound[]) => sounds.flatMap((x, i) => x.s === "g" && sounds[i + 1]?.s === "z" && sounds[i + 2]?.slot === "nucleus" ? [i] : []);
/** A root whose spelling could end in c, cs or cse for /k/: last sound /k/, or /k s/. */
export const finalKSite = (sounds: RootSound[]) => sounds.at(-1)?.s === "k" || ksSite(sounds);
/** Any site of the three gaps. */
export const anySite = (sounds: RootSound[]) => !!fslzkSite(sounds) || finalKSite(sounds) || gzSites(sounds).length > 0;

export interface GapResult {
  fslzk?: { sound: string; doubled: boolean; last: string };
  /** Root ends in a c for /k/ (c, cs, cse) outside -ic/-ac and not before a suffix starting t a o u. */
  rootFinalC: boolean;
  ksX?: boolean;
  gz?: { n: number; x: number };
}
export function gapsOf(sounds: RootSound[], groups: Group[], following: string | null = null): GapResult {
  const root = groups.map((g) => g[0]).join("");
  const out: GapResult = { rootFinalC: false };
  const s = fslzkSite(sounds);
  if (s) { const last = groups.at(-1)!; if (groupIs(sounds, last, s)) out.fslzk = { sound: s, doubled: last[0] === DOUBLE[s], last: last[0] }; }
  if (ksSite(sounds)) out.ksX = /x(e)?$/.test(root);
  const gz = gzSites(sounds);
  if (gz.length) {
    let x = 0;
    for (const i of gz) if (/x/.test(groups.filter((g) => g[1].includes(i) || g[1].includes(i + 1)).map((g) => g[0]).join(""))) x++;
    out.gz = { n: gz.length, x };
  }
  // hard-c root-final test (analyze.ts `hard-c:root-final-c`).
  const n = groups.length; let gi = -1;
  for (let i = n - 1; i >= Math.max(0, n - 2); i--) {
    const g = groups[i];
    if (groupIs(sounds, g, "k") && g[0] === "c") { const rest = groups.slice(i + 1).map((x) => x[0]).join(""); if (["", "s", "se"].includes(rest)) gi = i; }
  }
  if (gi >= 0) {
    const rest = groups.slice(gi + 1).map((x) => x[0]).join("");
    const before = rest === "" && following !== null && /^[taou]/.test(following);
    const prev = groups[gi - 1];
    const ic = !!prev && /^[ia]$/.test(prev[0]) && BEFORE_K.has(sounds[prev[1][0]]?.s ?? "");
    out.rootFinalC = !before && !ic;
  }
  return out;
}

/** Tally of gap results over many roots. */
export class GapTally {
  roots = 0; fslzk = { n: 0, d: 0, by: {} as Record<string, Record<string, number>> };
  finalK = { n: 0, c: 0 }; rootFinalC = 0; ks = { n: 0, x: 0 }; gz = { n: 0, x: 0 };
  add(r: GapResult) {
    this.roots++;
    if (r.fslzk) {
      this.fslzk.n++; if (r.fslzk.doubled) this.fslzk.d++;
      const m = (this.fslzk.by[r.fslzk.sound] ??= {}); m[r.fslzk.last] = (m[r.fslzk.last] ?? 0) + 1;
      if (r.fslzk.sound === "k") { this.finalK.n++; if (r.fslzk.last === "c") this.finalK.c++; }
    }
    if (r.rootFinalC) this.rootFinalC++;
    if (r.ksX !== undefined) { this.ks.n++; if (r.ksX) this.ks.x++; }
    if (r.gz) { this.gz.n += r.gz.n; this.gz.x += r.gz.x; }
  }
  row() {
    const pct = (a: number, b: number) => b ? `${(100 * a / b).toFixed(1)}% (${a}/${b})` : "–";
    return { doubled: pct(this.fslzk.d, this.fslzk.n), finalKc: `${this.finalK.c} of ${this.finalK.n}`, rootFinalC: `${this.rootFinalC}`, ksX: pct(this.ks.x, this.ks.n), gzX: pct(this.gz.x, this.gz.n) };
  }
}
