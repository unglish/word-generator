// Quick local check of the hand-table shares used in the unit test (no vitest here).
const R = process.env.REPO!;
const { createFittedPairBigramWriter } = await import(`${R}/src/core/writers/fitted-pair-bigram.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
const ph = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const w = createFittedPairBigramWriter({ table: { version: "fitted-pair-bigram-v1", source: {} as any, pairs: ["", "c k", "k k", "x k s", "s s"], follows: [[1, 2, 2, 1, 3, 1], [4, 2], [4, 1], [0, 1], [0, 3]] }, fallback: {} });
const counts = new Map<string, number>(); const N = 20000;
for (let s = 0; s < N; s++) { const u = writeRoot(w, { syllables: [{ onset: [ph.get("k"), ph.get("s")], nucleus: [], coda: [], stress: "ˈ" }], rand: createSeededRng(s) }).spelling.current().units.map((x: any) => x.selected).join("|"); counts.set(u, (counts.get(u) ?? 0) + 1); }
const x = (2 / 11) * (15 / 22), cs = (4 / 11) * (25 / 33) * (37 / 44), ks = (2 / 11) * (7 / 11) * (37 / 44), t = x + cs + ks;
console.log(Object.fromEntries([...counts].map(([k, v]) => [k, v / N])), { x: x / t, cs: cs / t, ks: ks / t, tol: 5 * Math.sqrt(0.27 * 0.73 / N) });
