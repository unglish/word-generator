// Before/after measurements for leaving letter-name roots out of the writer fit (#604 W4).
//   REPO=$PWD BEFORE=<before-tree> bun measure.ts <mode> [args]
// Roots: default generator, morphology off, held fixed, spelled through writeRoot with createSeededRng(seed).
// Modes:
//   packet START          48 roots, seeds START + 25*i: legacy, bigram and trigram before and after
//   fixed N               N roots, seeds 604000 + 25*i: changed spellings per writer, first 30 changed rows
//   supply ALIGNED N      N roots as above: roots spelled with a pair only letter-name roots supplied
//   letters N             first N generated roots (seeds 0..) whose sounds are a run of letter names
//   throws N              N roots, seeds 0..N-1, through the three fitted writers after; counts throws
import { readFileSync } from "node:fs";
import { after, before, clean, letterRuns, pairKeys, rootOf, show, soundList } from "./common.ts";
const [mode, a1, a2] = process.argv.slice(2);
const W = ["bigram", "trigram"];
if (mode === "packet") {
  const start = Number(a1);
  const lines = [`| # | Seed | Sounds | legacy | bigram before | bigram after | trigram before | trigram after |`, `| ---: | ---: | --- | --- | --- | --- | --- | --- |`];
  const changed: Record<string, number> = { bigram: 0, trigram: 0, legacy: 0 };
  for (let i = 0; i < 48; i++) {
    const seed = start + 25 * i; const root = rootOf(seed);
    const lb = clean(before, "legacy", root, seed), la = clean(after, "legacy", root, seed);
    if (lb !== la) changed.legacy++;
    const cells = W.flatMap((w) => { const b = clean(before, w, root, seed), x = clean(after, w, root, seed); if (b !== x) changed[w]++; return [b, b === x ? x : `**${x}**`]; });
    lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${la} | ${cells.join(" | ")} |`);
  }
  console.log(lines.join("\n")); console.log(`\nchanged: ${JSON.stringify(changed)}`);
} else if (mode === "fixed") {
  const n = Number(a1); const changed: Record<string, number> = { legacy: 0, control: 0, bigram: 0, trigram: 0 };
  const rows: string[] = [];
  for (let i = 0; i < n; i++) {
    const seed = 604_000 + 25 * i; const root = rootOf(seed);
    const cells: Record<string, [string, string]> = {};
    for (const w of Object.keys(changed)) { cells[w] = [clean(before, w, root, seed), clean(after, w, root, seed)]; if (cells[w][0] !== cells[w][1]) changed[w]++; }
    if (W.some((w) => cells[w][0] !== cells[w][1]) && rows.length < 30) rows.push(`| ${seed} | /${show(root)}/ | ${W.map((w) => cells[w][0] === cells[w][1] ? `${cells[w][0]} (same)` : `${cells[w][0]} → **${cells[w][1]}**`).join(" | ")} |`);
  }
  console.log(`changed of ${n}: ${JSON.stringify(changed)}\n\n| Seed | Sounds | bigram | trigram |\n| ---: | --- | --- | --- |\n${rows.join("\n")}`);
} else if (mode === "supply") {
  const aligned = readFileSync(a1, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const DROPPED = new Set("b baa c d e ems f g h i j k l ls m ms n nth o p r s t ts u v y z".split(" "));
  const keyOf = (p: any) => [p.letters, ...p.sounds.map((s: any) => s.sound)].join(" ");
  const inKept = new Set<string>(), inDropped = new Set<string>();
  // Bigram transitions too: edge = "".
  const tKept = new Set<string>(), tDropped = new Set<string>();
  for (const r of aligned) {
    const keys = r.pairs.map(keyOf); const chain = ["", ...keys, ""];
    for (const k of keys) (DROPPED.has(r.spelling) ? inDropped : inKept).add(k);
    for (let i = 1; i < chain.length; i++) (DROPPED.has(r.spelling) ? tDropped : tKept).add(`${chain[i - 1]}\t${chain[i]}`);
  }
  const only = [...inDropped].filter((k) => !inKept.has(k)).sort();
  const onlyT = new Set([...tDropped].filter((k) => !tKept.has(k)));
  console.log(`pairs only letter-name roots supply (${only.length}): ${only.map((k) => `\`${k}\``).join(", ")}`);
  console.log(`bigram transitions only letter-name roots supply: ${onlyT.size}`);
  const n = Number(a2); const onlySet = new Set(only);
  const counts: Record<string, number> = {}; const examples: Record<string, string[]> = {};
  for (let i = 0; i < n; i++) {
    const seed = 604_000 + 25 * i; const root = rootOf(seed);
    for (const [tag, t] of [["before", before], ["after", after]] as const) for (const w of W) {
      const keys = pairKeys(t, w, root, seed); const chain = ["", ...keys, ""];
      const pairHit = keys.some((k) => onlySet.has(k));
      const transHit = chain.slice(1).some((k, j) => onlyT.has(`${chain[j]}\t${k}`));
      const word = `${keys.map((k) => k.split(" ")[0]).join("")} /${show(root)}/`;
      for (const [name, hit] of [["pair", pairHit], ["transition", transHit]] as const) if (hit) {
        const key = `${w} ${tag} ${name}`; counts[key] = (counts[key] ?? 0) + 1;
        const e = (examples[key] ??= []); if (e.length < 8) e.push(word);
      }
    }
  }
  console.log(`roots of ${n}: ${JSON.stringify(counts, null, 1)}\nexamples: ${JSON.stringify(examples, null, 1)}`);
} else if (mode === "letters") {
  const want = Number(a1); const lines = ["| Seed | Sounds | Read as | bigram before | bigram after | trigram before | trigram after |", "| ---: | --- | --- | --- | --- | --- | --- |"];
  let found = 0, seed = 0; const tally: Record<string, number> = {};
  for (; found < want && seed < 400_000; seed++) {
    const root = rootOf(seed); const runs = letterRuns(soundList(root));
    if (!runs.length) continue;
    found++;
    const cells = W.flatMap((w) => { const b = clean(before, w, root, seed), x = clean(after, w, root, seed); if (runs.includes(b)) tally[`${w} before`] = (tally[`${w} before`] ?? 0) + 1; if (runs.includes(x)) tally[`${w} after`] = (tally[`${w} after`] ?? 0) + 1; return [b, x]; });
    lines.push(`| ${seed} | /${show(root)}/ | ${runs.slice(0, 3).join(", ")} | ${cells.join(" | ")} |`);
  }
  console.log(`${found} found in seeds 0..${seed - 1}; spelled as the letters themselves: ${JSON.stringify(tally)}\n\n${lines.join("\n")}`);
} else if (mode === "throws") {
  const n = Number(a1); const throws: Record<string, number> = { control: 0, bigram: 0, trigram: 0 };
  for (let seed = 0; seed < n; seed++) { const root = rootOf(seed); for (const w of Object.keys(throws)) { try { clean(after, w, root, seed); } catch { throws[w]++; } } }
  console.log(`throws on ${n} roots: ${JSON.stringify(throws)}`);
}
