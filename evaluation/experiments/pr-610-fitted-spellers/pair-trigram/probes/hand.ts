// The hand-made order-3 table in fitted-pair-trigram.test.ts, fitted from five roots, against the hand-worked shares.
const R = process.env.REPO!;
const { englishConfig } = await import(`${R}/src/index.ts`);
const { fitPairBigramTable, fitPairTrigramTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const root = (pairs: string) => ({ spelling: "", fold: 0, pairs: pairs.split(" ").map((t) => { const [letters, s] = t.split("="); return { letters, sounds: s.split("+").map((sound) => ({ sound })) }; }) });
const roots = [root("c=k s=s t=t"), root("c=k s=s"), root("k=k s=s"), root("x=k+s t=t"), root("x=k+s t=t")];
const bi = fitPairBigramTable(roots as any); const tri = fitPairTrigramTable(roots as any, bi.pairs);
console.log(JSON.stringify(bi), JSON.stringify(tri));
const ph = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const syl = [{ onset: ["k", "s", "t"].map((s) => ph.get(s)), nucleus: [], coda: [], stress: "ˈ" }];
const w = createFittedPairTrigramWriter({ table: { version: "fitted-pair-bigram-v1", source: {}, ...bi }, trigrams: { version: "fitted-pair-trigram-v1", source: {}, ...tri }, fallback: {} });
const N = 100000; const c = new Map<string, number>();
for (let s = 0; s < N; s++) { const k = writeRoot(w, { syllables: syl, rand: createSeededRng(s) }).spelling.current().units.map((u: any) => u.selected).join("|"); c.set(k, (c.get(k) ?? 0) + 1); }
const cst = (19 / 64) * (131 / 144) * (31 / 80) * (117 / 128), kst = (19 / 128) * (51 / 64) * (11 / 80) * (117 / 128), xt = (19 / 64) * (131 / 144) * (181 / 192);
const T = cst + kst + xt;
console.log({ observed: Object.fromEntries([...c].map(([k, v]) => [k, v / N])), expected: { "c|s|t": cst / T, "k|s|t": kst / T, "x||t": xt / T } });
