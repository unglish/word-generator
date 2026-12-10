// Review packet: BEFORE=<src> PREV=<src> AFTER=<src> OUT=<dir> tsx packet.mts
import { mkdirSync, writeFileSync } from "node:fs";
const FIRST = 2_604_000, N = 4_000;
const OUT = process.env.OUT!;
mkdirSync(OUT, { recursive: true });
type Group = { letters: string; sounds: string[]; slots: string[]; weights?: [string, number][] };
interface Entry { seed: number; word: string; root: string; sounds: string; groups: Group[]; pron: string }
async function sample(src: string): Promise<Entry[]> {
  const { createGenerator, englishConfig } = await import(`${src}/index.ts`);
  const doubling = { ...englishConfig.doubling }; delete doubling.medialOnset;
  const gen = createGenerator({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });
  const out: Entry[] = [];
  for (let seed = FIRST; seed < FIRST + N; seed++) {
    const w = gen.generateWord({ seed, trace: true });
    const sp = w.trace.baseSpelling;
    const sel = new Map(w.trace.graphemeSelections.map((x: any) => [x.index, x]));
    const groups: Group[] = [];
    sp.units.forEach((u: any, i: number) => {
      const sound = sp.phones[i].soundAtSpelling, slot = sp.phones[i].segment;
      if (u.selected) groups.push({ letters: u.selected, sounds: [sound], slots: [slot], weights: (sel.get(i) as any)?.weights });
      else { groups.at(-1)!.sounds.push(sound); groups.at(-1)!.slots.push(slot); }
    });
    const root = w.lexical.root.map((s: any) => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join(" ")).join(" . ");
    out.push({ seed, word: w.written.clean, root: sp.surface, sounds: root, groups, pron: w.pronunciation ?? "" });
  }
  return out;
}
const show = (e: Entry) => e.groups.map((g) => `${g.letters}=${g.sounds.join("+")}`).join(" ");
const hasX = (e: Entry) => /x/.test(e.word);
const draw = (g: Group) => (g.weights ?? []).filter(([, p]) => p >= 0.005).map(([l, p]) => `${l} ${(100 * p).toFixed(1)}%`).join(", ");
/** /k s/ and /g z/ in a root: the letters, the letter before, where it sits, and the draw at the first sound. */
const sites = (e: Entry) => {
  const flat = e.groups.flatMap((g, gi) => g.sounds.map((s, k) => ({ s, g, gi, first: k === 0 })));
  const found: { window: string; letters: string; x: boolean; before: string; pos: string; group: Group }[] = [];
  for (let i = 0; i + 1 < flat.length; i++) {
    const w = `${flat[i].s} ${flat[i + 1].s}`;
    if (w !== "k s" && w !== "g z") continue;
    const letters = flat[i].g === flat[i + 1].g ? flat[i].g.letters : flat[i].g.letters + flat[i + 1].g.letters;
    const prev = flat[i].first ? e.groups[flat[i].gi - 1] : undefined;
    const beforeLetter = prev ? prev.letters.slice(-1) : flat[i].first ? "^" : "?";
    const after = flat[i + 2];
    found.push({ window: w, letters, x: /x/.test(letters), before: beforeLetter, pos: !after ? "end" : after.g.slots[after.g.sounds.indexOf(after.s)] === "nucleus" ? "before a vowel" : "before a consonant", group: flat[i].g });
  }
  return found;
};
const before = await sample(process.env.BEFORE!);
const prev = await sample(process.env.PREV!);
const after = await sample(process.env.AFTER!);
const L: string[] = [];
L.push(`# Join table review packet, corrected (#604 W5)`, "",
  `Trigram config (no legacy stage), seeds ${FIRST} to ${FIRST + N - 1}, through the public generator with \`trace: true\`.`, "",
  `- **Before**: origin/main \`047624cd\`.`, `- **Previous**: \`fbdd3011\`, the first join table.`, `- **After**: the corrected join table on \`feat/604-x-join-table\`.`, "",
  `Root selection reads written length, so a paired seed can hold other sounds after a change. "Same sounds" marks the seeds where it does not.`, "");
const kinds = (list: Entry[]) => {
  const t: Record<string, [number, number]> = {};
  for (const e of list) for (const s of sites(e)) {
    const cls = s.before === "^" ? "start" : "aeiouy".includes(s.before) ? "vowel letter" : s.before === "n" ? "n" : s.before === "r" ? "r" : "other consonant letter";
    for (const key of [`${cls}, ${s.pos}`, `${cls}`, "all"]) { (t[key] ??= [0, 0])[1]++; if (s.x) t[key][0]++; }
  }
  return t;
};
const kb = kinds(before), kp = kinds(prev), ka = kinds(after);
const cell = (t: Record<string, [number, number]>, k: string) => t[k] ? `${t[k][0]} of ${t[k][1]}` : "0 of 0";
L.push(`## Summary`, "", `| | Before | Previous | After |`, `| --- | ---: | ---: | ---: |`,
  `| Words with an x | ${before.filter(hasX).length} | ${prev.filter(hasX).length} | ${after.filter(hasX).length} |`);
