// #668: root sound mix as the phoneme-quality gate counts it (morphology off, word.syllables, normalized), seeds 0..199999.
import { generateWord } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
import normalization from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/data/cmu/phoneme-normalization.json" with { type: "json" };
import references from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/stage-references.json" with { type: "json" };
const alias = (normalization as any).generatedAliases as Record<string, string>;
const counts: Record<string, number> = {}; let total = 0;
const ctx: Record<string, number> = {}; let wordsWithIy = 0, wordsWithEr = 0;
for (let seed = 0; seed < 200000; seed++) {
  const w = generateWord({ seed, morphology: false });
  let iy = false, er = false;
  w.syllables.forEach((s, si) => {
    for (const p of [...s.onset, ...s.nucleus, ...s.coda]) {
      const k = alias[p.sound.replace(/ʰ/g, "")] ?? p.sound.replace(/ʰ/g, "");
      counts[k] = (counts[k] ?? 0) + 1; total++;
    }
    for (const p of s.nucleus) {
      if (p.sound === "i:") { iy = true; const pos = w.syllables.length === 1 ? "mono" : si === w.syllables.length - 1 ? "final" : si === 0 ? "initial" : "medial"; const key = `i: ${s.stress ? "stressed" : "unstressed"} ${pos}${s.coda.length ? " closed" : " open"}`; ctx[key] = (ctx[key] ?? 0) + 1; }
      if (p.sound === "ɚ" || p.sound === "ɜ") { er = true; const key = `ur ${p.sound} ${s.stress ? "stressed" : "unstressed"}`; ctx[key] = (ctx[key] ?? 0) + 1; }
    }
  });
  if (iy) wordsWithIy++; if (er) wordsWithEr++;
}
const ref = (references as any).roots.phonemes as Record<string, number>; const rt = Object.values(ref).reduce((a, b) => a + b, 0);
for (const k of ["i:", "ɜ"]) {
  const share = counts[k] / total, rshare = ref[k] / rt;
  console.log(`${k}: ${counts[k]} of ${total} phonemes = ${(100 * share).toFixed(2)}%; reference ${(100 * rshare).toFixed(2)}%; excess phonemes ${((share - rshare) * total).toFixed(0)}`);
}
console.log("words with i:", wordsWithIy, "words with ur", wordsWithEr, "mean phonemes/word", (total / 200000).toFixed(2));
console.log(Object.entries(ctx).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a}:${b}`).join("\n"));
