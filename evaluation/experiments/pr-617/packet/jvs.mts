// For each window site in a 16k dump: the table's J against what was drawn.
import { readFileSync } from "node:fs";
const W = process.env.W!;
const { createJoinOdds } = await import(`${W}/src/core/writers/fitted-pair-joins.ts`);
const { loadFittedPairJoinTable, joinBefore } = await import(`${W}/src/core/writers/fitted-pair-join-data.ts`);
const { loadFittedPairBigramTable } = await import(`${W}/src/core/writers/fitted-pair-bigram-data.ts`);
const table = loadFittedPairJoinTable(loadFittedPairBigramTable());
const odds = createJoinOdds(table);
const roots = JSON.parse(readFileSync(process.argv[2], "utf8"));
const t = new Map<string, { n: number; j: number; sumJ: number; unseenCtx: number; unseenJ: number; unseenHit: number }>();
const want = (process.argv[3] ?? "k s,g z,k ʃ,t w,l j,n j").split(",");
const detail: string[] = [];
for (const r of roots) for (let i = 0; i + 1 < r.sounds.length; i++) {
  const w = `${r.sounds[i].sound} ${r.sounds[i + 1].sound}`;
  if (!want.includes(w)) continue;
  const g = r.groups.find((g: any) => g.phones[0] === i);
  if (!g) continue; // not a decision: sound i is the second of a pair
  const b = r.sounds[i - 1];
  const before = joinBefore(b && { sound: b.sound, nucleus: b.slot === "nucleus" });
  const after = r.sounds[i + 2]?.sound;
  const J = odds.joinChance(r.sounds[i].sound, r.sounds[i + 1].sound, before, after);
  if (J === undefined) continue;
  const ctx = `${before} ${after ?? "$"}`;
  const seen = table.windows[w]?.[ctx];
  const pos = after === undefined ? "end" : "in";
  for (const key of [w, `${w} ${before}/${pos}`, ...(b?.sound === "ɚ" ? [`${w} after ɚ`] : [])]) {
    const e = t.get(key) ?? { n: 0, j: 0, sumJ: 0, unseenCtx: 0, unseenJ: 0, unseenHit: 0 };
    e.n++; e.sumJ += J; if (g.phones.length === 2) e.j++;
    if (!seen) { e.unseenCtx++; e.unseenJ += J; if (g.phones.length === 2) e.unseenHit++; }
    t.set(key, e);
  }
  if (process.env.DETAIL && w === process.env.DETAIL) detail.push(`${r.seed} ${r.word} ${ctx} cell=${JSON.stringify(seen ?? null)} J=${J.toFixed(3)} ${g.phones.length === 2 ? "JOINED " + g.letters : "split"}`);
}
console.log("window/context".padEnd(22), "sites joined  ΣJ(expected)  | unseen-context sites, joined, ΣJ");
for (const [k, e] of [...t].sort()) console.log(k.padEnd(22), String(e.n).padStart(4), String(e.j).padStart(5), e.sumJ.toFixed(1).padStart(8), "   |", e.unseenCtx, e.unseenHit, e.unseenJ.toFixed(1));
console.log(detail.join("\n"));
