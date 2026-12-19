import { readFileSync, writeFileSync } from "node:fs";
import { createGenerator, englishConfig, createSeededRng } from "../../../../src/index.ts";
import { loadReference } from "../../../../evaluation/quality/uci/reference.ts";
import { VOWELS } from "../../../../evaluation/corpus/cmu.ts";

const PER_SEED = Number(process.argv[2] ?? 30000);
const protocol = JSON.parse(readFileSync("../../../../evaluation/quality/protocol.json", "utf8"));
const seedsOf = (id: string) => protocol.profiles.find((p: any) => p.id === id).seeds.development as number[];
const off = { ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined } };
const gens = { on: createGenerator(englishConfig), off: createGenerator(off as any) };
const out: string[] = []; const log = (s = "") => { out.push(s); console.log(s); };

// References: audited roots for bare words; ordinary spellings for finished words.
const rootsBySyl = new Map<number, number[]>();
for (const line of readFileSync("ref/mapped-roots.jsonl", "utf8").split("\n")) {
  if (!line) continue; const r = JSON.parse(line);
  const syl = r.phones.filter((p: any) => p.kind === "vowel").length; if (!syl) continue;
  const k = Math.min(syl, 4); (rootsBySyl.get(k) ?? rootsBySyl.set(k, []).get(k)!).push(r.source.spelling.length);
}
const ref = await loadReference();
const ordinary = new Set(ref.spellings);
const ordBySyl = new Map<number, number[]>();
ref.rows.forEach((row, i) => { const k = Math.min(row.filter(t => VOWELS.has(t)).length, 4); (ordBySyl.get(k) ?? ordBySyl.set(k, []).get(k)!).push(ref.spellings[i].length); });

const COMMON = ["a","i","the","of","and","to","in","is","it","for","on","be","as","at","by","he","we","do","up","him","his","its","not","but","can","man","day","even","any","into","only","also","over","very","after","about","other","never","under","water","little","people","between"];
type Rec = { spelling: string; pron: string; syl: number };
const MAXL = 12;
function sample(profile: string, morphology: boolean) {
  const res: Record<string, Rec[]> = { on: [], off: [] }; const ms: Record<string, number> = {};
  for (const arm of ["on", "off"] as const) {
    const t0 = performance.now();
    for (const seed of seedsOf(profile)) { const rand = createSeededRng(seed); for (let i = 0; i < PER_SEED; i++) { const w: any = gens[arm].generateWord({ rand, morphology }); res[arm].push({ spelling: w.written.clean.toLowerCase(), pron: w.pronunciation, syl: w.syllables.length }); } }
    ms[arm] = performance.now() - t0;
  }
  return { res, ms };
}
const dist = (lens: number[]) => { const h = new Array(MAXL + 1).fill(0); for (const l of lens) h[Math.min(l, MAXL)]++; return h.map(c => c / lens.length); };
const tv = (a: number[], b: number[]) => 50 * a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0);
const f = (x: number) => (100 * x).toFixed(1);

function lengths(title: string, recs: Record<string, Rec[]>, refBySyl: Map<number, number[]>, refName: string) {
  log(`\n### ${title}: letters by syllable count, against ${refName}\n`);
  log("| syllables | set | n | " + Array.from({ length: MAXL }, (_, i) => i + 1).map(l => l === MAXL ? MAXL + "+" : String(l)).join(" | ") + " | mean | distance |");
  log("|---|---|--:|" + "--:|".repeat(MAXL) + "--:|--:|");
  for (const k of [1, 2, 3, 4]) {
    const r = refBySyl.get(k)!; const rd = dist(r);
    const row = (name: string, lens: number[]) => { const d = dist(lens); log(`| ${k === 4 ? "4+" : k} | ${name} | ${lens.length} | ${d.slice(1).map(f).join(" | ")} | ${(lens.reduce((a, b) => a + b, 0) / lens.length).toFixed(2)} | ${name === refName ? "—" : tv(d, rd).toFixed(1) + "%"} |`); };
    row(refName, r);
    for (const arm of ["on", "off"]) row("band " + arm, recs[arm].filter(x => Math.min(x.syl, 4) === k).map(x => x.spelling.length));
  }
}
function summary(title: string, s: ReturnType<typeof sample>) {
  const { res, ms } = s; const n = res.on.length;
  let sp = 0, pr = 0; for (let i = 0; i < n; i++) { if (res.on[i].spelling !== res.off[i].spelling) sp++; if (res.on[i].pron !== res.off[i].pron) pr++; }
  log(`\n### ${title}: summary (${n} draws per arm)\n`);
  log("| measure | band on | band off |"); log("|---|--:|--:|");
  log(`| words per second | ${Math.round(n / ms.on * 1000)} | ${Math.round(n / ms.off * 1000)} |`);
  for (const arm of ["on", "off"]) void arm;
  const real = (a: string) => res[a].filter(x => ordinary.has(x.spelling)).length;
  const distinct = (a: string) => new Set(res[a].map(x => x.spelling)).size;
  log(`| dictionary words | ${f(real("on") / n)}% | ${f(real("off") / n)}% |`);
  log(`| distinct spellings | ${f(distinct("on") / n)}% | ${f(distinct("off") / n)}% |`);
  const meanL = (a: string) => (res[a].reduce((t, x) => t + x.spelling.length, 0) / n).toFixed(2);
  log(`| mean letters | ${meanL("on")} | ${meanL("off")} |`);
  const common = (a: string) => { const c = new Map<string, number>(); for (const x of res[a]) if (COMMON.includes(x.spelling)) c.set(x.spelling, (c.get(x.spelling) ?? 0) + 1); return c; };
  const con = common("on"), coff = common("off");
  log(`| common words reached (of ${COMMON.length}) | ${con.size} | ${coff.size} |`);
  log(`\nWords changed: spelling ${f(sp / n)}%, sounds ${f(pr / n)}%.`);
  log("Common-word hits (on / off): " + COMMON.map(w => `${w} ${con.get(w) ?? 0}/${coff.get(w) ?? 0}`).join(", "));
  const ex: string[] = []; for (let i = 0; i < n && ex.length < 25; i += 97) if (res.on[i].spelling !== res.off[i].spelling) ex.push(`| ${res.on[i].spelling} | ${res.off[i].spelling} | ${res.on[i].syl}→${res.off[i].syl} | ${res.on[i].pron === res.off[i].pron ? "same" : "changed"} |`);
  log("\nPaired examples (every 97th draw that changed):\n\n| band on | band off | syllables | sounds |\n|---|---|---|---|\n" + ex.join("\n"));
}
const bare = sample("lexicon-bare", false);
lengths("Bare words", bare.res, rootsBySyl, "audited roots");
summary("Bare words", bare);
const full = sample("lexicon-default", true);
lengths("Default profile (prefixes and suffixes on)", full.res, ordBySyl, "ordinary spellings");
summary("Default profile", full);
writeFileSync("/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-3ef99d0e-94d2905a38bd199e/356ffe48-48e4-4e86-b9fa-7fcd30234c66/scratchpad/band-case-report.md", out.join("\n"));
