// Scratch: hits per seed for the selected-ending decline situations, on English and on the rule-stress generators.
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
const { ruleStress } = await import(`${REPO}/src/test-support/rule-stress.ts`);
const { englishConfig, createGenerator } = api;
const { unstressedRootEnding, ...pronunciation } = englishConfig.pronunciation;
const control = createGenerator({ ...englishConfig, pronunciation });
const old = ruleStress({ type: "ot", otConfig: { constraints: [
  { name: "WSP", weight: 3 }, { name: "ALIGN-LEFT", weight: 6.5 }, { name: "ALIGN-RIGHT", weight: 1 },
  { name: "NONFINALITY", weight: 12, nucleusWeightAdjustments: { "ɚ": 5.5 } }, { name: "NONINITIAL", weight: 8.5 } ], noise: 4 } });
const ruled = createGenerator({ ...englishConfig, pronunciation: { ...pronunciation, stress: old } });
const hasShortI = (s: any) => !!s?.nucleus.some((p: any) => p.sound === "ɪ");
const finalRootVowel = (word: any) => { const root = word.lexical.root, last = root.at(-1);
  if (root.length < 2 || last.stress || last.nucleus.length !== 1 || last.coda.length !== 1 || last.coda[0].sound !== "k") return undefined; return last.nucleus[0].sound; };
const spelledIc = (w: any) => finalRootVowel(w) === "i:" && w.trace.baseSpelling.surface.endsWith("ic");
const rootEnd = (w: any) => w.lexical.rootSyllableStart + w.lexical.root.length - 1;
const reduced = (w: any) => spelledIc(w) && hasShortI(w.syllables[rootEnd(w) - 1]) && !hasShortI(w.lexical.root.at(-2));
const cases: [string, any, (w: any) => boolean][] = [
  ["different vowel", control, w => { const v = finalRootVowel(w); return !!v && v !== "i:" && v !== "ɪ" && w.trace.baseSpelling.surface.endsWith("ic"); }],
  ["ick", control, w => finalRootVowel(w) === "i:" && w.trace.baseSpelling.surface.endsWith("ick")],
  ["suffix ik", control, w => { const b = w.trace.baseSpelling.surface; return spelledIc(w) && w.syllables[rootEnd(w) + 1]?.onset.length === 0 && w.written.clean.includes(b.slice(0, -1) + "k"); }],
  ["reduced closed (ruled)", ruled, w => reduced(w) && w.lexical.root.at(-2).coda.length > 0],
  ["reduced open (ruled)", ruled, w => reduced(w) && !w.lexical.root.at(-2).coda.length],
  ["three short (ruled)", ruled, w => reduced(w) && hasShortI(w.syllables[rootEnd(w) - 2])],
  ["reduced closed (english)", control, w => reduced(w) && w.lexical.root.at(-2).coda.length > 0],
  ["reduced open (english)", control, w => reduced(w) && !w.lexical.root.at(-2).coda.length],
];
const hits: Record<string, number[]> = {};
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  const words = new Map<any, any>();
  for (const [name, g, pred] of cases) {
    if (!words.has(g)) words.set(g, g.generateWord({ seed, trace: true }));
    if (pred(words.get(g))) (hits[name] ??= []).push(seed);
  }
}
for (const [name] of cases) { const v = hits[name] ?? []; console.log(name, v.length, "first", v.slice(0, 3).join(","), "gap", v.length ? Math.round(Number(COUNT) / v.length) : "none"); }
