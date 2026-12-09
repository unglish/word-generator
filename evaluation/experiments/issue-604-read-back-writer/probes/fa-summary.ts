// Fork A held-out flag rates from dict-scores.jsonl: each reader form, flagged below the dictionary's held-out 5th
// percentile for the syllable bucket (the dictionary rate is 5% by construction, a little more with ties); the letter
// reader with the WX2 thresholds. Also the share whose best reading equals the intended sounds.
//   bun fa-summary.ts DICT_SCORES.jsonl
import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
const VOWELS = new Set(["ə", "ɪ", "i:", "ɛ", "æ", "ɑ", "ɔ", "ʊ", "u", "ʌ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "ɚ", "ɜ"]);
const bucketOf = (sounds: string[]) => { const n = sounds.filter((s) => VOWELS.has(s)).length; return n >= 4 ? "4+" : String(Math.max(1, n)); };
const FORMS = ["postS", "wS", "post3", "w3", "wV3", "wC3", "post2", "w2"];
const BUCKETS = ["1", "2", "3", "4+"];
const thr: Record<string, Record<string, number>> = {};
for (const f of FORMS) {
  thr[f] = {};
  for (const b of BUCKETS) { const a = rows.filter((r) => bucketOf(r.sounds.split(" ")) === b).map((r) => r.cols.dict[f]).sort((x: number, y: number) => x - y); thr[f][b] = a[Math.floor(0.05 * (a.length - 1))]; }
}
const COLS = ["dict", "legacy", "bigram", "trigram"];
const out: string[] = [`Thresholds (dictionary held-out 5th percentile): ${JSON.stringify(thr)}`, ""];
out.push(`| Column | Roots | ${FORMS.map((f) => `${f} flag`).join(" | ")} | letter flag (WX2) | letter: consonant | letter: vowel | chain-3 best = intended | letter best = intended |`);
out.push(`| --- | ---: | ${FORMS.map(() => "---:").join(" | ")} | ---: | ---: | ---: | ---: | ---: |`);
const pc = (x: number, n: number) => `${(100 * x / n).toFixed(1)}%`;
for (const c of COLS) {
  const got = rows.filter((r) => r.cols[c]);
  const n = got.length;
  const flags = FORMS.map((f) => got.filter((r) => r.cols[c][f] < thr[f][bucketOf(r.sounds.split(" "))]).length);
  const lf = got.filter((r) => r.cols[c].lFlag).length;
  const lc = got.filter((r) => r.cols[c].lC < 0.02).length, lv = got.filter((r) => r.cols[c].lV < 0.001).length;
  const e3 = got.filter((r) => r.cols[c].best3 === r.sounds).length, el = got.filter((r) => r.cols[c].lBest === r.sounds).length;
  out.push(`| ${c} | ${n} | ${flags.map((x) => pc(x, n)).join(" | ")} | ${pc(lf, n)} | ${pc(lc, n)} | ${pc(lv, n)} | ${pc(e3, n)} | ${pc(el, n)} |`);
}
out.push("", "By syllable bucket, stress-chain posterior / chain-3 posterior / chain-3 weakest / letter flag:", "", "| Column | 1 | 2 | 3 | 4+ |", "| --- | --- | --- | --- | --- |");
for (const c of COLS) {
  const cells = BUCKETS.map((b) => {
    const got = rows.filter((r) => r.cols[c] && bucketOf(r.sounds.split(" ")) === b); const n = got.length;
    return `${pc(got.filter((r) => r.cols[c].postS < thr.postS[b]).length, n)} / ${pc(got.filter((r) => r.cols[c].post3 < thr.post3[b]).length, n)} / ${pc(got.filter((r) => r.cols[c].w3 < thr.w3[b]).length, n)} / ${pc(got.filter((r) => r.cols[c].lFlag).length, n)}`;
  });
  out.push(`| ${c} | ${cells.join(" | ")} |`);
}
// Agreement between readers on the trigram column: how often each flags what the other passes.
const tri = rows.filter((r) => r.cols.trigram);
const f3 = (r: any) => r.cols.trigram.postS < thr.postS[bucketOf(r.sounds.split(" "))];
const fw = (r: any) => r.cols.trigram.w3 < thr.w3[bucketOf(r.sounds.split(" "))];
const fl = (r: any) => r.cols.trigram.lFlag;
out.push("", `Trigram column agreement (n=${tri.length}): postS&letter ${tri.filter((r) => f3(r) && fl(r)).length}, postS only ${tri.filter((r) => f3(r) && !fl(r)).length}, letter only ${tri.filter((r) => !f3(r) && fl(r)).length}; w3&letter ${tri.filter((r) => fw(r) && fl(r)).length}, w3 only ${tri.filter((r) => fw(r) && !fl(r)).length}, letter only ${tri.filter((r) => !fw(r) && fl(r)).length}`);
console.log(out.join("\n"));
