// Step 0: refit on all aligned roots with today's code; compare with the shipped tables.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { ALIGNED, REPO, fitArm, loadAligned, buildWriter, syllablesOf, spellRoot } from "./lib.ts";
import { createRootSpeller } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/real-word-writer.ts";
import { englishConfig } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/config/english.ts";
import { createSeededRng } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/utils/random.ts";
import { writerSeed, foldOf } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/real-word-score.ts";
import { isLeftOutOfFit } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/writer-fit.ts";

const digest = createHash("sha256").update(readFileSync(ALIGNED, "utf8")).digest("hex");
const shipped = (n: string) => JSON.parse(readFileSync(`${REPO}/src/core/writers/data/${n}`, "utf8"));
const bi = shipped("fitted-pair-bigram-v2.json"), tri = shipped("fitted-pair-trigram-v2.json"), jo = shipped("fitted-pair-join-v1.json");
console.log("aligned digest", digest, "shipped", bi.source.alignedDigest, digest === bi.source.alignedDigest);
const roots = loadAligned();
console.log("roots", roots.length, "left out", roots.filter(isLeftOutOfFit).length, "shipped roots", bi.source.roots, "leftOut", bi.source.leftOut.roots);
console.log("fold field == foldOf(spelling) for all:", roots.every((r) => r.fold === foldOf(r.spelling)));
const t = fitArm(roots, "base");
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
console.log("bigram pairs", same(t.bigram.pairs, bi.pairs), "follows", same(t.bigram.follows, bi.follows));
console.log("trigram", same(t.trigram.pairCount, tri.pairCount), same(t.trigram.histories, tri.histories), same(t.trigram.follows, tri.follows));
console.log("joins", same(t.joins.windows, jo.windows));
// writer equivalence: injected writer with refit tables vs shipped createRootSpeller
const mine = buildWriter(t);
const shippedSpell = createRootSpeller(englishConfig);
let diff = 0, n = 0;
for (const root of roots) {
  const syl = syllablesOf(root);
  for (const rep of [0, 1]) {
    const seed = writerSeed(root.spelling, rep);
    const a = spellRoot(mine, syl, createSeededRng(seed)).clean;
    const b = shippedSpell(syl, createSeededRng(seed));
    n++; if (a !== b) diff++;
  }
}
console.log("writer outputs compared", n, "different", diff);
