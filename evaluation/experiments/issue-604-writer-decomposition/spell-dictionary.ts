// Spike for #604: spell real English pronunciations with today's writer.
// Usage: bun spell-dictionary.ts <cmudict.dict> [samples.tsv]
// It calls the writer's internal entry point, so it stays in this archive tag.
import { readFileSync, writeFileSync } from "node:fs";
const REPO = new URL("../../..", import.meta.url).pathname.replace(/\/$/, ""), DICT = process.argv[2]!;
const { createGenerator, englishConfig, createSeededRng } = await import(REPO + "/src/index.js");
const { createWrittenFormGenerator } = await import(REPO + "/src/core/write.js");

const V: Record<string, string> = { AA: "ɑ", AE: "æ", AO: "ɔ", AW: "aʊ", AY: "aɪ", EH: "ɛ", ER: "ɚ", EY: "eɪ", IH: "ɪ", IY: "i:", OW: "əʊ", OY: "ɔɪ", UH: "ʊ", UW: "u" };
const C: Record<string, string> = { B: "b", CH: "tʃ", D: "d", DH: "ð", F: "f", G: "g", HH: "h", JH: "dʒ", K: "k", L: "l", M: "m", N: "n", NG: "ŋ", P: "p", R: "r", S: "s", SH: "ʃ", T: "t", TH: "θ", V: "v", W: "w", Y: "j", Z: "z", ZH: "ʒ" };
const bySound = new Map<string, any>(); for (const p of englishConfig.phonemes) if (!bySound.has(p.sound)) bySound.set(p.sound, p);

// --- reference: ordinary spellings ∩ CMU, first pronunciation, regular inflections removed
const ordinary = new Set(readFileSync(REPO + "/data/cmu/ordinary/spellings.txt", "utf8").split("\n").map((l) => l.trim()).filter(Boolean));
const pron = new Map<string, string[]>();
for (const line of readFileSync(DICT, "utf8").split("\n")) {
  const [head, ...toks] = line.split("#")[0].trim().split(/\s+/);
  if (!head || head.includes("(") || !ordinary.has(head) || pron.has(head)) continue;
  pron.set(head, toks);
}
const inflected = (w: string) => {
  const stems: string[] = [];
  for (const suf of ["s", "es", "ed", "d", "ing", "er", "est", "ly", "ers", "ings"]) if (w.endsWith(suf) && w.length > suf.length + 1) {
    const s = w.slice(0, -suf.length); stems.push(s, s + "e"); if (s.at(-1) === s.at(-2)) stems.push(s.slice(0, -1)); if (s.endsWith("i")) stems.push(s.slice(0, -1) + "y");
  }
  return stems.some((s) => s !== w && pron.has(s));
};
const tri = (w: string) => { const s = "^" + w + "$"; const o: string[] = []; for (let i = 0; i + 3 <= s.length; i++) o.push(s.slice(i, i + 3)); return o; };
const fold = (w: string) => { let h = 0; for (const ch of w) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 10; };
const foldCounts = Array.from({ length: 10 }, () => new Map<string, number>()); const total = new Map<string, number>();
for (const w of ordinary) for (const t of tri(w)) { foldCounts[fold(w)].set(t, (foldCounts[fold(w)].get(t) ?? 0) + 1); total.set(t, (total.get(t) ?? 0) + 1); }
// A spelling is "unseen" if one of its trigrams occurs in no reference spelling outside `excl`'s fold.
const unseen = (w: string, excl?: string) => tri(w).some((t) => (total.get(t) ?? 0) - (excl ? foldCounts[fold(excl)].get(t) ?? 0 : 0) < 1);

