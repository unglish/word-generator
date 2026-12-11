// #536, /k/ written ch, on its own sample (S3 of acceptance.ts): generateWords(20000, { seed: 20261123, morphology: true,
// trace: true }), rebuilt as generateWord({ rand }) on one seeded stream. Lists every hit with its context, and for each
// context asks the dictionary how the letters `ch` read there: of the aligned roots whose `ch` sits in the same place
// (root start, inside after an s, inside, root end) before the same next letter, how many say /k/.
//   REPO=<checkout> SHA=<commit> ALIGNED=<aligned.jsonl> bun ch536.ts --out <dir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const R = process.env.REPO!, SHA = process.env.SHA ?? "unknown";
const arg = (n: string, f: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : f; };
const OUT = arg("out", "."); mkdirSync(OUT, { recursive: true });
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const GENS: [string, any][] = [["today", createGenerator(englishConfig)], ["fitted-pair-trigram", createGenerator({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling })]];

// Dictionary: how `ch` reads, by place and next letter.
type Place = "start" | "inside" | "after s" | "end";
const reads = new Map<string, { k: number; all: number; kEx: string[]; otherEx: string[] }>();
const key = (place: Place, next: string) => `${place} ${next}`;
for (const line of readFileSync(process.env.ALIGNED!, "utf8").trim().split("\n")) {
  const r = JSON.parse(line); const pairs = r.pairs as any[];
  pairs.forEach((p, i) => {
    if (p.letters !== "ch") return;
    const prev = (pairs[i - 1]?.letters ?? "").slice(-1);
    const place: Place = i === 0 ? "start" : i === pairs.length - 1 ? "end" : prev === "s" ? "after s" : "inside";
    const next = pairs[i + 1]?.letters[0] ?? "$";
    const k = key(place, place === "end" ? "$" : next);
    const e = reads.get(k) ?? { k: 0, all: 0, kEx: [], otherEx: [] }; reads.set(k, e);
    e.all++;
    const isK = p.sounds.length === 1 && p.sounds[0].sound === "k";
    if (isK) { e.k++; if (e.kEx.length < 4) e.kEx.push(r.spelling); } else if (e.otherEx.length < 3) e.otherEx.push(`${r.spelling} /${p.sounds.map((s: any) => s.sound).join(" ")}/`);
  });
}

