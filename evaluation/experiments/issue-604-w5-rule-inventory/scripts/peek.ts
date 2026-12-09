// Scratch breakdowns used while checking detectors. bun peek.ts <fixed.jsonl> <aligned.jsonl> <what>
import { loadFixed, loadDict, lastSyl, groupIs, SHORT } from "./views.ts";
const fx = loadFixed(process.argv[2]); const dict = loadDict(process.argv[3]); const what = process.argv[4];
const sources = [["legacy", fx.legacy], ["trigram", fx.other], ["dict", dict]] as const;
if (what === "final-fslzk") for (const [name, vs] of sources) {
  const by: Record<string, Record<string, number>> = {};
  for (const v of vs) {
    if (lastSyl(v) !== 0) continue;
    const nuc = v.sounds.filter((s) => s.slot === "nucleus"), coda = v.sounds.filter((s) => s.slot === "coda");
    if (nuc.length !== 1 || !SHORT.has(nuc[0].s) || coda.length !== 1 || !"f s l z k".split(" ").includes(coda[0].s)) continue;
    const last = v.groups.at(-1)!; if (!groupIs(v, last, coda[0].s)) continue;
    (by[coda[0].s] ??= {})[last[0]] = (by[coda[0].s][last[0]] ?? 0) + 1;
  }
  console.log(name, JSON.stringify(by));
}
