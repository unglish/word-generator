// Spell short roots ending in /ʊ/ with each arm's fitted tables, to see where the writer finds no spelling.
import { readFileSync } from "node:fs";
import { buildWriter } from "../rule3/lib.ts";
import { writeRoot } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/core/writers/registry.ts";
import { createSeededRng } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/utils/random.ts";
import { englishConfig } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/config/english.ts";
const dir = new URL("./tables/", import.meta.url).pathname;
const load = (arm: string, f: string) => JSON.parse(readFileSync(`${dir}${arm}/${f}.json`, "utf8"));
const P = (s: string) => englishConfig.phonemes.find(p => p.sound === s)!;
const roots: string[][] = [["ʊ"], ["k", "ʊ"], ["p", "ʊ"], ["ʃ", "ʊ"], ["ʊ", "k"]];
for (const arm of ["main", "perkey", "pooled"]) {
  const w = buildWriter({ bigram: load(arm, "fitted-pair-bigram-v2"), trigram: load(arm, "fitted-pair-trigram-v2"), joins: load(arm, "fitted-pair-join-v1") });
  for (const r of roots) {
    const outs: string[] = [];
    for (let seed = 0; seed < 8; seed++) {
      const nuc = r.findIndex(s => s === "ʊ");
      const syl = { onset: r.slice(0, nuc).map(P), nucleus: [P("ʊ")], coda: r.slice(nuc + 1).map(P), stress: "ˈ" as const };
      try { outs.push(writeRoot(w, { syllables: [syl], rand: createSeededRng(seed) }).written.clean); } catch (e) { outs.push("ERR"); }
    }
    console.log(arm, r.join(" "), outs.join(","));
  }
}
