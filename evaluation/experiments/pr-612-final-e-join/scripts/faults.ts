// Outcome-based join fault counts on the study's fixed-sound samples, before and after.
import { readFileSync } from "node:fs";
const V = new Set(["i:", "ɪ", "eɪ", "ɛ", "æ", "ɑ", "ɔ", "əʊ", "ʊ", "u", "ʌ", "ə", "ɚ", "ɜ", "aɪ", "aʊ", "ɔɪ"]);
const load = (p: string) => new Map(readFileSync(p, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.error && r.affixed && r.suffix).map((r) => [r.seed, r]));
const before = load(process.argv[2]), after = load(process.argv[3]);
type K = "legacy" | "other";
function judge(r: any, w: K) {
  const v = r[w]; if (!v || v.error || !v.parts) return null;
  const root: string = v.root, jr: string = v.joinedRoot ?? root, sfx: string = v.parts.at(-1) ?? "";
  const g = v.groups.at(-1); const ss = g[1].map((i: number) => r.sounds[i]?.s);
  const eLost = /e$/.test(root) && jr === root.slice(0, -1);
  const vowelGroup = g[1].length === 1 && V.has(ss[0]) && /e$/.test(g[0]) && !/re$/.test(g[0]);
  const res: Record<string, boolean> = {};
  res.vowelLost = vowelGroup && eLost;
  res.vowelMerged = res.vowelLost && /^e/.test(sfx) && /[aeiouy]e$/.test(g[0]);
  res.vowelLostOther = res.vowelLost && !res.vowelMerged;
  res.vowelLostBeforeNonE = res.vowelLost && !/^e/.test(sfx);
  res.vowelLoneMergedBeforeE = res.vowelLost && /^e/.test(sfx) && !/[aeiouy]e$/.test(g[0]);
  res.reLost = g[0] === "re" && /[b-df-hj-np-tv-z]re$/.test(root) && ss.includes("ɚ") && /[aeiouy]/.test(sfx[0] ?? "") && /[b-df-hj-np-tv-z]r$/.test(jr);
  res.softLost = /[gc]e$/.test(g[0]) && g[1].length === 1 && ["dʒ", "s"].includes(ss[0]) && /^[aou]/.test(sfx) && eLost;
  res.yLeft = /[^aeiou]y$/.test(jr) && !/^i/.test(sfx);
  res.ordinaryDrop = /e$/.test(root) && g[1].length > 0 && !V.has(ss.at(-1)) && /^[aeiouy]/.test(sfx) && eLost && !res.softLost;
  res.silentKept = /e$/.test(root) && /[b-df-hj-np-tv-z]e$/.test(root) && g[1].length > 0 && !V.has(ss.at(-1)) && /^[aeiou]/.test(sfx) && jr === root && !/[gc]e$/.test(root);
  res.threeVowels = /[aeiouy]{3}/.test(v.final.toLowerCase()) && !/[aeiouy]{3}/.test(root.toLowerCase());
  res.ii = /i$/.test(jr) && /^i/.test(sfx);
  return res;
}
const keys = ["vowelLost", "vowelMerged", "vowelLostOther", "vowelLostBeforeNonE", "vowelLoneMergedBeforeE", "reLost", "softLost", "yLeft", "ordinaryDrop", "silentKept", "threeVowels", "ii"];
for (const w of ["legacy", "other"] as K[]) {
  const tb: Record<string, number> = {}, ta: Record<string, number> = {};
  let n = 0, sameOrdinary = 0, ordinaryBoth = 0;
  const ex: Record<string, string[]> = {};
  for (const [seed, rb] of before) {
    const ra = after.get(seed); if (!ra) continue;
    const jb = judge(rb, w), ja = judge(ra, w); if (!jb || !ja) continue; n++;
    for (const k of keys) { if (jb[k]) tb[k] = (tb[k] ?? 0) + 1; if (ja[k]) { ta[k] = (ta[k] ?? 0) + 1; (ex[k] ??= []).length < 6 && ex[k].push(`${seed}:${ra[w].parts.join("·")}`); } }
    if (jb.ordinaryDrop) { ordinaryBoth++; if (ja.ordinaryDrop && rb[w].final === ra[w].final) sameOrdinary++; }
  }
  console.log(`\n== ${w === "other" ? "fitted-pair-trigram" : "legacy"}: ${n} suffixed words`);
  for (const k of keys) console.log(k.padEnd(16), String(tb[k] ?? 0).padStart(5), "→", String(ta[k] ?? 0).padStart(5), "  ", (ex[k] ?? []).join("  "));
  console.log(`ordinary drops before: ${ordinaryBoth}; unchanged word after: ${sameOrdinary}`);
}