// --- syllabify by longest licensed onset (word-initial clusters seen in >= 3 reference words)
type Tok = { sound: string; vowel: boolean; stress?: "ˈ" | "ˌ" };
const toToks = (arpa: string[]): Tok[] | null => { const out: Tok[] = []; for (const a of arpa) { const m = /^([A-Z]+)([012])?$/.exec(a); if (!m) return null; const [, b, s] = m; if (s !== undefined) { const sound = b === "AH" ? (s === "0" ? "ə" : "ʌ") : V[b]; if (!sound) return null; out.push({ sound, vowel: true, stress: s === "1" ? "ˈ" : s === "2" ? "ˌ" : undefined }); } else { if (!C[b]) return null; out.push({ sound: C[b], vowel: false }); } } return out; };
const initial = new Map<string, number>();
for (const [, arpa] of pron) { const t = toToks(arpa); if (!t) continue; const i = t.findIndex((x) => x.vowel); if (i > 0) { const k = t.slice(0, i).map((x) => x.sound).join(" "); initial.set(k, (initial.get(k) ?? 0) + 1); } }
const licensed = new Set([...initial].filter(([, n]) => n >= 3).map(([k]) => k)); licensed.add("");
type Syl = { onset: string[]; nucleus: string[]; coda: string[]; stress?: "ˈ" | "ˌ" };
const syllabify = (t: Tok[]): Syl[] | null => {
  const vi = t.map((x, i) => (x.vowel ? i : -1)).filter((i) => i >= 0); if (!vi.length) return null;
  const syls: Syl[] = vi.map((i) => ({ onset: [], nucleus: [t[i].sound], coda: [], stress: t[i].stress }));
  syls[0].onset = t.slice(0, vi[0]).map((x) => x.sound); syls.at(-1)!.coda = t.slice(vi.at(-1)! + 1).map((x) => x.sound);
  for (let k = 0; k + 1 < vi.length; k++) { const run = t.slice(vi[k] + 1, vi[k + 1]).map((x) => x.sound); let cut = 0; while (!licensed.has(run.slice(cut).join(" "))) cut++; syls[k].coda = run.slice(0, cut); syls[k + 1].onset = run.slice(cut); }
  return syls;
};
const key = (s: Syl[]) => s.map((y) => (y.stress ?? "") + y.onset.join("") + y.nucleus.join("") + y.coda.join("")).join(".");

// --- the writer, called the way spellLexicalRoot calls it (no chooser, no medial doubling, no affixes)
const write = createWrittenFormGenerator(englishConfig);
let errors = 0;
const spell = (s: Syl[], seed: number): string | null => {
  const syllables = s.map((y) => ({ onset: y.onset.map((x) => bySound.get(x)), nucleus: y.nucleus.map((x) => bySound.get(x)), coda: y.coda.map((x) => bySound.get(x)), ...(y.stress ? { stress: y.stress } : {}) }));
  const ctx: any = { rand: createSeededRng(seed), word: { syllables, written: { clean: "", hyphenated: "" }, pronunciation: "" }, syllableCount: syllables.length, currSyllableIndex: 0 };
  try { write(ctx, { kind: "lexical-root", wordSyllableStart: 0 }); return ctx.word.written.clean.toLowerCase(); } catch { errors++; return null; }
};

// --- generated bare roots (default engine): pipeline spelling + sounds for the control arm
const gen = createGenerator(englishConfig);
const N = Number(process.env.N ?? 40000);
const genBare: { syl: Syl[]; written: string }[] = []; const onsets = new Set<string>(), codas = new Set<string>(), rimes = new Set<string>();
for (let seed = 9100000; seed < 9100000 + N; seed++) {
  const w: any = gen.generateWord({ seed, morphology: false });
  const syl: Syl[] = w.lexical.root.map((y: any) => ({ onset: y.onset.map((p: any) => p.sound), nucleus: y.nucleus.map((p: any) => p.sound), coda: y.coda.map((p: any) => p.sound), stress: y.stress }));
  genBare.push({ syl, written: w.written.clean.toLowerCase() });
  for (const y of syl) { onsets.add(y.onset.join(" ")); codas.add(y.coda.join(" ")); rimes.add(y.nucleus.join(" ") + "|" + y.coda.join(" ")); }
}

