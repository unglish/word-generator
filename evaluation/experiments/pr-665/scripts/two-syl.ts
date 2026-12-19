import { readFileSync, writeFileSync } from "node:fs";
import { createGenerator, englishConfig, createSeededRng } from "../../../../src/index.ts";
import { rootSyllables } from "../../../../evaluation/corpus/real-word-score.ts";
import { createRootSpeller } from "../../../../evaluation/corpus/real-word-writer.ts";
import type { Phoneme, Syllable } from "../../../../src/types.ts";

const N = Number(process.argv[2] ?? 50000);
const phonemes = new Map<string, Phoneme>();
for (const p of englishConfig.phonemes) if (!phonemes.has(p.sound)) phonemes.set(p.sound, p);

type Row = { letters: number; phones: number; shape: string; spelling: string; sounds: string; firstOnset: number; syllables: Syllable[] };
const shapeOf = (s: Syllable[]) => s.map(x => "C".repeat(x.onset.length) + "V".repeat(x.nucleus.length) + "C".repeat(x.coda.length)).join(".");
const soundsOf = (s: Syllable[]) => s.map(x => (x.stress ?? "") + [...x.onset, ...x.nucleus, ...x.coda].map(p => p.sound).join("")).join(".");
const count = (s: Syllable[]) => s.reduce((a, x) => a + x.onset.length + x.nucleus.length + x.coda.length, 0);
const mk = (spelling: string, syl: Syllable[]): Row => ({ letters: spelling.length, phones: count(syl), shape: shapeOf(syl), spelling, sounds: soundsOf(syl), firstOnset: syl[0].onset.length, syllables: syl });

// Dictionary: audited two-syllable roots.
const dict: Row[] = [];
for (const line of readFileSync("ref/mapped-roots.jsonl", "utf8").split("\n")) {
  if (!line) continue;
  const row = JSON.parse(line);
  const split = row.splits["audited-min3"];
  if (split?.status !== "inferred" || split.syllables.length !== 2) continue;
  const res = rootSyllables(row.phones, { status: "inferred", syllables: split.syllables } as any, s => phonemes.get(s));
  if (res.status !== "mapped") continue;
  dict.push(mk(row.source.spelling.toLowerCase(), res.syllables));
}

const off = { ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined } };
const gens = { on: createGenerator(englishConfig), off: createGenerator(off as any) };
const gen: Record<string, Row[]> = { on: [], off: [] };
for (const arm of ["on", "off"] as const) for (let i = 0; i < N; i++) {
  const w: any = gens[arm].generateWord({ seed: 7700000 + i, morphology: false });
  if (w.syllables.length !== 2) continue;
  const lex = w.lexical?.syllables ?? w.syllables;
  gen[arm].push(mk(w.written.clean.toLowerCase(), lex));
}

// Writer alone on dictionary sounds and on band-off sounds (bare root speller: no selection, no doubler, no gap spellings).
const speller = createRootSpeller(englishConfig);
const rand = createSeededRng(604604);
const REPS = 3;
const respell = (rows: Row[]) => rows.flatMap(r => Array.from({ length: REPS }, () => ({ ...r, letters: speller(r.syllables, rand).length })));
const wDict = respell(dict), wOff = respell(gen.off), wOn = respell(gen.on);

const hist = (rows: Row[], key: (r: Row) => number) => { const h = new Map<number, number>(); for (const r of rows) h.set(key(r), (h.get(key(r)) ?? 0) + 1); return h; };
const pct = (h: Map<number, number>, k: number, n: number) => (100 * (h.get(k) ?? 0) / n).toFixed(1).padStart(5);
const mean = (rows: Row[], f: (r: Row) => number) => (rows.reduce((a, r) => a + f(r), 0) / rows.length).toFixed(3);
const out: string[] = [];
const log = (s = "") => { out.push(s); console.log(s); };

log(`n: dict ${dict.length}, on ${gen.on.length}, off ${gen.off.length} (of ${N} bare draws)`);
const sets: [string, Row[]][] = [["dictionary", dict], ["band on", gen.on], ["band off", gen.off], ["writer on dict sounds", wDict], ["writer on band-off sounds", wOff], ["writer on band-on sounds", wOn]];

log("\n## Letters (share of two-syllable roots)\n");
log("| set | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10+ | mean |"); log("|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|");
for (const [name, rows] of sets) { const h = hist(rows, r => Math.min(r.letters, 10)); log(`| ${name} | ${[3,4,5,6,7,8,9,10].map(k => pct(h, k, rows.length)).join(" | ")} | ${mean(rows, r => r.letters)} |`); }

