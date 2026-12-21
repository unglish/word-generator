// Supplementary counts: #618 thresholds, #487 union, #658 -inging, #486 chi/tsh/se breakdown.
import { readFileSync } from "node:fs";
import { rootFromAligned as soundRootFromAligned, onsetInventory, resyllabify, rankSequences, sequencesOf } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/sound-sequences.ts";
const [onPath, alignedPath] = process.argv.slice(2);
const ON = readFileSync(onPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const aligned = readFileSync(alignedPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const dictS = aligned.map(soundRootFromAligned); const onsets = onsetInventory(dictS); const dict = dictS.map((r) => resyllabify(r, onsets));
const gen = ON.map((r: any) => resyllabify({ label: String(r.id), syllables: r.lex.map(([o, n, c, s]: any) => ({ onset: o, nucleus: n, coda: c, stressed: s !== "" })) }, onsets));
const ranking = rankSequences(dict, gen, 10);
const seqs = gen.map((r) => sequencesOf(r));
for (const [name, pick] of [["ratio>=20", (r: any) => r.ratio >= 20], ["ratio>=10", (r: any) => r.ratio >= 10], ["ratio>=5", (r: any) => r.ratio >= 5], ["absent & gen>=50", (r: any) => r.dictionary.roots === 0 && r.generated.roots >= 50], ["absent (any, gen>=10)", (r: any) => r.dictionary.roots === 0]] as const) {
  const set = new Set(ranking.rows.filter(pick).map((r) => r.sequence));
  const words = seqs.filter((s) => [...s].some((x) => set.has(x))).length;
  // expected: sum over flagged rows of dictionary-rate * N is an upper bound on what English would give
  const exp = ranking.rows.filter(pick).reduce((a, r) => a + r.dictionary.roots / dict.length * gen.length, 0);
  console.log(`618 ${name}: sequences ${set.size}, words ${words}, dictionary-rate roots (sum over rows) ${exp.toFixed(0)}`);
}
const zx = ON.filter((r: any) => r.snd[0]?.[0] === "z" && r.root.startsWith("x"));
console.log("487 union non-e/y or prefix:", zx.filter((r: any) => !/^x[ey]/.test(r.root) || r.parts[0]?.[0] === "prefix").length, "prefix & e/y:", zx.filter((r: any) => /^x[ey]/.test(r.root) && r.parts[0]?.[0] === "prefix").length);
const ingRoot = ON.filter((r: any) => { const l = r.lex.at(-1); return l[1].join() === "ɪ" && l[2].join() === "ŋ" && (r.suf === "ing" || r.suf === "ed"); });
const byStress: Record<string, number> = {}; for (const r of ingRoot) { const k = `${r.lex.length === 1 ? "mono" : "poly"} ${r.lex.at(-1)[3] ? "stressed" : "unstressed"} +${r.suf}`; byStress[k] = (byStress[k] ?? 0) + 1; }
console.log("658 roots ending /ɪŋ/ + ed/ing:", JSON.stringify(byStress), ingRoot.filter((r: any) => r.lex.length > 1).slice(0, 4).map((r: any) => `${r.id} ${r.w}`).join(" | "));
const VOW = new Set(["i:","ɪ","ɛ","ə","ɜ","ɚ","æ","ɑ","ɔ","ʊ","u","ʌ","eɪ","aɪ","əʊ","ɔɪ","aʊ","ɛə","ɪə","ʊə"]);
const br: Record<string, number> = {};
for (const r of ON) r.grp.forEach(([letters, phones]: any) => { if (phones.length !== 1 || r.snd[phones[0]][0] !== "ʃ") return; const n = r.snd[phones[0] + 1]; if (n && n[2] !== "n") br[letters] = (br[letters] ?? 0) + 1; });
console.log("486 SH before consonant (any slot) by letters:", JSON.stringify(br));