// --- populations
const real: { word: string; syl: Syl[]; inRepertoire: boolean }[] = []; let skippedMap = 0, skippedInfl = 0;
for (const [word, arpa] of pron) {
  if (inflected(word)) { skippedInfl++; continue; }
  const t = toToks(arpa); const syl = t && syllabify(t); if (!syl) { skippedMap++; continue; }
  if (syl.length === 1) syl[0].stress = genBare.find((g) => g.syl.length === 1)!.syl[0].stress; // mirror the generator's monosyllable convention
  real.push({ word, syl, inRepertoire: syl.every((y) => onsets.has(y.onset.join(" ")) && codas.has(y.coda.join(" ")) && rimes.has(y.nucleus.join(" ") + "|" + y.coda.join(" "))) });
}
const SEEDS = [11, 22, 33, 44, 55];
const bucket = (n: number) => (n >= 4 ? "4+" : String(n));
const lev = (a: string, b: string) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const pct = (a: number, b: number) => (b ? (100 * a / b).toFixed(1) : "–");
type Row = { n: number; unseen: number[]; exact: number[]; sim: number[] };
const table = (label: string, rows: Record<string, Row>, mix?: Record<string, number>) => {
  console.log("\n" + label);
  for (const k of ["1", "2", "3", "4+", "all"]) { const r = rows[k]; if (!r) continue; const u = r.unseen.map((x) => 100 * x / r.n); const med = [...u].sort((a, b) => a - b)[Math.floor(u.length / 2)];
    console.log(`  syl ${k.padEnd(3)} n=${String(r.n).padStart(6)}  unseen-trigram ${med.toFixed(1)}% (range ${Math.min(...u).toFixed(1)}–${Math.max(...u).toFixed(1)})` + (r.exact.length ? `  exact ${pct(r.exact.reduce((a, b) => a + b, 0) / r.exact.length, r.n)}%  letter similarity ${(r.sim.reduce((a, b) => a + b, 0) / r.sim.length / r.n).toFixed(3)}` : "")); }
  if (mix) { let acc = 0, w = 0; for (const k of ["1", "2", "3", "4+"]) if (rows[k]) { const u = rows[k].unseen.map((x) => x / rows[k].n).sort((a, b) => a - b)[Math.floor(rows[k].unseen.length / 2)]; acc += u * mix[k]; w += mix[k]; } console.log(`  reweighted to the generated bare-root syllable mix: ${(100 * acc / w).toFixed(1)}%`); }
};
const mix: Record<string, number> = {}; for (const g of genBare) mix[bucket(g.syl.length)] = (mix[bucket(g.syl.length)] ?? 0) + 1;
const run = (items: { syl: Syl[]; ref?: string }[], seeds: number[]) => {
  const rows: Record<string, Row> = {}; const samples: string[] = [];
  for (const k of ["1", "2", "3", "4+", "all"]) rows[k] = { n: 0, unseen: seeds.map(() => 0), exact: [], sim: [] };
  const withRef = items.some((x) => x.ref); if (withRef) for (const k in rows) { rows[k].exact = seeds.map(() => 0); rows[k].sim = seeds.map(() => 0); }
  for (const it of items) { const ks = [bucket(it.syl.length), "all"]; let ok = true; const outs: string[] = [];
    seeds.forEach((seed, si) => { const out = spell(it.syl, seed + fold(key(it.syl)) * 1000 + si); if (out === null) { ok = false; return; } outs.push(out); for (const k of ks) { if (unseen(out, it.ref)) rows[k].unseen[si]++; if (it.ref) { if (out === it.ref) rows[k].exact[si]++; rows[k].sim[si] += 1 - lev(out, it.ref) / Math.max(out.length, it.ref.length); } } });
    if (ok) { for (const k of ks) rows[k].n++; if (it.ref && samples.length < 4000) samples.push(`${it.ref}\t${key(it.syl)}\t${outs.join(" ")}`); } }
  return { rows, samples };
};
const dictRows = (words: { word: string; syl: Syl[] }[]) => { const rows: Record<string, Row> = {}; for (const k of ["1", "2", "3", "4+", "all"]) rows[k] = { n: 0, unseen: [0], exact: [], sim: [] }; for (const w of words) for (const k of [bucket(w.syl.length), "all"]) { rows[k].n++; if (unseen(w.word, w.word)) rows[k].unseen[0]++; } return rows; };
const pipeRows = () => { const rows: Record<string, Row> = {}; for (const k of ["1", "2", "3", "4+", "all"]) rows[k] = { n: 0, unseen: [0], exact: [], sim: [] }; for (const g of genBare) for (const k of [bucket(g.syl.length), "all"]) { rows[k].n++; if (unseen(g.written)) rows[k].unseen[0]++; } return rows; };