log("\n## Sounds per root\n");
log("| set | 3 | 4 | 5 | 6 | 7 | 8+ | mean |"); log("|---|--:|--:|--:|--:|--:|--:|--:|");
for (const [name, rows] of sets.slice(0, 3)) { const h = hist(rows, r => Math.min(r.phones, 8)); log(`| ${name} | ${[3,4,5,6,7,8].map(k => pct(h, k, rows.length)).join(" | ")} | ${mean(rows, r => r.phones)} |`); }

log("\n## Letters per sound\n");
for (const [name, rows] of sets) log(`- ${name}: ${mean(rows, r => r.letters / r.phones)}`);

log("\n## Mean letters at each sound count\n");
log("| set | 3 | 4 | 5 | 6 | 7 |"); log("|---|--:|--:|--:|--:|--:|");
for (const [name, rows] of sets) log(`| ${name} | ${[3,4,5,6,7].map(k => { const sub = rows.filter(r => r.phones === k); return sub.length ? mean(sub, r => r.letters) : "-"; }).join(" | ")} |`);

// Counterfactual: sound counts from A, letters-given-sounds from B.
const condLetters = (rows: Row[]) => { const m = new Map<number, Map<number, number>>(); for (const r of rows) { const k = Math.min(r.phones, 8); const h = m.get(k) ?? new Map(); h.set(Math.min(r.letters, 10), (h.get(Math.min(r.letters, 10)) ?? 0) + 1); m.set(k, h); } return m; };
const mix = (soundsFrom: Row[], lettersFrom: Row[]) => {
  const ph = hist(soundsFrom, r => Math.min(r.phones, 8)); const cond = condLetters(lettersFrom); const res = new Map<number, number>();
  for (const [p, c] of ph) { const h = cond.get(p); if (!h) continue; const t = [...h.values()].reduce((a, b) => a + b, 0); for (const [l, n] of h) res.set(l, (res.get(l) ?? 0) + (c / soundsFrom.length) * n / t); }
  return res;
};
log("\n## Swap test: sound counts from one set, letters-per-sound-count from another\n");
log("| sound counts from | letters from | 4 | 5 | 6 | 7 |"); log("|---|---|--:|--:|--:|--:|");
for (const [a, an] of [[gen.off, "band off"], [dict, "dictionary"]] as const) for (const [b, bn] of [[dict, "dictionary"], [gen.off, "band off"], [wOff, "writer on band-off sounds"]] as const) {
  const m = mix(a as Row[], b as Row[]); log(`| ${an} | ${bn} | ${[4,5,6,7].map(k => (100 * (m.get(k) ?? 0)).toFixed(1)).join(" | ")} |`);
}

log("\n## Syllable shapes (top 12 by band-off share)\n");
const sh = (rows: Row[]) => hist(rows as any, r => r.shape as any) as unknown as Map<string, number>;
const hd = sh(dict), hon = sh(gen.on), hoff = sh(gen.off);
const keys = [...new Set([...hoff.keys()])].sort((a, b) => (hoff.get(b) ?? 0) - (hoff.get(a) ?? 0)).slice(0, 12);
log("| shape | dictionary | band on | band off | off ÷ dict |"); log("|---|--:|--:|--:|--:|");
for (const k of keys) { const d = 100 * (hd.get(k) ?? 0) / dict.length, o = 100 * (hon.get(k) ?? 0) / gen.on.length, f = 100 * (hoff.get(k) ?? 0) / gen.off.length; log(`| ${k} | ${d.toFixed(1)} | ${o.toFixed(1)} | ${f.toFixed(1)} | ${(f / d).toFixed(2)} |`); }
log(`\nNo onset on first syllable: dict ${(100*dict.filter(r=>!r.firstOnset).length/dict.length).toFixed(1)}%, on ${(100*gen.on.filter(r=>!r.firstOnset).length/gen.on.length).toFixed(1)}%, off ${(100*gen.off.filter(r=>!r.firstOnset).length/gen.off.length).toFixed(1)}%`);

log("\n## Band-off 4–5 letter examples\n");
log(gen.off.filter(r => r.letters <= 5).slice(0, 40).map(r => `${r.spelling} (${r.shape})`).join(", "));
log("\n## Dictionary 4–5 letter examples\n");
log(dict.filter(r => r.letters <= 5).filter((_, i) => i % 40 === 0).slice(0, 40).map(r => `${r.spelling} (${r.shape})`).join(", "));
writeFileSync("/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-3ef99d0e-94d2905a38bd199e/356ffe48-48e4-4e86-b9fa-7fcd30234c66/scratchpad/two-syl-report.md", out.join("\n"));
