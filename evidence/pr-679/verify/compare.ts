// Compare main vs rule3 on gen.jsonl (seeds 0-199999). usage: node --import tsx compare.ts gen.jsonl > compare.out
import { readFileSync } from "node:fs";
import { respell, fitArm, loadAligned } from "./lib-main.ts";

interface R { w: string; pr: string; root: string; snd: [string, number, string, number][]; grp: [string, number[]][]; lex: string; suf: string | null }
const rows: { id: number; b: R; r: R }[] = readFileSync(process.argv[2], "utf8").trimEnd().split("\n").map((l) => JSON.parse(l));
const N = rows.length;
const say = (s: string) => console.log(s);
const lab = (id: number, x: R) => `${id} \`${x.w}\` "${respell(x.pr)}"`;

const sole = (x: R, g: [string, number[]]) => (g[1].length === 1 ? x.snd[g[1][0]] : undefined);
const pairLetters = (x: R, i: number) => x.grp.filter((g) => g[1].includes(i) || g[1].includes(i + 1)).map((g) => g[0]).join("");
const kwSites = (x: R) => x.snd.flatMap((s, i) => (s[0] === "k" && x.snd[i + 1]?.[0] === "w" ? [{ i, letters: pairLetters(x, i) }] : []));
const nextSound = (x: R, g: [string, number[]]) => x.snd[g[1].at(-1)! + 1];
const shBeforeCons = (x: R) => x.grp.some((g) => { const s = sole(x, g); if (s?.[0] !== "ʃ" || !["chi", "tsh", "se"].includes(g[0])) return false; const n = nextSound(x, g); return !!n && n[2] !== "n"; });
const ROWS: [string, (x: R) => boolean][] = [
  ["Root-initial \"kw\" written `cr`", (x) => kwSites(x).some((s) => s.i === 0 && s.letters === "cr")],
  ["\"kw\" written `cr` inside a root", (x) => kwSites(x).some((s) => s.i > 0 && s.letters === "cr")],
  ["\"b\" written `pb`", (x) => x.grp.some((g) => g[0] === "pb" && sole(x, g)?.[0] === "b")],
  ["Root-final `of` for \"v\"", (x) => x.snd.at(-1)?.[0] === "v" && /of$/.test(x.root)],
  ["Root-final `ge` for hard \"g\"", (x) => x.snd.at(-1)?.[0] === "g" && /ge$/.test(x.root)],
  ["Root-final `ce` for \"sh\"", (x) => x.snd.at(-1)?.[0] === "ʃ" && x.grp.at(-1)?.[0] === "ce"],
  ["`chi`/`tsh`/`se` for \"sh\" before a consonant", shBeforeCons],
];
const union = (x: R) => ROWS.some(([, f]) => f(x));
say(`# Generated words, seeds 0-${N - 1}, generateWord({ seed, trace: true }), default config`);
say(`\n## #486 group A (words)\n| Row | main | rule3 | main example |\n|---|---:|---:|---|`);
for (const [name, f] of ROWS) {
  const b = rows.filter((x) => f(x.b)), r = rows.filter((x) => f(x.r));
  say(`| ${name} | ${b.length} | ${r.length} | ${b.slice(0, 1).map((x) => lab(x.id, x.b)).join("")}${r.length ? ` / rule3 ex: ${r.slice(0, 2).map((x) => lab(x.id, x.r)).join(", ")}` : ""} |`);
}
say(`| Union | ${rows.filter((x) => union(x.b)).length} | ${rows.filter((x) => union(x.r)).length} | |`);

say(`\n## #619 root starts (root letters / whole word)`);
for (const st of ["kh", "ph", "pf", "gn"]) {
  const c = (k: "b" | "r") => [rows.filter((x) => x[k].root.startsWith(st)).length, rows.filter((x) => x[k].w.startsWith(st)).length];
  const [bR, bW] = c("b"), [rR, rW] = c("r");
  say(`- \`${st}\`: main ${bR} roots / ${bW} words; rule3 ${rR} / ${rW}. rule3 ex: ${rows.filter((x) => x.r.root.startsWith(st)).slice(0, 3).map((x) => lab(x.id, x.r)).join(", ")}`);
}