// Generator: the same root reading as acceptance.ts (letters grouped by the unit that owns them).
function groupsOf(w: any) {
  const b = w.trace.baseSpelling; const out: [string, number[], string][] = [];
  for (const cell of b.cells) {
    const o = cell.origin;
    const owners = o.kind === "selection" || o.kind === "licensed" ? [o.unitId] : o.spellingUnitId !== undefined ? [o.spellingUnitId] : [...o.sourceUnitIds].sort((x: number, y: number) => x - y);
    const phones = owners.flatMap((u: number) => b.units[u]?.phoneIds ?? []); const k = owners.join(",");
    const last = out.at(-1); if (last && last[2] === k) last[0] += cell.text; else out.push([cell.text, phones, k]);
  }
  return { sounds: b.phones.map((p: any) => ({ s: p.soundAtSpelling, slot: p.segment })), groups: out, surface: b.surface as string };
}
const hits: Record<string, any[]> = {}; const kSites: Record<string, number> = {};
let dictK = 0, dictKch = 0;
for (const line of readFileSync(process.env.ALIGNED!, "utf8").trim().split("\n")) for (const p of JSON.parse(line).pairs) if (p.sounds.length === 1 && p.sounds[0].sound === "k") { dictK++; if (p.letters === "ch") dictKch++; }
for (const [name, g] of GENS) {
  const rand = createSeededRng(20261123); hits[name] = []; kSites[name] = 0;
  for (let i = 0; i < 20000; i++) {
    const w = g.generateWord({ rand, trace: true, morphology: true });
    const r = groupsOf(w); let off = 0;
    r.groups.forEach((gr, j) => {
      const at = off; off += gr[0].length;
      if (gr[1].length === 1 && r.sounds[gr[1][0]]?.s === "k") kSites[name]++;
      if (gr[0] !== "ch" || gr[1].length !== 1 || r.sounds[gr[1][0]]?.s !== "k") return;
      const place: Place = j === 0 ? "start" : j === r.groups.length - 1 ? "end" : r.surface[at - 1] === "s" ? "after s" : "inside";
      const next = place === "end" ? "$" : r.surface[at + 2] ?? "$";
      const d = reads.get(key(place, next));
      hits[name].push({ draw: i + 1, word: w.written.clean, sounds: w.pronunciation, root: r.surface, place, next, slot: r.sounds[gr[1][0]].slot, dict: d ? { k: d.k, all: d.all, kEx: d.kEx, otherEx: d.otherEx } : null });
    });
  }
}
const share = (d: any) => d ? `${d.k} of ${d.all}` : "0 of 0";
const verdict = (d: any) => !d || d.all === 0 ? "no: English has no ch here" : d.k / d.all >= 2 / 3 ? "yes" : d.k / d.all >= 1 / 3 ? "mixed" : d.k > 0 ? "rarely" : "no";
const L = [`# #536: /k/ written ch`, "", `Made at \`${SHA}\`. Sample S3: \`generateWords(20000, { seed: 20261123, morphology: true, trace: true })\`, rebuilt on one seeded stream. Dictionary: the aligned corpus (${[...reads.values()].reduce((a, b) => a + b.all, 0)} \`ch\` letter pairs). "Reads as /k/" = of the dictionary roots with \`ch\` in the same place (root start, inside after an s, inside, root end) before the same next letter, how many say /k/. Verdict: yes at two thirds or more, mixed from one third, rarely below a third, no at none.`, ""];
for (const [name] of GENS) {
  const hs = hits[name]; const words = new Set(hs.map((h) => h.draw)).size;
  const byV: Record<string, number> = {}; for (const h of hs) byV[verdict(h.dict)] = (byV[verdict(h.dict)] ?? 0) + 1;
  L.push(`## ${name}`, "", `Words with /k/ written ch: ${words}. Sites: ${hs.length} of ${kSites[name]} one-sound /k/ sites in the roots (${(100 * hs.length / kSites[name]).toFixed(1)}%; the dictionary: ${dictKch} of ${dictK}, ${(100 * dictKch / dictK).toFixed(1)}%). Onset sites: ${hs.filter((h) => h.slot === "onset").length}.`, "",
    `Reads as /k/ in English, by site: ${Object.entries(byV).sort().map(([k, v]) => `${k}: ${v}`).join("; ")}.`, "");
  const ctx: Record<string, { n: number; d: any; ex: string[] }> = {};
  for (const h of hs) { const k = key(h.place, h.next); const c = (ctx[k] ??= { n: 0, d: h.dict, ex: [] }); c.n++; if (c.ex.length < 3) c.ex.push(h.word); }
  L.push("| Place, next letter | Sites | English ch read /k/ there | English examples /k/ | English examples other | Sample examples |", "| --- | ---: | ---: | --- | --- | --- |",
    ...Object.entries(ctx).sort((a, b) => b[1].n - a[1].n).map(([k, c]) => `| ${k} | ${c.n} | ${share(c.d)} | ${c.d?.kEx.join(", ") ?? ""} | ${c.d?.otherEx.join(", ") ?? ""} | ${c.ex.join(", ")} |`), "");
  L.push("Every site, in draw order:", "", "| Draw | Word | Sounds | Root letters | Place, next | English ch read /k/ there | Verdict |", "| ---: | --- | --- | --- | --- | ---: | --- |",
    ...hs.map((h) => `| ${h.draw} | ${h.word} | /${h.sounds}/ | ${h.root} | ${h.place}, ${h.next} | ${share(h.dict)} | ${verdict(h.dict)} |`), "");
}
writeFileSync(`${OUT}/ch536.md`, L.join("\n"));
writeFileSync(`${OUT}/ch536.json`, JSON.stringify(hits, null, 1));
console.log(Object.entries(hits).map(([n, h]) => `${n}: ${new Set(h.map((x: any) => x.draw)).size} words, ${h.length} sites`).join("\n"));
