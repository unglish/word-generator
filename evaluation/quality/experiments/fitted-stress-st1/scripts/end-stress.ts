/**
 * Scratch measurement, not part of the repository.
 *
 * Why do two-syllable roots end-stress more often than the dictionary's? Splits the
 * two-syllable roots by their two vowels (schwa, rhotic schwa, any other vowel), then reports
 * each class's share of roots and its rate of final primary stress, for the dictionary's fitted
 * roots and for generated roots from each checkout. The last column reweights each run's class
 * rates by the dictionary's class shares: what its end-stress rate would be if it made the
 * dictionary's mix of vowels.
 *
 *   bun end-stress.ts ALIGNED.jsonl FIRST_SEED COUNT OUT.json LABEL=REPO[:ENGINE] ...
 *
 * The first REPO supplies isLeftOutOfFit, so the dictionary side is the fitted population.
 */
import { readFileSync, writeFileSync } from "node:fs";

const [ALIGNED, FIRST, COUNT, OUT, ...RUNS] = process.argv.slice(2);
type Syl = { nucleus: string; stress: "P" | "S" | "U" };
const kind = (nucleus: string) => (nucleus === "ə" ? "ə" : nucleus === "ɚ" ? "ɚ" : "V");
const levelOf: Record<string, Syl["stress"]> = { primary: "P", secondary: "S", unstressed: "U" };

interface Tally { roots: number; finalPrimary: number }
const tally = (roots: Syl[][]) => {
  const classes: Record<string, Tally> = {};
  let total = 0;
  for (const root of roots) {
    if (root.length !== 2) continue;
    total++;
    const row = (classes[`${kind(root[0].nucleus)} then ${kind(root[1].nucleus)}`] ??= { roots: 0, finalPrimary: 0 });
    row.roots++;
    if (root[1].stress === "P") row.finalPrimary++;
  }
  return { total, classes };
};

const firstRepo = RUNS[0].split("=", 2)[1].split(":")[0];
const { isLeftOutOfFit } = await import(`${firstRepo}/evaluation/corpus/writer-fit.ts`);
const dictionary: Syl[][] = [];
for (const line of readFileSync(ALIGNED, "utf8").trim().split("\n")) {
  const record = JSON.parse(line);
  if (isLeftOutOfFit(record)) continue;
  const syllables: Syl[] = [];
  for (const sound of record.pairs.flatMap((pair: any) => pair.sounds)) {
    if (sound.slot === "nucleus") syllables[sound.syllable] = { nucleus: sound.sound, stress: levelOf[sound.stress] };
  }
  if (syllables.filter((s) => s.stress === "P").length !== 1) continue;
  dictionary.push(syllables);
}
const results: Record<string, ReturnType<typeof tally>> = { dictionary: tally(dictionary) };

for (const run of RUNS) {
  const [label, target] = run.split("=", 2);
  const [repo, engine = "default"] = target.split(":");
  const api = await import(`${repo}/src/index.ts`);
  if (engine === "sound-first") await import(`${repo}/src/core/engines/sound-first.ts`);
  const generator = api.createGenerator(engine === "default" ? api.englishConfig : { ...api.englishConfig, rootEngine: engine });
  const roots: Syl[][] = [];
  for (let k = 0; k < Number(COUNT); k++) {
    const word = generator.generateWord({ seed: Number(FIRST) + k });
    roots.push(word.lexical.root.map((s: any): Syl => ({
      nucleus: s.nucleus.map((p: any) => p.sound).join(""),
      stress: s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U",
    })));
  }
  results[label] = tally(roots);
}

const labels = Object.keys(results);
const classes = [...new Set(labels.flatMap((l) => Object.keys(results[l].classes)))]
  .sort((a, b) => (results.dictionary.classes[b]?.roots ?? 0) - (results.dictionary.classes[a]?.roots ?? 0));
const pct = (x: number) => (Number.isFinite(x) ? `${(100 * x).toFixed(1)}%` : "n/a");
const lines = [
  `| Vowels | ${labels.map((l) => `${l} share`).join(" | ")} | ${labels.map((l) => `${l} end stress`).join(" | ")} |`,
  `| --- | ${labels.map(() => "---:").join(" | ")} | ${labels.map(() => "---:").join(" | ")} |`,
];
for (const c of classes) {
  const share = labels.map((l) => pct((results[l].classes[c]?.roots ?? 0) / results[l].total));
  const rate = labels.map((l) => { const t = results[l].classes[c]; return t ? `${pct(t.finalPrimary / t.roots)} (${t.finalPrimary}/${t.roots})` : "none"; });
  lines.push(`| ${c} | ${share.join(" | ")} | ${rate.join(" | ")} |`);
}
const overall = (l: string) => Object.values(results[l].classes).reduce((n, t) => n + t.finalPrimary, 0) / results[l].total;
const reweighted = (l: string) => classes.reduce((sum, c) => {
  const d = results.dictionary.classes[c]; const t = results[l].classes[c];
  return sum + (d && t ? (d.roots / results.dictionary.total) * (t.finalPrimary / t.roots) : 0);
}, 0);
const covered = (l: string) => classes.reduce((sum, c) => sum + (results.dictionary.classes[c] && results[l].classes[c] ? results.dictionary.classes[c].roots / results.dictionary.total : 0), 0);
lines.push("", "| Roots | Two-syllable roots | End stress | End stress at the dictionary's vowel mix | Dictionary share covered |", "| --- | ---: | ---: | ---: | ---: |");
for (const l of labels) lines.push(`| ${l} | ${results[l].total} | ${pct(overall(l))} | ${pct(reweighted(l))} | ${pct(covered(l))} |`);
writeFileSync(OUT, JSON.stringify({ first: Number(FIRST), count: Number(COUNT), results }, null, 1));
console.log(lines.join("\n"));
