// Uncommitted probe for #604 W2: decompose the difference from W0. Run from the repo root:
//   node --import tsx evaluation/corpus/probe-w0.ts CMU PHASE1 OUT
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { englishConfig } from "../../src/config/english.js";
import { createGenerator } from "../../src/index.js";
import { createSeededRng } from "../../src/utils/random.js";
import type { Phoneme, Syllable } from "../../src/types.js";
import { readSpellings } from "../quality/uci/reference.js";
import { createRootSpeller } from "./real-word-writer.js";
import { BUCKETS, hasReducedVowel, rates, rootSyllables, scoreRealWords, trigramReference, writerSeed, type Measure, type ScoringTarget } from "./real-word-score.js";
import { loadAuditedPopulation } from "./syllabified-population.js";
import { inferSyllables, onsetInventories } from "./syllabified-reference.js";
import { cmuLegacyEnglishAdapter, mapReferenceTokens } from "./variety-adapter.js";

const [source, phaseOne, out] = process.argv.slice(2);
const root = process.cwd();
const lines: string[] = [];
const log = (s: string) => { lines.push(s); console.log(s); };
const ordinary = await readSpellings();
const ordSet = new Set(ordinary);
const reference = trigramReference(ordinary);
const phonemes = new Map<string, Phoneme>();
for (const p of englishConfig.phonemes) if (!phonemes.has(p.sound)) phonemes.set(p.sound, p);

