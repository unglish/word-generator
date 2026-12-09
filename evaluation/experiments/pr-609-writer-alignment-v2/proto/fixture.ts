// Prints fixture alignments under the branch aligner. usage: bun fixture.ts [extra JSON of spelling->CMU]
const R = "../../../..";
const { englishConfig } = await import(`${R}/src/config/english.ts`);
const { rootSyllables } = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { inferSyllables, onsetInventories } = await import(`${R}/evaluation/corpus/syllabified-reference.ts`);
const { mapCmuTokens } = await import(`${R}/evaluation/corpus/variety-adapter.ts`);
const { fitAligner: fitV2 } = await import(`${R}/evaluation/corpus/writer-alignment.ts`);
const { fitProto } = await import("./aligner.ts");
const fitAligner = (inputs: any) => process.env.V1 ? fitProto(inputs, {}) : fitV2(inputs);
const { alignRoots, rootSounds } = await import(`${R}/evaluation/corpus/writer-alignment-corpus.ts`);
const FIXTURE: Record<string, string> = {
  it: "IH1 T", sit: "S IH1 T", bit: "B IH1 T", fit: "F IH1 T", tin: "T IH1 N", bin: "B IH1 N", kin: "K IH1 N", kit: "K IH1 T",
  sat: "S AE1 T", bat: "B AE1 T", fat: "F AE1 T", cat: "K AE1 T", tab: "T AE1 B", cab: "K AE1 B", can: "K AE1 N",
  bet: "B EH1 T", set: "S EH1 T", ten: "T EH1 N", net: "N EH1 T", let: "L EH1 T",
  not: "N AA1 T", cot: "K AA1 T", dot: "D AA1 T", lot: "L AA1 T", top: "T AA1 P", on: "AA1 N", bob: "B AA1 B",
  tick: "T IH1 K", kick: "K IH1 K", sick: "S IH1 K", tack: "T AE1 K", back: "B AE1 K", sock: "S AA1 K", deck: "D EH1 K",
  tell: "T EH1 L", bell: "B EH1 L", fill: "F IH1 L", till: "T IH1 L", doll: "D AA1 L",
  box: "B AA1 K S", fox: "F AA1 K S", ox: "AA1 K S", taxi: "T AE1 K S IY0",
  taken: "T EY1 K AH0 N", token: "T OW1 K AH0 N", kitten: "K IH1 T AH0 N", cotton: "K AA1 T AH0 N", bottom: "B AA1 T AH0 M",
  bottle: "B AA1 T AH0 L", little: "L IH1 T AH0 L", battle: "B AE1 T AH0 L", settle: "S EH1 T AH0 L",
  x: "EH1 K S",
  ...JSON.parse(process.argv[2] ?? "{}"),
};
const tokens = Object.fromEntries(Object.entries(FIXTURE).map(([s, t]) => [s, (t as string).split(" ")]));
const inventories = onsetInventories([], Object.values(tokens).map(mapCmuTokens), () => false);
const phonemes = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const writerRoot = (spelling: string) => {
  const phones = mapCmuTokens(tokens[spelling]);
  const analysis = inferSyllables(phones, "audited-min3", inventories);
  if (analysis.status !== "inferred") throw new Error(spelling);
  const input = rootSyllables(phones, analysis, (s: string) => phonemes.get(s));
  if (input.status !== "mapped") throw new Error(spelling);
  return { spelling, phones, indices: analysis.syllables, syllables: input.syllables };
};
const inputs = Object.keys(FIXTURE).map(s => rootSounds(writerRoot(s)));
const model = fitAligner(inputs);
const { aligned, unaligned } = alignRoots(inputs, model);
if (!process.env.V1) console.log(JSON.stringify(Object.fromEntries([...model.boundaryProbability].filter(([k]) => ["ll","al","tt","le"].includes(k)))));
console.log("LL", model.boundaryProbability.get("ll"), model.boundaryProbability.get("al"));
for (const r of aligned) console.log(r.spelling.padEnd(9), r.pairs.map((p: any) => `${p.letters}=${p.sounds.map((s: any) => s.sound).join(" ")}`).join(" "));
console.log("unaligned", JSON.stringify(unaligned));
