import { readAligned } from "./ngram.ts";
import { keyedOfAligned, keyedOfText, makeStressReader } from "./stress-reader.ts";
import { CONTROLS, KEYED } from "./witnesses.ts";
import { englishConfig, fallback } from "./common.ts";
const aligned = readAligned(process.argv[2]);
const reader = makeStressReader(aligned, englishConfig.phonemes.map((p: any) => p.sound), fallback);
const f = (x: number) => x >= 0.01 ? x.toFixed(3) : x.toExponential(1);
for (const [w, k] of Object.entries(KEYED)) { const s = reader.score(-1, w, keyedOfText(k)); console.log(w, f(s.postS), s.wUS, f(s.wS), "/" + s.bestS + "/"); }
const by = new Map(aligned.map((r) => [r.spelling, r]));
for (const c of CONTROLS) { const a = by.get(c); if (!a) continue; const s = reader.score(a.fold, c, keyedOfAligned(a)); console.log("ctl", c, f(s.postS), s.wUS, f(s.wS)); }