const changed = rows.filter((x) => x.b.w !== x.r.w);
const rootChanged = rows.filter((x) => x.b.root !== x.r.root);
const soundsChanged = rows.filter((x) => x.b.lex !== x.r.lex);
const prChanged = rows.filter((x) => x.b.pr !== x.r.pr);
say(`\n## How much changes`);
say(`- words whose spelling changes: ${changed.length} (${(100 * changed.length / N).toFixed(2)}%)`);
say(`- root base spelling changes: ${rootChanged.length}`);
say(`- root sounds (lexical root syllables) change: ${soundsChanged.length}; pronunciation changes: ${prChanged.length}`);
for (const x of soundsChanged.slice(0, 8)) say(`   sounds: ${x.id} main ${x.b.w} [${x.b.lex}] -> rule3 ${x.r.w} [${x.r.lex}]`);
for (const x of prChanged.filter((x) => x.b.lex === x.r.lex).slice(0, 8)) say(`   pr only: ${x.id} main ${x.b.w} ${respell(x.b.pr)} -> rule3 ${x.r.w} ${respell(x.r.pr)}; suffix ${x.b.suf} -> ${x.r.suf}`);
const sufChanged = rows.filter((x) => x.b.suf !== x.r.suf);
say(`- written suffix changes: ${sufChanged.length}`);

// seeded shuffle
let st = 20261221; const rnd = () => ((st = (st * 1103515245 + 12345) >>> 0) / 2 ** 32);
const pick = [...changed].map((x) => [rnd(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, 20).map(([, x]) => x).sort((a, b) => a.id - b.id);
say(`\n## 20 random changed words (main -> rule3), sounds as respelling`);
say(`| seed | sounds | main | rule3 |\n|---:|---|---|---|`);
for (const x of pick) say(`| ${x.id} | ${respell(x.b.pr)}${x.b.pr !== x.r.pr ? ` / ${respell(x.r.pr)}` : ""} | \`${x.b.w}\` | \`${x.r.w}\` |`);

// which one-sound pairs gain / lose most (by letters + sound, plain)
const use = (k: "b" | "r") => { const m = new Map<string, number>(); for (const x of rows) for (const g of x[k].grp) { if (g[1].length !== 1) continue; const key = `${g[0]} ${x[k].snd[g[1][0]][0]}`; m.set(key, (m.get(key) ?? 0) + 1); } return m; };
const ub = use("b"), ur = use("r");
const keys = new Set([...ub.keys(), ...ur.keys()]);
const delta = [...keys].map((k) => [k, (ur.get(k) ?? 0) - (ub.get(k) ?? 0)] as const);
say(`\n## One-sound pair use, biggest changes (letters sound: main -> rule3)`);
say(`gains: ${delta.filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, d]) => `${k}: ${ub.get(k) ?? 0}->${ur.get(k)}`).join("; ")}`);
say(`losses: ${delta.filter(([, d]) => d < 0).sort((a, b) => a[1] - b[1]).slice(0, 25).map(([k, d]) => `${k}: ${ub.get(k)}->${ur.get(k) ?? 0}`).join("; ")}`);
const newPairs = [...ur].filter(([k]) => !ub.has(k));
say(`pairs rule3 uses that main never does: ${newPairs.map(([k, n]) => `${k}:${n}`).join("; ") || "none"}`);

// words using any pair rule3 removes (end-keyed as the table keys it)
const rule3 = fitArm(loadAligned(), "rule3");
const keyed = (x: R) => x.grp.filter((g) => g[1].length === 1).map((g) => {
  const i = g[1][0], s = x.snd[i];
  return `${g[0]} ${i === x.snd.length - 1 ? `${s[0]}${s[3] ? "+" : "-"}$` : s[0]}`;
});
const usesDropped = (x: R) => keyed(x).filter((k) => rule3.dropped.has(k));
const bd = rows.filter((x) => usesDropped(x.b).length), rd = rows.filter((x) => usesDropped(x.r).length);
say(`\n## Words whose root uses a removed pair: main ${bd.length}, rule3 ${rd.length}`);
const byKey = new Map<string, number>(); for (const x of bd) for (const k of usesDropped(x.b)) byKey.set(k, (byKey.get(k) ?? 0) + 1);
say(`main, by pair: ${[...byKey].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => `${k}:${n}`).join("  ")}`);
const rByKey = new Map<string, number>(); for (const x of rd) for (const k of usesDropped(x.r)) rByKey.set(k, (rByKey.get(k) ?? 0) + 1);
say(`rule3, by pair (end-key fallbacks): ${[...rByKey].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, n]) => `${k}:${n}`).join("  ")}; ex ${rd.slice(0, 4).map((x) => lab(x.id, x.r)).join(", ")}`);
