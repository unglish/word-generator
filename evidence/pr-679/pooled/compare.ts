// origin/main vs per-key branch (b8be2492) vs pooled branch head, seeds 0-199999, generateWord({ seed, trace: true }).
// usage (from the repo): node --import tsx compare.ts > compare.out ; writes pr-examples.md
import { readFileSync, writeFileSync } from "node:fs";
import { respell } from "../verify/lib-main.ts";
const S = new URL("../", import.meta.url).pathname;
interface R { w: string; pr: string; root: string; snd: [string, number, string, number][]; grp: [string, number[]][]; lex: string; suf: string | null }
const load = (files: string[]) => files.flatMap((f) => readFileSync(S + f, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l) as { id: number; x: R }))
  .sort((a, b) => a.id - b.id);
const main = load([0, 1, 2, 3].map((i) => `verify/parts/main-${i}.jsonl`));
const perKey = load([0, 1, 2, 3].map((i) => `verify/parts/branch-${i}.jsonl`));
const pooled = load([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `pooled/parts/branch-${i}.jsonl`));
const N = main.length;
if (perKey.length !== N || pooled.length !== N || pooled.some((p, i) => p.id !== main[i].id || perKey[i].id !== p.id)) throw new Error("misaligned");
const arms: [string, R[]][] = [["main", main.map((x) => x.x)], ["per-key", perKey.map((x) => x.x)], ["pooled", pooled.map((x) => x.x)]];
const say = (s: string) => console.log(s);
const lab = (id: number, x: R) => `${id} \`${x.w}\` "${respell(x.pr)}"`;
const sole = (x: R, g: [string, number[]]) => (g[1].length === 1 ? x.snd[g[1][0]] : undefined);
const isLast = (x: R, g: [string, number[]]) => g[1].includes(x.snd.length - 1);
const pairLetters = (x: R, i: number) => x.grp.filter((g) => g[1].includes(i) || g[1].includes(i + 1)).map((g) => g[0]).join("");
const kwSites = (x: R) => x.snd.flatMap((s, i) => (s[0] === "k" && x.snd[i + 1]?.[0] === "w" ? [{ i, letters: pairLetters(x, i) }] : []));
const nextSound = (x: R, g: [string, number[]]) => x.snd[g[1].at(-1)! + 1];
const shBeforeCons = (x: R) => x.grp.some((g) => { const s = sole(x, g); if (s?.[0] !== "ʃ" || !["chi", "tsh", "se"].includes(g[0])) return false; const n = nextSound(x, g); return !!n && n[2] !== "n"; });
const spells = (x: R, letters: string, sound: string, where: "end" | "inside" | "any") => x.grp.some((g) =>
  g[0] === letters && sole(x, g)?.[0] === sound && (where === "any" || (where === "end") === isLast(x, g)));
