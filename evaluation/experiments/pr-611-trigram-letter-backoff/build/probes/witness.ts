// The toy witness's numbers: /k/ draw weights with and without letter levels, and the first seed that flips.
const R = process.env.REPO!;
const { englishConfig } = await import(`${R}/src/index.ts`);
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
const root = (spelling: string, pairs: string) => ({ spelling, fold: 0, pairs: pairs.split(" ").map((t) => { const [letters, s] = t.split("="); return { letters, sounds: s.split("+").map((sound) => ({ sound })) }; }) });
const roots = [root("hack", "h=h a=æ ck=k"), root("dak", "d=d a=æ k=k"), root("bak", "b=b a=æ k=k"), root("ash", "a=æ sh=ʃ")];
const b = fitPairBigramTable(roots); const t = fitPairTrigramTable(roots, b.pairs);
const table = { version: "fitted-pair-bigram-v1", source: {}, ...b };
const trigrams = { version: "fitted-pair-trigram-v2", source: {}, ...t };
const ph = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const syl = [{ onset: ["ʃ", "æ", "k"].map((s) => ph.get(s)), nucleus: [], coda: [], stress: "ˈ" }];
const w1 = createFittedPairTrigramWriter({ table, trigrams, fallback: {} });
const w0 = createFittedPairTrigramWriter({ table, trigrams: { ...trigrams, letterAndPair: {}, lastTwoLetters: {}, lastLetter: {} }, fallback: {} });
const sp = (w: any, seed: number) => writeRoot(w, { syllables: syl, rand: createSeededRng(seed) }).spelling.current().units.map((u: any) => u.selected).join("|");
const kd = (w: any) => { const tr = new TraceCollector(); writeRoot(w, { syllables: syl, rand: createSeededRng(0), trace: tr }); return tr.graphemeSelections.find((s: any) => s.phoneme === "k").weights; };
console.log("without", JSON.stringify(kd(w0)), "with", JSON.stringify(kd(w1)));
for (let s = 0; s < 100; s++) if (sp(w1, s) !== sp(w0, s)) { console.log("seed", s, sp(w1, s), sp(w0, s)); break; }
