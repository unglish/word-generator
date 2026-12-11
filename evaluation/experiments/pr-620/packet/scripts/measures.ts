// Guide measures for the W6 packet (#604): today's default generator against the trigram config, end to end.
//   REPO=<checkout> SHA=<commit> CMU=<cmudict.dict> bun measures.ts --base 2604000 --count 20000 --out <dir>
// Public API only (createGenerator, generateWord) plus the trace. Writes measures-<base>.md and measures-<base>.json.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const R = process.env.REPO!, SHA = process.env.SHA ?? "unknown";
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const base = Number(arg("base", "2604000")), count = Number(arg("count", "20000")), out = arg("out", ".");
mkdirSync(out, { recursive: true });
const real = new Set(readFileSync(process.env.CMU!, "utf8").split("\n").map((l) => l.split(" ")[0].replace(/\(\d+\)$/, "")).filter((w) => /^[a-z]+$/.test(w)));
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const gens: [string, any][] = [
  ["today", createGenerator(englishConfig)],
  ["fitted-pair-trigram", createGenerator({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling })],
];

interface Tally { words: string[]; throws: number; letters: number; lengths: Record<number, number>; overBefore: number; overAfter: number; budgetKeys: Record<string, number>; withX: number; xWords: string[]; real: number; realExamples: string[]; msTrace: number; msPlain: number[] }
const tallies: Record<string, Tally> = {};
for (const [name, g] of gens) {
  for (let s = 1; s <= 300; s++) g.generateWord({ seed: s }); // warm up
  const t: Tally = { words: [], throws: 0, letters: 0, lengths: {}, overBefore: 0, overAfter: 0, budgetKeys: {}, withX: 0, xWords: [], real: 0, realExamples: [], msTrace: 0, msPlain: [] };
  const t0 = performance.now();
  for (let seed = base; seed < base + count; seed++) {
    let w: any; try { w = g.generateWord({ seed, trace: true }); } catch { t.throws++; continue; }
    const clean: string = w.written.clean; t.words.push(clean);
    t.letters += clean.length; t.lengths[clean.length] = (t.lengths[clean.length] ?? 0) + 1;
    const budgets: any[] = w.trace.spellingBudgets ?? [];
    if (budgets.some((b) => b.before?.exceeded?.length)) t.overBefore++;
    if (budgets.some((b) => b.after?.exceeded?.length)) t.overAfter++;
    for (const k of new Set(budgets.flatMap((b) => b.before?.exceeded ?? []))) t.budgetKeys[k as string] = (t.budgetKeys[k as string] ?? 0) + 1;
    if (clean.includes("x")) { t.withX++; if (t.xWords.length < 15) t.xWords.push(clean); }
    if (real.has(clean)) { t.real++; if (clean.length >= 7 && t.realExamples.length < 12 && !t.realExamples.includes(clean)) t.realExamples.push(clean); }
  }
  t.msTrace = (performance.now() - t0) / count;
  tallies[name] = t;
}
// Throughput without trace: three passes per generator, alternating, median taken.
for (let rep = 0; rep < 3; rep++) for (const [name, g] of gens) {
  const t0 = performance.now();
  for (let seed = base; seed < base + count; seed++) { try { g.generateWord({ seed }); } catch { /* counted above */ } }
  tallies[name].msPlain.push((performance.now() - t0) / count);
}
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const names = gens.map(([n]) => n);
const pct = (x: number, n: number) => `${(100 * x / n).toFixed(2)}%`;
const row = (label: string, f: (t: Tally) => string) => `| ${label} | ${names.map((n) => f(tallies[n])).join(" | ")} |`;
const distinct = (t: Tally) => new Set(t.words).size;
const L = [`# Guide measures, ${count} words from seed ${base}`, "", `Made at \`${SHA}\`. \`generateWord({ seed, trace: true })\` for every seed in order. Left: \`createGenerator(englishConfig)\`. Right: the same config with \`writer: "fitted-pair-trigram"\`, \`gapSpellings: []\` and no \`doubling.medialOnset\`. A real word is a spelling in CMU (${real.size} spellings). A duplicate is a word that already appeared earlier in the same 20,000.`, "",
  `| Measure | ${names.join(" | ")} |`, `| --- | ${names.map(() => "---:").join(" | ")} |`,
  row("throws", (t) => String(t.throws)),
  row("real words", (t) => `${t.real} (${pct(t.real, count)})`),
  row("distinct real words", (t) => String(new Set(t.words.filter((w) => real.has(w))).size)),
  row("duplicates", (t) => `${t.words.length - distinct(t)} (${pct(t.words.length - distinct(t), count)})`),
  row("letters per word (mean)", (t) => (t.letters / t.words.length).toFixed(2)),
  row("words over a spelling budget before the respelling and cap", (t) => `${t.overBefore} (${pct(t.overBefore, count)})`),
  row("words still over a budget after them", (t) => `${t.overAfter} (${pct(t.overAfter, count)})`),
  ...[...new Set(names.flatMap((n) => Object.keys(tallies[n].budgetKeys)))].sort().map((k) => row(`  over before: ${k}`, (t) => String(t.budgetKeys[k] ?? 0))),
  row("words with an x", (t) => `${t.withX} (${pct(t.withX, count)})`),
  row("ms per word, no trace (median of 3 passes)", (t) => median(t.msPlain).toFixed(4)),
  row("ms per word, no trace (all passes)", (t) => t.msPlain.map((x) => x.toFixed(4)).join(", ")),
  row("ms per word, with trace (one pass)", (t) => t.msTrace.toFixed(4)),
  "", `Throughput ratio, trigram over today, no trace: ${(median(tallies[names[1]].msPlain) / median(tallies[names[0]].msPlain)).toFixed(2)}×.`, "",
  ...names.flatMap((n) => [`- ${n}, words with an x (first 15): ${tallies[n].xWords.join(", ")}`, `- ${n}, real words of 7 letters or more (first 12): ${tallies[n].realExamples.join(", ")}`]), "",
  "## Letters per word", "", `| letters | ${names.join(" | ")} |`, `| ---: | ${names.map(() => "---:").join(" | ")} |`,
  ...[...new Set(names.flatMap((n) => Object.keys(tallies[n].lengths).map(Number)))].sort((a, b) => a - b).map((k) => `| ${k} | ${names.map((n) => pct(tallies[n].lengths[k] ?? 0, tallies[n].words.length)).join(" | ")} |`), ""];
writeFileSync(`${out}/measures-${base}.md`, L.join("\n"));
writeFileSync(`${out}/measures-${base}.json`, JSON.stringify(Object.fromEntries(names.map((n) => { const t = tallies[n]; return [n, { ...t, words: undefined, distinct: distinct(t), msPlainMedian: median(t.msPlain) }]; })), null, 1));
console.log(L.slice(0, 26).join("\n"));