console.log(`reference words ${pron.size}; dropped as regular inflections ${skippedInfl}; unmappable ${skippedMap}; kept ${real.length}; inside the generator's onset/coda/rime repertoire ${real.filter((r) => r.inRepertoire).length}`);
console.log(`generated bare roots ${genBare.length}; syllable mix ${JSON.stringify(mix)}`);
const inRep = real.filter((r) => r.inRepertoire);
table("D. dictionary spellings themselves, held out (all kept words)", dictRows(real), mix);
table("D'. dictionary spellings themselves, held out (in-repertoire words)", dictRows(inRep), mix);
const A = run(real.map((r) => ({ syl: r.syl, ref: r.word })), SEEDS); table("A. writer on real sounds (all kept words), 5 writer seeds", A.rows, mix);
const A2 = run(inRep.map((r) => ({ syl: r.syl, ref: r.word })), SEEDS); table("A'. writer on real sounds (in-repertoire words), 5 writer seeds", A2.rows, mix);
const B = run(genBare.map((g) => ({ syl: g.syl })), SEEDS); table("B. control: writer on generated bare roots via this harness, 5 writer seeds", B.rows, mix);
table("P. the real pipeline's spelling of the same generated bare roots", pipeRows(), mix);
console.log(`\nwriter errors (thrown): ${errors}`);

// --- follow-ups: rule out affix-shaped words and surface schwa as the cause; compare the trigrams themselves
const SUF = englishConfig.morphology.suffixes.map((x: any) => x.written), PRE = englishConfig.morphology.prefixes.map((x: any) => x.written);
const affixFree = inRep.filter((r) => !SUF.some((x: string) => r.word.endsWith(x)) && !PRE.some((x: string) => r.word.startsWith(x)));
table("D''. dictionary spellings, held out (in-repertoire, no generator affix shape)", dictRows(affixFree), mix);
table("A''. writer on real sounds (in-repertoire, no generator affix shape)", run(affixFree.map((r) => ({ syl: r.syl, ref: r.word })), SEEDS).rows, mix);
const hasSchwa = (r: { syl: Syl[] }) => r.syl.some((y) => y.nucleus[0] === "ə");
const poly = affixFree.filter((r) => r.syl.length >= 2);
table("A''. …polysyllables with no schwa", run(poly.filter((r) => !hasSchwa(r)).map((r) => ({ syl: r.syl, ref: r.word })), SEEDS).rows);
table("A''. …polysyllables with a schwa", run(poly.filter(hasSchwa).map((r) => ({ syl: r.syl, ref: r.word })), SEEDS).rows);
const schwaShare = (items: { syl: Syl[] }[]) => { let a = 0, b = 0; for (const it of items) if (it.syl.length >= 2) for (const y of it.syl) { b++; if (y.nucleus[0] === "ə") a++; } return pct(a, b); };
console.log(`\nschwa share of nuclei in polysyllables: real ${schwaShare(inRep)}%, generated lexical roots ${schwaShare(genBare)}%`);
const unseenTris = (w: string, excl?: string) => tri(w).filter((t) => (total.get(t) ?? 0) - (excl ? foldCounts[fold(excl)].get(t) ?? 0 : 0) < 1);
const tallyA = new Map<string, number>(), tallyP = new Map<string, number>();
for (const r of inRep) { const out = spell(r.syl, 777 + fold(r.word)); if (out) for (const t of unseenTris(out, r.word)) tallyA.set(t, (tallyA.get(t) ?? 0) + 1); }
for (const g of genBare) for (const t of unseenTris(g.written)) tallyP.set(t, (tallyP.get(t) ?? 0) + 1);
const mass = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);
let shared = 0; for (const [t, n] of tallyP) if (tallyA.has(t)) shared += n;
console.log(`unseen trigram tokens: generated ${mass(tallyP)} (${tallyP.size} types), real-sound writer output ${mass(tallyA)} (${tallyA.size} types)`);
console.log(`share of the generated words' unseen-trigram tokens whose trigram the writer also produces from real sounds: ${pct(shared, mass(tallyP))}%`);
const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([t, n]) => `${t}×${n}`).join(" ");
console.log("top unseen, real sounds: " + top(tallyA)); console.log("top unseen, generated:   " + top(tallyP));
writeFileSync(process.argv[3] ?? "samples.tsv", A2.samples.join("\n"));
