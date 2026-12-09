// Candidate letter-only detectors: which listed words each catches, its rate on the 5,000 generated roots (trigram,
// bigram), and its rate on the dictionary's own root spellings with the target's word family (first five letters) held out.
import { createHash } from "node:crypto";
import { aligned, readSpellings, rootOf, SEEDS, shipped, spellTraced } from "./common.ts";
import { grams } from "./attribute.ts";
const spellings: string[] = await readSpellings();
const family = (s: string) => createHash("sha256").update(`writer-family-fold-v1:${s.slice(0, 5)}`).digest().readUInt32BE(0) % 10;
const ref = (k: number) => { const t = new Map<string, number>(), f = Array.from({ length: 10 }, () => new Map<string, number>());
  for (const s of spellings) for (const g of new Set(grams(s, k))) { t.set(g, (t.get(g) ?? 0) + 1); f[family(s)].set(g, (f[family(s)].get(g) ?? 0) + 1); }
  return (g: string, fold?: number) => (t.get(g) ?? 0) - (fold === undefined ? 0 : f[fold].get(g) ?? 0); };
const r3 = ref(3), r4 = ref(4);
const DET: Record<string, (s: string, fold?: number) => boolean> = {
  "3-gram seen in 0 spellings (D1)": (s, f) => grams(s, 3).some((g) => r3(g, f) < 1),
  "3-gram seen in <3": (s, f) => grams(s, 3).some((g) => r3(g, f) < 3),
  "3-gram seen in <5": (s, f) => grams(s, 3).some((g) => r3(g, f) < 5),
  "4-gram seen in 0": (s, f) => grams(s, 4).some((g) => r4(g, f) < 1),
  "4-gram seen in 0 with a 3-gram in <20": (s, f) => grams(s, 4).some((g) => r4(g, f) < 1 && (r3(g.slice(0, 3), f) < 20 || r3(g.slice(1), f) < 20)),
  "4-gram seen in 0 with a 3-gram in <50": (s, f) => grams(s, 4).some((g) => r4(g, f) < 1 && (r3(g.slice(0, 3), f) < 50 || r3(g.slice(1), f) < 50)),
};
const listed = "cousewled criteearn sosimed calvamipant lonwhal dinues potshle awrway hearchhow newrtern tranaerv".split(" ");
const gen: Record<string, string[]> = { trigram: [], bigram: [] };
for (const seed of SEEDS(604000, 5000)) { const root = rootOf(seed); for (const w of ["trigram", "bigram"]) gen[w].push(spellTraced(shipped[w], root, seed).clean); }
const dict = [...new Set(aligned.map((r) => r.spelling))];
console.log("| Detector | Listed words caught | Trigram, 5,000 generated | Bigram, 5,000 generated | Dictionary roots, family held out |\n| --- | --- | ---: | ---: | ---: |");
for (const [name, f] of Object.entries(DET)) {
  const caught = listed.filter((w) => f(w));
  const rate = (xs: string[], fold?: (s: string) => number) => (100 * xs.filter((s) => f(s, fold?.(s))).length / xs.length).toFixed(1) + "%";
  console.log(`| ${name} | ${caught.length}/11: ${caught.join(", ")} | ${rate(gen.trigram)} | ${rate(gen.bigram)} | ${rate(dict, family)} |`);
}