// ---- W0 port (verbatim logic from archive/issue-604-writer-decomposition spell-dictionary.ts)
const V: Record<string, string> = { AA: "ɑ", AE: "æ", AO: "ɔ", AW: "aʊ", AY: "aɪ", EH: "ɛ", ER: "ɚ", EY: "eɪ", IH: "ɪ", IY: "i:", OW: "əʊ", OY: "ɔɪ", UH: "ʊ", UW: "u" };
const C: Record<string, string> = { B: "b", CH: "tʃ", D: "d", DH: "ð", F: "f", G: "g", HH: "h", JH: "dʒ", K: "k", L: "l", M: "m", N: "n", NG: "ŋ", P: "p", R: "r", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ" };
const pron = new Map<string, string[]>();
for (const line of readFileSync(source, "utf8").split("\n")) {
  const [head, ...toks] = line.split("#")[0].trim().split(/\s+/);
  if (!head || head.includes("(") || !ordSet.has(head) || pron.has(head)) continue;
  pron.set(head, toks);
}
const inflected = (w: string) => {
  const stems: string[] = [];
  for (const suf of ["s", "es", "ed", "d", "ing", "er", "est", "ly", "ers", "ings"]) if (w.endsWith(suf) && w.length > suf.length + 1) {
    const s = w.slice(0, -suf.length); stems.push(s, s + "e"); if (s.at(-1) === s.at(-2)) stems.push(s.slice(0, -1)); if (s.endsWith("i")) stems.push(s.slice(0, -1) + "y");
  }
  return stems.some((s) => s !== w && pron.has(s));
};
type Tok = { sound: string; vowel: boolean; stress?: "ˈ" | "ˌ" };
const toToks = (arpa: string[]): Tok[] | null => { const o: Tok[] = []; for (const a of arpa) { const m = /^([A-Z]+)([012])?$/.exec(a); if (!m) return null; const [, b, s] = m; if (s !== undefined) { const sound = b === "AH" ? (s === "0" ? "ə" : "ʌ") : V[b]; if (!sound) return null; o.push({ sound, vowel: true, stress: s === "1" ? "ˈ" : s === "2" ? "ˌ" : undefined }); } else { if (!C[b]) return null; o.push({ sound: C[b], vowel: false }); } } return o; };
const initial = new Map<string, number>();
for (const [, arpa] of pron) { const t = toToks(arpa); if (!t) continue; const i = t.findIndex((x) => x.vowel); if (i > 0) { const k = t.slice(0, i).map((x) => x.sound).join(" "); initial.set(k, (initial.get(k) ?? 0) + 1); } }
const licensed = new Set([...initial].filter(([, n]) => n >= 3).map(([k]) => k)); licensed.add("");
type Syl = { onset: string[]; nucleus: string[]; coda: string[]; stress?: "ˈ" | "ˌ" };
const syllabify = (t: Tok[]): Syl[] | null => {
  const vi = t.map((x, i) => (x.vowel ? i : -1)).filter((i) => i >= 0); if (!vi.length) return null;
  const syls: Syl[] = vi.map((i) => ({ onset: [], nucleus: [t[i].sound], coda: [], stress: t[i].stress }));
  syls[0].onset = t.slice(0, vi[0]).map((x) => x.sound); syls.at(-1)!.coda = t.slice(vi.at(-1)! + 1).map((x) => x.sound);
  for (let k = 0; k + 1 < vi.length; k++) { const run = t.slice(vi[k] + 1, vi[k + 1]).map((x) => x.sound); let cut = 0; while (!licensed.has(run.slice(cut).join(" "))) cut++; syls[k].coda = run.slice(0, cut); syls[k + 1].onset = run.slice(cut); }
  if (syls.length === 1) syls[0].stress = "ˈ"; // generator monosyllables are all primary (checked on main)
  return syls;
};
const toSyllables = (s: Syl[]): Syllable[] => s.map((y) => ({ onset: y.onset.map((x) => phonemes.get(x)!), nucleus: y.nucleus.map((x) => phonemes.get(x)!), coda: y.coda.map((x) => phonemes.get(x)!), ...(y.stress ? { stress: y.stress } : {}) }));
const key = (s: Syllable[]) => s.map((y) => (y.stress ?? "") + [...y.onset, ...y.nucleus, ...y.coda].map((p) => p.sound).join(" ")).join(".");
const flat = (s: Syllable[]) => s.map((y) => (y.stress ?? "") + "|" + [...y.onset, ...y.nucleus, ...y.coda].map((p) => p.sound).join(" ")).join(" ");

// ---- generated repertoire, as W0
const gen = createGenerator(englishConfig);
const onsets = new Set<string>(), codas = new Set<string>(), rimes = new Set<string>();
for (let seed = 9100000; seed < 9140000; seed++) {
  const w: any = gen.generateWord({ seed, morphology: false });
  for (const y of w.lexical.root) { onsets.add(y.onset.map((p: any) => p.sound).join(" ")); codas.add(y.coda.map((p: any) => p.sound).join(" ")); rimes.add(y.nucleus.map((p: any) => p.sound).join(" ") + "|" + y.coda.map((p: any) => p.sound).join(" ")); }
}
const inRepertoire = (s: Syl[]) => s.every((y) => onsets.has(y.onset.join(" ")) && codas.has(y.coda.join(" ")) && rimes.has(y.nucleus.join(" ") + "|" + y.coda.join(" ")));

type T = ScoringTarget & { syllables: Syllable[] };
const target = (spelling: string, syllables: Syllable[]): T => ({ spelling, syllableCount: syllables.length, reducedVowel: hasReducedVowel(syllables), syllables });
const keptW0: T[] = [], repW0: T[] = [];
for (const [word, arpa] of pron) {
  if (inflected(word)) continue;
  const t = toToks(arpa); const s = t && syllabify(t); if (!s) continue;
  keptW0.push(target(word, toSyllables(s)));
  if (inRepertoire(s)) repW0.push(target(word, toSyllables(s)));
}

// ---- audited roots, tool syllables vs W0 syllables on the same tokens
const population = await loadAuditedPopulation({ source, phaseOne, audit: join(root, "evaluation/corpus/root-coda-exclusions.json"), projection: join(root, "data/cmu/phoneme-normalization.json") });
const mapped = population.roots.map(({ source: s }) => ({ s, phones: mapReferenceTokens(s.tokens, cmuLegacyEnglishAdapter) }));
const inventories = onsetInventories([], mapped.map((r) => r.phones), () => false);
const toolArm: T[] = [], w0SylArm: T[] = [];
let sameSplit = 0, poly = 0, sameSounds = 0;
const splitDiffByBucket: Record<string, [number, number]> = {};
for (const { s, phones } of mapped) {
  const a = rootSyllables(phones, inferSyllables(phones, "audited-min3", inventories), (x) => phonemes.get(x));
  const t = toToks(s.tokens); const w = t && syllabify(t);
  if (a.status !== "mapped" || !w) throw new Error("unmapped " + s.spelling);
  const ws = toSyllables(w);
  toolArm.push(target(s.spelling, a.syllables)); w0SylArm.push(target(s.spelling, ws));
  if (flat(a.syllables).replace(/\|/g, "").replace(/ /g, "") === flat(ws).replace(/\|/g, "").replace(/ /g, "")) sameSounds++;
  if (a.syllables.length > 1) { poly++; const b = a.syllables.length >= 4 ? "4+" : String(a.syllables.length); const c = (splitDiffByBucket[b] ??= [0, 0]); c[1]++; if (key(a.syllables) === key(ws)) { sameSplit++; c[0]++; } }
}
log(`ROOTS ${toolArm.length} sameSoundsAndStress ${sameSounds} polySameSplit ${sameSplit}/${poly} byBucket ${JSON.stringify(splitDiffByBucket)}`);
const auditedSet = new Set(toolArm.map((t) => t.spelling)), keptSet = new Set(keptW0.map((t) => t.spelling)), repSet = new Set(repW0.map((t) => t.spelling));
const auditedRep = toolArm.filter((t) => inRepertoire(t.syllables.map((y) => ({ onset: y.onset.map((p) => p.sound), nucleus: y.nucleus.map((p) => p.sound), coda: y.coda.map((p) => p.sound) }))));
log(`LISTS keptW0 ${keptW0.length} repW0 ${repW0.length} audited∩kept ${toolArm.filter((t) => keptSet.has(t.spelling)).length} audited∩rep ${toolArm.filter((t) => repSet.has(t.spelling)).length} auditedInRepertoire ${auditedRep.length}`);

const speller = createRootSpeller(englishConfig);
const med = (v: number[]) => v.length ? v[Math.floor(v.length / 2)].toFixed(1) : "-";
const arm = (name: string, ts: T[]) => {
  const r = scoreRealWords(ts, reference, (t, seed) => speller(t.syllables, createSeededRng(seed)), 5);
  const row = (m: Measure) => [...BUCKETS, "all" as const].map((b) => med(rates(r.cells.all[b], m))).join("/");
  log(`${name} n=${[...BUCKETS, "all" as const].map((b) => r.cells.all[b].targets).join("/")} ex=${row("exact")} wr=${row("writerRare")} dr=${row("dictionaryRare")} rw=${row("realWord")} dup=${row("duplicate")} err=${r.errors.length}`);
  const red = (g: "withReduced" | "withoutReduced") => `${g} n=${[...BUCKETS, "all" as const].map((b) => r.cells[g][b].targets).join("/")} wr=${[...BUCKETS, "all" as const].map((b) => med(rates(r.cells[g][b], "writerRare"))).join("/")}`;
  log(`  ${red("withoutReduced")} ${red("withReduced")}`);
};
arm("A_tool", toolArm);
arm("B_audited_w0syl", w0SylArm);
arm("A2_tool_inRepertoire", auditedRep);
arm("C_w0kept_w0syl", keptW0);
arm("D_w0rep_w0syl", repW0);

// ---- D': W0's exact seeds and folds through this adapter, W0 metric
const w0fold = (w: string) => { let h = 0; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 10; };
const foldCounts = Array.from({ length: 10 }, () => new Map<string, number>()); const total = new Map<string, number>();
const tri = (w: string) => { const s = "^" + w + "$"; const o: string[] = []; for (let i = 0; i + 3 <= s.length; i++) o.push(s.slice(i, i + 3)); return o; };
for (const w of ordSet) for (const t of tri(w)) { foldCounts[w0fold(w)].set(t, (foldCounts[w0fold(w)].get(t) ?? 0) + 1); total.set(t, (total.get(t) ?? 0) + 1); }
const unseen = (w: string, excl: string) => tri(w).some((t) => (total.get(t) ?? 0) - (foldCounts[w0fold(excl)].get(t) ?? 0) < 1);
const w0key = (s: Syllable[]) => s.map((y) => (y.stress ?? "") + [...y.onset, ...y.nucleus, ...y.coda].map((p) => p.sound).join("")).join(".");
const w0Run = (name: string, ts: T[]) => {
  const SEEDS = [11, 22, 33, 44, 55]; const rows: Record<string, { n: number; u: number[]; e: number[] }> = {};
  for (const k of [...BUCKETS, "all"]) rows[k] = { n: 0, u: [0, 0, 0, 0, 0], e: [0, 0, 0, 0, 0] };
  for (const it of ts) {
    const ks = [it.syllableCount >= 4 ? "4+" : String(it.syllableCount), "all"]; let ok = true; const outs: string[] = [];
    SEEDS.forEach((seed, si) => { let o: string; try { o = speller(it.syllables, createSeededRng(seed + w0fold(w0key(it.syllables)) * 1000 + si)); } catch { ok = false; return; } outs.push(o); });
    if (!ok) continue;
    outs.forEach((o, si) => { for (const k of ks) { if (unseen(o, it.spelling)) rows[k].u[si]++; if (o === it.spelling) rows[k].e[si]++; } });
    for (const k of ks) rows[k].n++;
  }
  const m = (v: number[], n: number) => { const s = v.map((x) => 100 * x / n).sort((a, b) => a - b); return s[2].toFixed(1); };
  log(`${name} n=${[...BUCKETS, "all"].map((k) => rows[k].n).join("/")} wr=${[...BUCKETS, "all"].map((k) => m(rows[k].u, rows[k].n)).join("/")} ex=${[...BUCKETS, "all"].map((k) => (rows[k].e.reduce((a, b) => a + b, 0) / 5 / rows[k].n * 100).toFixed(1)).join("/")}`);
};
w0Run("Dprime_w0rep_w0seeds_w0folds", repW0);
w0Run("Aprime_tool_w0seeds_w0folds", toolArm);
void writerSeed;
writeFileSync(out, lines.join("\n") + "\n");
