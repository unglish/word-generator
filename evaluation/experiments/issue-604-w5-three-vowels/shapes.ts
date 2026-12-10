// Three or more vowel letters across a root-suffix join (#604 W5): count by shape, with dictionary precedent.
//   bun shapes.ts <collected.jsonl> <cmudict.dict> [label]
import { readFileSync } from "node:fs";
const [file, cmu, label = ""] = process.argv.slice(2);
const V = /[aeiouy]/;
const tail = (s: string) => { let i = s.length; while (i > 0 && V.test(s[i - 1])) i--; return s.slice(i); };
const head = (s: string) => { let i = 0; while (i < s.length && V.test(s[i])) i++; return s.slice(0, i); };
const dict = readFileSync(cmu, "utf8").split("\n").map((l) => l.split(" ")[0].replace(/\(\d+\)$/, "")).filter((w) => /^[a-z]+$/.test(w));
const words = [...new Set(dict)];
type Row = { n: number; ex: string[]; sounds: Map<string, number>; suffixes: Set<string> };
const out: Record<string, { total: number; shapes: Map<string, Row> }> = {};
let suffixed = 0;
for (const line of readFileSync(file, "utf8").split("\n")) {
  if (!line) continue;
  const r = JSON.parse(line);
  if (!r.suffix) continue;
  suffixed++;
  for (const w of ["legacy", "other"] as const) {
    const parts: string[] = r[w].parts.map((p: string) => p.toLowerCase());
    const root = parts.at(-2) ?? "", sfx = parts.at(-1) ?? "";
    const t = tail(root), h = head(sfx);
    if (!t || !h || t.length + h.length < 3) continue;
    const shape = `${t}·${h}`;
    const o = (out[w] ??= { total: 0, shapes: new Map() });
    o.total++;
    const row = o.shapes.get(shape) ?? { n: 0, ex: [], sounds: new Map(), suffixes: new Set<string>() };
    row.suffixes.add(sfx);
    row.n++;
    const groups = r[w].groups as [string, number[]][];
    const last = groups.at(-1);
    const snd = last ? last[1].map((i: number) => r.sounds[i].s).join(" ") : "?";
    row.sounds.set(snd, (row.sounds.get(snd) ?? 0) + 1);
    if (row.ex.length < 4) row.ex.push(`${parts.join("·")} /${r.pron}/`);
    o.shapes.set(shape, row);
  }
}
/** Dictionary words that end in the same join: the root's final vowel letters, then the whole suffix as written. */
const precedent = (shape: string, suffixes: Set<string>) => {
  const t = shape.split("·")[0];
  const hits = words.filter((x) => [...suffixes].some((sfx) => x.endsWith(t + sfx) && x.length > (t + sfx).length && !V.test(x[x.length - (t + sfx).length - 1])));
  return { n: hits.length, ex: hits.sort((a, b) => a.length - b.length).slice(0, 4) };
};
console.log(`# Three vowel letters at the join ${label}\n\n${suffixed} suffixed words of 50,000 seeds from 3604000, sounds held fixed. y counts as a vowel letter. Dictionary column: CMU spellings that end in the same join, a consonant letter then the root's final vowel letters then one of the same suffixes as written (${words.length} spellings).\n`);
for (const w of ["legacy", "other"] as const) {
  const o = out[w];
  console.log(`## ${w === "other" ? "fitted-pair-trigram" : "legacy (default)"}: ${o.total} words\n\n| Shape | Words | Root's last sounds | Same join in the dictionary | Dictionary examples | Examples |\n| --- | ---: | --- | ---: | --- | --- |`);
  for (const [shape, row] of [...o.shapes].sort((a, b) => b[1].n - a[1].n)) {
    const p = precedent(shape, row.suffixes);
    const snd = [...row.sounds].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, n]) => `/${s}/ ${n}`).join(", ");
    console.log(`| \`${shape}\` | ${row.n} | ${snd} | ${p.n} | ${p.ex.join(", ")} | ${row.ex.slice(0, 3).join("; ")} |`);
  }
  console.log();
}
