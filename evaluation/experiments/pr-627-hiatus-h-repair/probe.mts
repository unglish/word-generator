// #544 probe. Usage: node --import tsx probe.mts <repoRoot> <mode: stream|seeds> <seedOrFirst> <count> [engine|default]
// stream: generateWords(count, {seed, trace}) on one shared stream. seeds: generateWord({seed: first+i}).
// Counts root hiatus fallbacks, bridges later removed by repairHAfterBackVowel, kept-hiatus events and
// words whose final lexical root still has a vowel-to-vowel boundary.
const [repo, mode, first, count, engine = "legacy-weighted"] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const { createSeededRng } = await import(`${repo}/src/utils/random.ts`);
const gen = createGenerator(engine === "default" ? englishConfig : { ...englishConfig, rootEngine: engine });
const n = Number(count);
const shared = createSeededRng(Number(first));
const words = mode === "stream"
  ? Array.from({ length: n }, () => gen.generateWord({ rand: shared, trace: true }))
  : Array.from({ length: n }, (_, i) => gen.generateWord({ seed: Number(first) + i, trace: true }));
let fallbacks = 0, removed = 0, kept = 0, hiatusWords = 0, hRepairs = 0;
const examples: string[] = [];
const keptExamples: string[] = [];
words.forEach((w: any, i: number) => {
  const t = w.trace;
  const fb = t.structural.filter((e: any) => e.event === "vowelHiatusFallback");
  const kp = t.structural.filter((e: any) => e.event === "vowelHiatusKept");
  const hr = t.repairs.filter((r: any) => r.rule === "repairHAfterBackVowel");
  fallbacks += fb.length; kept += kp.length; hRepairs += hr.length;
  const label = mode === "stream" ? `draw ${i + 1}` : `seed ${Number(first) + i}`;
  for (const e of fb) {
    if (hr.some((r: any) => r.detail?.endsWith(`syl ${e.leftSyllableIndex}→${e.rightSyllableIndex}`))) {
      removed++;
      if (examples.length < 8) examples.push(`${label} ${w.written.clean} /${w.pronunciation}/`);
    }
  }
  if (kp.length && keptExamples.length < 8) keptExamples.push(`${label} ${w.written.clean} /${w.pronunciation}/`);
  const root = w.lexical?.root ?? [];
  if (root.some((s: any, k: number) => k > 0 && root[k - 1].coda.length === 0 && s.onset.length === 0)) hiatusWords++;
});
console.log(JSON.stringify({ mode, first, count: n, engine, fallbacks, removedBridges: removed, hRepairs, keptEvents: kept, wordsWithRootHiatus: hiatusWords, examples, keptExamples }));
