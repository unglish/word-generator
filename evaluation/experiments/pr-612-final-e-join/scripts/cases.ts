const R = process.argv[2];
const { englishConfig } = await import(`${R}/src/index.ts`);
const { applyBoundaryTransformsDetailed } = await import(`${R}/src/core/morphology/attach.ts`);
const P = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const syl = (onset: string[], nucleus: string[], coda: string[]) => ({ onset: onset.map((s) => P.get(s)), nucleus: nucleus.map((s) => P.get(s)), coda: coda.map((s) => P.get(s)), stress: "ˈ" });
const sfx = (w: string) => englishConfig.morphology.suffixes.find((a: any) => a.written === w);
const cases: Array<[string, any, string[]]> = [
  ["make", syl(["m"], ["eɪ"], ["k"]), ["ing", "ed", "able", "er"]],
  ["change", syl(["tʃ"], ["eɪ"], ["n", "dʒ"]), ["ing", "able", "ous", "ed", "s", "ist"]],
  ["notice", syl(["t"], ["ɪ"], ["s"]), ["able", "ing"]],
  ["agree", syl(["g", "r"], ["i:"], []), ["ed", "ing", "able", "er"]],
  ["free", syl(["f", "r"], ["i:"], []), ["er", "est", "ing"]],
  ["die", syl(["d"], ["aɪ"], []), ["ed", "ing"]],
  ["toe", syl(["t"], ["əʊ"], []), ["ed", "ing"]],
  ["dye", syl(["d"], ["aɪ"], []), ["ed", "ing", "er", "able"]],
  ["frye", syl(["f", "r"], ["aɪ"], []), ["ed", "er", "al"]],
  ["argue", syl(["g"], ["u"], []), ["ing", "ed"]],
  ["mabre", syl(["b"], ["ɚ"], []), ["ing", "ed", "er", "ive"]],
  ["temre", { ...syl(["m"], ["ɚ"], []), stress: undefined }, ["est", "ing"]],
  ["lacre", syl(["k"], ["ɚ"], []), ["ing", "ed"]],
  ["dincre", { ...syl(["s"], ["ɚ"], []), stress: undefined }, ["ing", "ed"]],
  ["cure", syl(["k", "j"], ["ɚ"], []), ["ing", "ed"]],
  ["fore", syl(["f"], ["ɔ"], []), ["ing"]],
  ["awe", syl([], ["ɔ"], []), ["ed", "ing"]],
  ["lare", syl(["r"], ["eɪ"], []), ["ed", "ing"]],
  ["subte", syl(["t"], ["eɪ"], []), ["ing", "ed"]],
  ["foce", syl(["f"], ["əʊ"], ["k"]), ["ary", "al"]],
];
for (const [root, s, suffixes] of cases) {
  const out = suffixes.map((w) => { const a = sfx(w); const r = applyBoundaryTransformsDetailed(root, a.boundaryTransforms ?? [], s, w); return `${r.written}+${r.affixWritten ?? w}[${r.fired.join(",")}]`; });
  console.log(root.padEnd(8), out.join("  "));
}
