import { createGenerator, englishConfig, createSeededRng } from "../../../../src/index.ts";
import normalization from "../../../../data/cmu/phoneme-normalization.json";
import references from "../../../../evaluation/corpus/stage-references.json";
import thresholds from "../../../../src/config/phoneme-thresholds.json";
import { computePhonemeQualityMetrics } from "../../../../src/core/phoneme-quality.ts";
import { countNormalizedPhonemes } from "../../../../src/core/phoneme-normalization.ts";
const off = { ...englishConfig, syllableStructure: { ...englishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined } };
const ref = (references as any).roots.phonemes;
const res: any = {};
for (const [arm, cfg] of [["on", englishConfig], ["off", off]] as const) for (const seed of [thresholds.seed, 11, 22, 33]) {
  const g = createGenerator({ ...(cfg as any), rootEngine: thresholds.rootEngine });
  const rand = createSeededRng(seed);
  function* s() { for (let i = 0; i < thresholds.sampleSize; i++) yield g.generateWord({ rand, morphology: false }); }
  const { counts } = countNormalizedPhonemes(s(), normalization as any);
  const m = computePhonemeQualityMetrics(counts, ref, thresholds.minCommonBaselinePct);
  (res[arm] ??= []).push(m.totalVariationPct.toFixed(3));
  if (seed === thresholds.seed) { res[arm + "c"] = counts; }
}
console.log("sample", thresholds.sampleSize, "TV on", res.on.join(" "), "| off", res.off.join(" "));
const tot = (c: any) => Object.values(c).reduce((a: any, b: any) => a + b, 0) as number;
const rt = tot(ref), on = res.onc, offc = res.offc, ton = tot(on), toff = tot(offc);
const rows = Object.keys(ref).map(k => ({ k, r: 100 * ref[k] / rt, on: 100 * (on[k] ?? 0) / ton, off: 100 * (offc[k] ?? 0) / toff }));
rows.sort((a, b) => Math.abs(b.off - b.r) - Math.abs(b.on - b.r) - (Math.abs(a.off - a.r) - Math.abs(a.on - a.r)));
console.log("sound | CMU roots | on | off   (largest worsening first)");
for (const x of rows.slice(0, 10)) console.log(x.k, x.r.toFixed(2), x.on.toFixed(2), x.off.toFixed(2));
console.log("... largest improvement");
for (const x of rows.slice(-6)) console.log(x.k, x.r.toFixed(2), x.on.toFixed(2), x.off.toFixed(2));
