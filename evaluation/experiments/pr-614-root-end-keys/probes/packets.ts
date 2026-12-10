// Four packets of 48 roots (seeds START + 25·i, i < 48) from the default generator, morphology off, roots held fixed,
// each spelled through writeRoot with createSeededRng(seed) by the pair trigram at the base checkout (before) and on the branch
// (after). Lists every row whose spelling changed, in seed order.
//   BASE=<base checkout> REPO=<branch checkout> bun packets.ts OUT.md
import { writeFileSync } from "node:fs";
const load = async (R: string) => {
  const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
  await import(`${R}/src/core/writers/builtin.ts`);
  const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
  const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
  const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
  const writer = createWriterFromLanguage({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });
  return { createGenerator, englishConfig, spell: (root: any[], seed: number) => writeRoot(writer, { syllables: copy(root), rand: createSeededRng(seed) }).spelling.current().units.map((u: any) => u.selected as string) };
};
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const show = (root: any[]) => root.map((s) => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
const before = await load(process.env.BASE!), after = await load(process.env.REPO!);
const base = before.createGenerator(before.englishConfig), check = after.createGenerator(after.englishConfig);
const lines = ["# Pair trigram before and after, four packets of 48 roots", "",
  "Seeds START + 25·i for i < 48. Roots from the default generator with morphology off, held fixed. Each root spelled",
  "through `writeRoot` with `createSeededRng(seed)` by `fitted-pair-trigram` at the base checkout (before) and on the branch (after).",
  "Every changed row, in seed order. Units are the letters on each sound, `·` between sounds; an empty unit is the second",
  "sound of a two-sound pair.", ""];
let total = 0, changedTotal = 0;
for (const start of [604000, 704000, 804000, 904000]) {
  lines.push(`## Packet ${start}`, "", "| # | Seed | Sounds | Before | After | Before units | After units |", "| ---: | ---: | --- | --- | --- | --- | --- |");
  let changed = 0;
  for (let i = 0; i < 48; i++) {
    const seed = start + 25 * i;
    const root = base.generateWord({ seed, morphology: false }).lexical!.root;
    if (show(check.generateWord({ seed, morphology: false }).lexical!.root) !== show(root)) throw new Error(`root differs at ${seed}`);
    const b = before.spell(root, seed), a = after.spell(root, seed);
    total++;
    if (b.join("") === a.join("")) continue;
    changed++; changedTotal++;
    lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${b.join("")} | **${a.join("")}** | ${b.join("·")} | ${a.join("·")} |`);
  }
  lines.push("", `Changed: ${changed} of 48.`, "");
}
lines.push(`Changed in all: ${changedTotal} of ${total}.`, "");
writeFileSync(process.argv[2], lines.join("\n"));
console.log(`changed ${changedTotal} of ${total}`);
