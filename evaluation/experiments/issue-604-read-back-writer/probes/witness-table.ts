// Fork A witness and control tables. Witnesses are read with readers fitted on every fold; dictionary controls with
// readers holding out their own fold. The chain threshold is the dictionary's own held-out 5th percentile of the
// posterior per syllable bucket (from dict-scores.jsonl), fixed before reading any witness.
//   REPO=$PWD bun witness-table.ts ALIGNED.jsonl DICT_SCORES.jsonl
import { readFileSync } from "node:fs";
import { readAligned } from "./ngram.ts";
import { makeReaders, SPIKE } from "./readers.ts";
import { CONTROLS, KEYED, WITNESSES } from "./witnesses.ts";
import { keyedOfAligned, keyedOfText, makeStressReader } from "./stress-reader.ts";
import { englishConfig } from "./common.ts";
import { fallback } from "./common.ts";
const [alignedPath, dictPath] = process.argv.slice(2);
const aligned = readAligned(alignedPath);
const readers = makeReaders(aligned, fallback);
const stress = makeStressReader(aligned, englishConfig.phonemes.map((p: any) => p.sound), fallback);
const VOWELS = new Set(["ə", "ɪ", "i:", "ɛ", "æ", "ɑ", "ɔ", "ʊ", "u", "ʌ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "ɚ", "ɜ"]);
const bucket = (sounds: string[]) => { const n = sounds.filter((s) => VOWELS.has(s)).length; return n >= 4 ? "4+" : String(Math.max(1, n)); };
const dict = readFileSync(dictPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const dist: Record<string, Record<string, number[]>> = { postS: {}, wS: {}, post2: {}, post3: {}, w2: {}, w3: {}, lPost: {} };
for (const r of dict) for (const k of Object.keys(dist)) (dist[k][bucket(r.sounds.split(" "))] ??= []).push(r.cols.dict[k]);
for (const k of Object.keys(dist)) for (const b of Object.keys(dist[k])) dist[k][b].sort((x, y) => x - y);
const quantile = (k: string, b: string, q: number) => dist[k][b][Math.floor(q * (dist[k][b].length - 1))];
export const THRESHOLDS = Object.fromEntries(["postS", "wS", "post2", "post3", "w2", "w3"].map((k) => [k, Object.fromEntries(["1", "2", "3", "4+"].map((b) => [b, quantile(k, b, 0.05)]))]));
const pct = (k: string, b: string, v: number) => { const a = dist[k][b]; let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] <= v) lo = m + 1; else hi = m; } return 100 * lo / a.length; };
const f = (x: number) => x >= 0.01 ? x.toFixed(3) : x.toExponential(1);
const FORMS = ["postS", "post3", "w3", "post2", "w2"] as const;
const row = (word: string, sounds: string[], fold: number, label: string, keyed: { sounds: string[]; tags: string[] }) => {
  const s: any = { ...readers.score(fold, word, sounds), ...stress.score(fold, word, keyed) }; const b = bucket(sounds);
  const flags = Object.fromEntries(FORMS.map((k) => [k, s[k] < THRESHOLDS[k][b]]));
  const cell = (k: string) => `${f(s[k])} (${pct(k, b, s[k]).toFixed(1)}%)${flags[k] ? " **flag**" : ""}`;
  return { cells: `| ${label} | \`${word}\` | /${keyed.sounds.join(" ")}/ | /${s.bestS}/ | ${cell("postS")} \`${s.wUS}\` | /${s.best3}/ | ${cell("post3")} | \`${s.wU3}\` ${cell("w3")} | ${cell("post2")} | \`${s.wU2}\` ${cell("w2")} | /${s.lBest}/ | ${s.lCU ? `\`${s.lCU}\` ${f(s.lC)}` : "—"} | ${s.lVU ? `\`${s.lVU}\` ${f(s.lV)}` : "—"} | ${s.lFlag ? "**flag**" : "pass"} |`, flags, lFlag: s.lFlag as boolean };
};
const head = "| Kind | Spelling | Intended (vowels keyed by stress) | Stress chain best reading | Stress chain P(intended \\| letters, stress) (dict pct), weakest unit | Chain-3 best reading | Chain-3 posterior (dict pct) | Chain-3 weakest unit (dict pct) | Chain-2 posterior | Chain-2 weakest unit | Letter reader best reading | Letter weakest consonant | Letter weakest vowel | Letter flag |\n| --- | --- | --- | --- | --- | --- | ---: | --- | ---: | --- | --- | --- | --- | :---: |";
const out: string[] = [];
out.push(`Chain thresholds (dictionary 5th percentile by syllable bucket): ${JSON.stringify(THRESHOLDS)}`);
out.push(`Letter reader thresholds (WX2): consonant < ${SPIKE.consonant} or vowel < ${SPIKE.vowel}`);
out.push("", "## Witnesses (readers fitted on every fold)", "", head);
const tally: Record<string, Record<string, number>> = {};
const bump = (group: string, key: string, hit: boolean) => { tally[group] ??= {}; tally[group][key] = (tally[group][key] ?? 0) + (hit ? 1 : 0); };
const count: Record<string, number> = {};
for (const w of WITNESSES) {
  const r = row(w.word, w.sounds.split(" "), -1, `${w.kind} witness`, keyedOfText(KEYED[w.word])); out.push(r.cells);
  const g = `${w.kind} witnesses flagged`; count[g] = (count[g] ?? 0) + 1;
  for (const k of FORMS) bump(g, k, r.flags[k]); bump(g, "letter", r.lFlag);
}
out.push("", "## Dictionary controls (readers hold out the control's fold)", "", head);
const bySpelling = new Map(aligned.map((r) => [r.spelling, r]));
for (const c of CONTROLS) {
  const a = bySpelling.get(c); if (!a) { out.push(`| control | \`${c}\` | not in the aligned roots |`); continue; }
  const r = row(c, a.pairs.flatMap((p) => p.sounds.map((s) => s.sound)), a.fold, "control", keyedOfAligned(a)); out.push(r.cells);
  const g = "controls passed"; count[g] = (count[g] ?? 0) + 1;
  for (const k of FORMS) bump(g, k, !r.flags[k]); bump(g, "letter", !r.lFlag);
}
out.push("", "| | Count | Stress chain posterior | Chain-3 posterior | Chain-3 weakest | Chain-2 posterior | Chain-2 weakest | Letter (WX2 thresholds) |", "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const g of Object.keys(tally)) out.push(`| ${g} | ${count[g]} | ${[...FORMS, "letter"].map((k) => tally[g][k]).join(" | ")} |`);
console.log(out.join("\n"));