const teth = (x: R) => x.grp.some((g, i) => g[0] === "te" && sole(x, g)?.[0] === "t" && x.grp[i + 1]?.[0] === "th" && sole(x, x.grp[i + 1])?.[0] === "θ");
const ROWS: [string, (x: R) => boolean][] = [
  ["Root-initial \"kw\" written `cr`", (x) => kwSites(x).some((s) => s.i === 0 && s.letters === "cr")],
  ["\"kw\" written `cr` inside a root", (x) => kwSites(x).some((s) => s.i > 0 && s.letters === "cr")],
  ["\"b\" written `pb`", (x) => spells(x, "pb", "b", "any")],
  ["Root-final `of` for \"v\"", (x) => x.snd.at(-1)?.[0] === "v" && /of$/.test(x.root)],
  ["Root-final `ge` for hard \"g\"", (x) => x.snd.at(-1)?.[0] === "g" && /ge$/.test(x.root)],
  ["Root-final `ce` for \"sh\"", (x) => x.snd.at(-1)?.[0] === "ʃ" && x.grp.at(-1)?.[0] === "ce"],
  ["`chi`/`tsh`/`se` for \"sh\" before a consonant", shBeforeCons],
];
const LOSSES: [string, (x: R) => boolean][] = [
  ["Root-final `dd` for \"d\"", (x) => spells(x, "dd", "d", "end")],
  ["`dd` for \"d\" inside a root", (x) => spells(x, "dd", "d", "inside")],
  ["`ugh` for \"f\" (any position)", (x) => spells(x, "ugh", "f", "any")],
  ["`gh` for \"f\" (any position)", (x) => spells(x, "gh", "f", "any")],
  ["`aye` for \"eye\"", (x) => spells(x, "aye", "aɪ", "any")],
  ["`teth` for \"t-th\" (`te` t + `th` th)", teth],
  ["`ce` for \"sh\" inside a root", (x) => spells(x, "ce", "ʃ", "inside")],
];
const table = (title: string, rows: [string, (x: R) => boolean][]) => {
  say(`\n## ${title}\n| Row | ${arms.map(([n]) => n).join(" | ")} | pooled example |\n|---|${arms.map(() => "---:").join("|")}|---|`);
  for (const [name, f] of rows) {
    const hits = arms.map(([, xs]) => xs.map((x, i) => [i, x] as const).filter(([, x]) => f(x)));
    say(`| ${name} | ${hits.map((h) => h.length).join(" | ")} | ${hits[2].slice(0, 2).map(([i, x]) => lab(main[i].id, x)).join(", ")} |`);
  }
};
say(`# Generated words, seeds 0-${N - 1}, generateWord({ seed, trace: true }), default config`);
table("#486 group A (words)", ROWS);
say(`| Union | ${arms.map(([, xs]) => xs.filter((x) => ROWS.some(([, f]) => f(x))).length).join(" | ")} | |`);
table("Spellings the per-key rule lost", LOSSES);
say(`\n## Root starts (roots / words)`);
for (const st of ["kh", "ph", "pf", "gn"]) say(`- \`${st}\`: ${arms.map(([n, xs]) => `${n} ${xs.filter((x) => x.root.startsWith(st)).length} / ${xs.filter((x) => x.w.startsWith(st)).length}`).join("; ")}`);
const [, M] = arms[0], [, K] = arms[1], [, P] = arms[2];
say(`\n## How much changes`);
for (const [name, xs] of [["per-key vs main", K], ["pooled vs main", P], ["pooled vs per-key", null]] as const) {
  const a = xs ?? P, b = xs ? M : K;
  const changed = a.filter((x, i) => x.w !== b[i].w).length, sounds = a.filter((x, i) => x.lex !== b[i].lex), pr = a.filter((x, i) => x.pr !== b[i].pr).length;
  say(`- ${name}: words ${changed} (${(100 * changed / N).toFixed(2)}%), root sounds ${sounds.length}, pronunciations ${pr}`);
}
P.forEach((x, i) => { if (x.lex !== M[i].lex) say(`   sounds: ${main[i].id} main \`${M[i].w}\` "${respell(M[i].pr)}" -> pooled \`${x.w}\` "${respell(x.pr)}"`); });
// one-sound pair use by letters + plain sound
const use = (xs: R[]) => { const m = new Map<string, number>(); for (const x of xs) for (const g of x.grp) { const s = sole(x, g); if (s) m.set(`${g[0]} ${s[0]}`, (m.get(`${g[0]} ${s[0]}`) ?? 0) + 1); } return m; };
const um = use(M), uk = use(K), up = use(P);
const keys = [...new Set([...um.keys(), ...up.keys()])];
const d = keys.map((k) => [k, (up.get(k) ?? 0) - (um.get(k) ?? 0)] as const);
say(`\n## One-sound pair use vs main (main -> per-key -> pooled)`);
say(`biggest losses: ${d.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]).slice(0, 25).map(([k]) => `${k}: ${um.get(k) ?? 0}->${uk.get(k) ?? 0}->${up.get(k) ?? 0}`).join("; ")}`);
say(`pairs pooled uses that main never does: ${[...up].filter(([k]) => !um.has(k)).map(([k, n]) => `${k}:${n}`).join("; ") || "none"}`);
const back = [...uk.keys()].length; void back;
const recovered = keys.filter((k) => (um.get(k) ?? 0) > 0 && !(uk.get(k)) && (up.get(k) ?? 0) > 0);
say(`pairs per-key never used that pooled uses again: ${recovered.length}: ${recovered.sort((a, b) => (up.get(b)! - up.get(a)!)).slice(0, 30).map((k) => `${k} ${um.get(k)}->${up.get(k)}`).join("; ")}`);
// 20 random changed words main -> pooled, LCG shuffle seed 486
const changed = P.map((x, i) => i).filter((i) => P[i].w !== M[i].w);
let st = 486; const rnd = () => ((st = (st * 1103515245 + 12345) >>> 0) / 2 ** 32);
const pick = changed.map((i) => [rnd(), i] as const).sort((a, b) => a[0] - b[0]).slice(0, 20).map(([, i]) => i).sort((a, b) => a - b);
const md = [`# 20 random changed words, origin/main -> pooled branch (seeds 0-199999, shuffle seed 486)`, ``,
  `${changed.length} of ${N} words change. Sounds are a plain respelling, stressed syllable in capitals.`, ``,
  `| seed | sounds | main | pooled | per-key |`, `|---:|---|---|---|---|`,
  ...pick.map((i) => `| ${main[i].id} | ${respell(M[i].pr)}${M[i].pr !== P[i].pr ? ` / ${respell(P[i].pr)}` : ""} | \`${M[i].w}\` | \`${P[i].w}\` | \`${K[i].w}\` |`)];
writeFileSync(S + "pooled/pr-examples.md", md.join("\n") + "\n");
say("\n" + md.join("\n"));