for (const k of [...new Set([...Object.keys(kb), ...Object.keys(kp), ...Object.keys(ka)])].sort()) L.push(`| /k s/ or /g z/ written x: after ${k} | ${cell(kb, k)} | ${cell(kp, k)} | ${cell(ka, k)} |`);
L.push("");
const xList = (label: string, list: Entry[]) => {
  const xs = list.filter(hasX);
  L.push(`## Every word with an x, ${label}: ${xs.length} of ${N}`, "", "| Seed | Word | Sounds | Root letters = sounds |", "| ---: | --- | --- | --- |");
  for (const e of xs) L.push(`| ${e.seed} | ${e.word} | /${e.pron}/ | ${show(e)} |`);
  L.push("");
};
xList("after", after);
xList("before", before);
xList("previous (fbdd3011, for comparison)", prev);
L.push(`## Every /k s/ or /g z/ after the change that is not written x`, "", "| Seed | Word | Sounds | Root letters = sounds | Letter before, place | The draw at the first sound |", "| ---: | --- | --- | --- | --- | --- |");
for (const e of after) for (const s of sites(e)) if (!s.x) L.push(`| ${e.seed} | ${e.word} | /${e.pron}/ | ${show(e)} | ${s.before}, ${s.pos} | ${draw(s.group)} |`);
L.push("");
L.push("## 20 unfiltered paired seeds, in order", "", "| Seed | Before | Previous | After | Sounds (after) | Same sounds as before |", "| ---: | --- | --- | --- | --- | --- |");
for (let k = 0; k < 20; k++) L.push(`| ${after[k].seed} | ${before[k].word} | ${prev[k].word} | ${after[k].word} | /${after[k].pron}/ | ${before[k].sounds === after[k].sounds ? "yes" : "no"} |`);
L.push("");
// Every paired seed with the same sounds and another spelling.
const changed = after.map((a, k) => ({ a, b: before[k] })).filter(({ a, b }) => a.sounds === b.sounds && a.root !== b.root);
const differs = after.filter((a, k) => a.sounds !== before[k].sounds).length;
L.push(`## Every paired seed with the same sounds and another spelling: ${changed.length} of ${N}`, "",
  `${differs} more seeds hold other sounds after the change (root selection) and are not listed. The draw is the after side's, at the first group that differs.`, "",
  "| Seed | Before | After | Sounds | Before root | After root | The draw (after) |", "| ---: | --- | --- | --- | --- | --- | --- |");
for (const { a, b } of changed) {
  let i = 0; while (a.groups[i] && b.groups[i] && a.groups[i].letters === b.groups[i].letters && a.groups[i].sounds.length === b.groups[i].sounds.length) i++;
  L.push(`| ${a.seed} | ${b.word} | ${a.word} | /${a.pron}/ | ${show(b)} | ${show(a)} | at /${a.groups[i]?.sounds[0] ?? ""}/: ${a.groups[i] ? draw(a.groups[i]) : ""} |`);
}
L.push("");
const pairCounts = (list: Entry[]) => {
  const m = new Map<string, Entry[]>();
  for (const e of list) for (const g of e.groups) if (g.sounds.length === 2) { const key = `${g.letters} /${g.sounds.join(" ")}/`; (m.get(key) ?? m.set(key, []).get(key)!).push(e); }
  return m;
};
const pb = pairCounts(before), pp = pairCounts(prev), pa = pairCounts(after);
const n = (m: Map<string, Entry[]>, k: string) => m.get(k)?.length ?? 0;
const keys = [...new Set([...pb.keys(), ...pp.keys(), ...pa.keys()])].sort((x, y) => Math.abs(n(pa, y) - n(pb, y)) - Math.abs(n(pa, x) - n(pb, x)) || (x < y ? -1 : 1));
L.push("## Two-sound pairs: words that hold each", "", "| Pair | Before | Previous | After |", "| --- | ---: | ---: | ---: |");
for (const key of keys) L.push(`| ${key} | ${n(pb, key)} | ${n(pp, key)} | ${n(pa, key)} |`);
L.push("");
L.push("## Largest movers from before to after, with traces (after)", "");
for (const key of keys.filter((k) => n(pa, k) !== n(pb, k)).slice(0, 8)) {
  L.push(`### ${key}: ${n(pb, key)} before, ${n(pp, key)} previous, ${n(pa, key)} after`, "");
  for (const e of (pa.get(key) ?? []).slice(0, 8)) {
    const g = e.groups.find((g) => g.sounds.length === 2 && `${g.letters} /${g.sounds.join(" ")}/` === key)!;
    L.push(`- ${e.seed} **${e.word}** /${e.pron}/ (${show(e)}); the draw at /${g.sounds[0]}/: ${draw(g)}`);
  }
  L.push("");
}
writeFileSync(`${OUT}/packet.md`, L.join("\n"));
writeFileSync(`${OUT}/after-x-words.txt`, after.filter(hasX).map((e) => `${e.seed}\t${e.word}\t/${e.pron}/\t${show(e)}`).join("\n") + "\n");
writeFileSync(`${OUT}/changed.tsv`, changed.map(({ a, b }) => `${a.seed}\t${b.word}\t${a.word}\t/${a.pron}/`).join("\n") + "\n");
console.log(JSON.stringify({ before: before.filter(hasX).length, prev: prev.filter(hasX).length, after: after.filter(hasX).length, changed: changed.length, differs }));
for (const k of Object.keys(ka).sort()) console.log(k.padEnd(44), cell(kb, k).padEnd(12), cell(kp, k).padEnd(12), cell(ka, k));
