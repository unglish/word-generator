const R = process.argv[2];
const m = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const E = m.englishConfig;
function gen(config: any, suffix: string) {
  const morphology = E.morphology;
  return m.createGenerator({ ...config, morphology: { ...morphology, suffixes: morphology.suffixes.filter((a: any) => a.written === suffix), templateWeights: { bare: 0, prefixed: 0, suffixed: 100, both: 0 } } });
}
const d = { ...E.doubling }; delete d.medialOnset;
const writers = [["legacy", E], ["trigram", { ...E, writer: "fitted-pair-trigram", gapSpellings: [], doubling: d }]];
const rootLetters = (w: any) => w.trace.baseSpelling.surface;
const fs = (w: any) => w.lexical.root.at(-1);
const rootPart = (w: any) => w.trace.morphology.realization.emittedParts.find((p: any) => p.role === "root").text;
const finalSound = (w: any) => { const l = fs(w); return l.coda.at(-1) ?? l.nucleus.at(-1); };
const isOpen = (w: any) => fs(w).coda.length === 0;
const cases: any[] = [
  ["silent", "ing", (w: any) => /[b-df-hj-np-tv-z]e$/.test(rootLetters(w)) && !isOpen(w) && !/[cg]e$/.test(rootLetters(w)), (r: string) => [r.slice(0, -1)], 300],
  ["soft-able", "able", (w: any) => /ge$/.test(rootLetters(w)) && finalSound(w).sound === "dʒ", (r: string) => [r], 1000],
  ["soft-ing", "ing", (w: any) => /ge$/.test(rootLetters(w)) && finalSound(w).sound === "dʒ", (r: string) => [r.slice(0, -1)], 1000],
  ["ee-ed", "ed", (w: any) => /ee$/.test(rootLetters(w)) && isOpen(w) && finalSound(w).sound === "i:", (r: string) => [r.slice(0, -1)], 1000],
  ["ee-ing", "ing", (w: any) => /ee$/.test(rootLetters(w)) && isOpen(w) && finalSound(w).sound === "i:", (r: string) => [r], 1000],
  ["rhotic", "ing", (w: any) => /[b-df-hj-np-tv-z]re$/.test(rootLetters(w)) && !/[cg]re$/.test(rootLetters(w)) && isOpen(w) && finalSound(w).sound === "ɚ" && fs(w).onset.at(-1)?.sound !== "r", (r: string) => [`${r.slice(0, -2)}er`, `${r.slice(0, -2)}err`], 4000],
  ["ye", "ed", (w: any) => /[b-df-hj-np-tv-z]ye$/.test(rootLetters(w)) && isOpen(w) && finalSound(w).sound === "aɪ", (r: string) => [`${r.slice(0, -2)}i`], 4000],
];
for (const [wn, config] of writers) for (const [name, sfx, witness, joined, limit] of cases) {
  const g = gen(config, sfx);
  let found = -1, w: any;
  for (let seed = 0; seed < limit; seed++) { w = g.generateWord({ seed, trace: true }); if (witness(w)) { found = seed; break; } }
  if (found < 0) { console.log(wn, name, "NO WITNESS"); continue; }
  const ok = joined(rootLetters(w)).includes(rootPart(w));
  const same = JSON.stringify(g.generateWord({ seed: found, trace: false }).written) === JSON.stringify(w.written);
  console.log(wn.padEnd(8), name.padEnd(10), found, rootLetters(w), "→", rootPart(w), w.written.clean, ok && same ? "OK" : "FAIL");
}
