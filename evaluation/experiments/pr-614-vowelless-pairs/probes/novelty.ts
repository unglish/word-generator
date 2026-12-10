// Real-word and duplicate rates end to end (#604): REPO=<checkout> CMU=<cmudict.dict> bun novelty.ts --base <seed> --count <n>
import { readFileSync } from "node:fs";
const R = process.env.REPO!;
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const base = Number(arg("base", "2604000")), count = Number(arg("count", "20000"));
const real = new Set(readFileSync(process.env.CMU!, "utf8").split("\n").map(l => l.split(" ")[0].replace(/\(\d+\)$/, "")).filter(w => /^[a-z]+$/.test(w)));
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const fitted = (writer: string) => createGenerator({ ...englishConfig, writer, gapSpellings: [], doubling });
const gens: [string, any][] = [["today", createGenerator(englishConfig)], ["fitted-pair-bigram", fitted("fitted-pair-bigram")], ["fitted-pair-trigram", fitted("fitted-pair-trigram")], ["fitted-context-free", fitted("fitted-context-free")]];
console.log(`${count} words from seed ${base}; ${real.size} CMU spellings\n\n| | real words | distinct real words | distinct words | real, 5 letters or more | examples of real words, 7 letters or more |\n| --- | ---: | ---: | ---: | ---: | --- |`);
for (const [name, g] of gens) {
  const seen = new Map<string, number>(); let hits = 0, long = 0; const longOnes: string[] = [];
  for (let seed = base; seed < base + count; seed++) {
    const w = g.generateWord({ seed }).written.clean; seen.set(w, (seen.get(w) ?? 0) + 1);
    if (real.has(w)) { hits++; if (w.length >= 5) long++; if (w.length >= 7 && longOnes.length < 12 && !longOnes.includes(w)) longOnes.push(w); }
  }
  const distinctReal = [...seen.keys()].filter(w => real.has(w)).length;
  const pct = (x: number) => `${(100 * x / count).toFixed(2)}%`;
  console.log(`| ${name} | ${pct(hits)} | ${distinctReal} | ${pct(seen.size)} | ${pct(long)} | ${longOnes.join(", ")} |`);
}
