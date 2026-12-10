// The built writer against the study's scratch ES chain, root for root, on the fixed roots. The scratch chain is the
// study's `makeSpeller("ES")`, fitted on every aligned root with the study's own code (REPO at 86e7030d). The built
// writer is the branch's `fitted-pair-trigram` through `createWriterFromLanguage`, with its bundled v2 tables. The
// scratch chain has no misread-pair rule (#613), so the branch is also run with that rule off; every row where the
// rule is on and the two differ is checked to be one where the rule rules out some spelling of the root.
//   STUDY=<study probes> REPO=<checkout at 86e7030d> AFTER=<branch checkout> ALIGNED=<aligned.jsonl> \
//     bun match.ts fixed.jsonl COUNT OUT.md
import { writeFileSync } from "node:fs";
const STUDY = process.env.STUDY!, A = process.env.AFTER!;
const { readFixed, soundsOfSyllables, spellStream, show } = await import(`${STUDY}/common.ts`);
const { spelled } = await import(`${STUDY}/model.ts`);
const { makeSpeller } = await import(`${STUDY}/variants.ts`);
const { englishConfig } = await import(`${A}/src/index.ts`);
await import(`${A}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${A}/src/core/writers/registry.ts`);
const { fittedPairTrigramConfigFromLanguage } = await import(`${A}/src/core/writers/language-adapters.ts`);
const { createFittedPairChainWriter } = await import(`${A}/src/core/writers/fitted-pair-chain.ts`);
const [fixedPath, countArg, out] = process.argv.slice(2);
const roots = readFixed(fixedPath).slice(0, Number(countArg));
const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
const built = createWriterFromLanguage({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });
const config = fittedPairTrigramConfigFromLanguage(englishConfig);
const noRule = createFittedPairChainWriter("fitted-pair-trigram", { ...config, misread: [] });
const scratch = makeSpeller("ES");
const syllablesOf = (r: any) => r.syl.map((s: any) => ({ stress: s.stress ?? undefined, onset: s.onset.map((sound: string) => ({ sound })), nucleus: s.nucleus.map((sound: string) => ({ sound })), coda: s.coda.map((sound: string) => ({ sound })) }));
const write = (w: any, r: any) => writeRoot(w, { syllables: syllablesOf(r), rand: spellStream(r) }).written.clean as string;
const { rootEndLookups } = await import(`${A}/src/core/writers/fitted-pair-bigram-data.ts`);
const pairs: string[][] = config.table.pairs.map((k: string) => k.split(" "));
/**
 * Whether the rule can rule out any spelling of this root: some sound short of the last has a misread pair, and some
 * pair that can start at the next sound (its one-sound pairs, under the end lookups when it is last, or a two-sound
 * pair) starts with one of that pair's letters.
 */
const ruleReaches = (sounds: any[]) => sounds.some((x: any, i: number) => {
  if (i + 1 >= sounds.length) return false;
  const rules = config.misread.filter((m: any) => m.sound === x.s && pairs.some((p) => p.length === 2 && p[0] === m.letters && p[1] === x.s));
  if (!rules.length) return false;
  const last = i + 1 === sounds.length - 1, y = sounds[i + 1];
  const stressed = y.stress !== "unstressed";
  const singleKey = last ? rootEndLookups(y.s, stressed).find((k: string) => pairs.some((p) => p.length === 2 && p[1] === k)) ?? y.s : y.s;
  const doubleKey = i + 2 < sounds.length ? [y.s, i + 2 === sounds.length - 1 ? `${sounds[i + 2].s}${sounds[i + 2].stress !== "unstressed" ? "+" : "-"}$` : sounds[i + 2].s] : null;
  const next = pairs.filter((p) => (p.length === 2 && p[1] === singleKey) || (doubleKey && p.length === 3 && p[1] === doubleKey[0] && p[2] === doubleKey[1]));
  return rules.some((m: any) => next.some((p) => m.before.includes(p[0][0])));
});
let sameNoRule = 0, sameBuilt = 0, explained = 0; const rows: string[] = [];
for (const r of roots) {
  const sounds = soundsOfSyllables(r.syl);
  const s = spelled(scratch(sounds, spellStream(r))), a = write(noRule, r), b = write(built, r);
  if (a === s) sameNoRule++; else rows.push(`| ${r.seed} | ${show(sounds)} | ${s} | ${a} | rule off differs |`);
  if (b === s) sameBuilt++;
  else { const ok = ruleReaches(sounds); if (ok) explained++; rows.push(`| ${r.seed} | ${show(sounds)} | ${s} | ${b} | ${ok ? "the rule rules out some spelling of this root" : "UNEXPLAINED"} |`); }
}
const lines = [`# Built writer against the study's scratch ES chain, ${roots.length} fixed roots from seed ${roots[0].seed}`, "",
  `- Built, misread rule off: ${sameNoRule} of ${roots.length} equal, letter for letter.`,
  `- Built as shipped (misread rule on): ${sameBuilt} of ${roots.length} equal. Of the ${roots.length - sameBuilt} that differ, ${explained} are roots where the rule rules out some spelling (a misread pair can stand before a pair that starts with one of its letters). The rule moves the backward sums there, so it can move a draw even when neither spelling holds a misread pair.`, "",
  "| Seed | Sounds | Scratch ES | Built | Why |", "| ---: | --- | --- | --- | --- |", ...rows, ""];
writeFileSync(out, lines.join("\n"));
console.log(lines.slice(0, 4).join("\n"));
