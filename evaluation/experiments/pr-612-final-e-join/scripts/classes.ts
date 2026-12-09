// Compare a letters+final-sound reading of the root's final e with the writers' letter groups.
import { readFileSync } from "node:fs";
const rows = readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((r) => !r.error && r.affixed && r.suffix);
const V = new Set(["i:", "ɪ", "eɪ", "ɛ", "æ", "ɑ", "ɔ", "əʊ", "ʊ", "u", "ʌ", "ə", "ɚ", "ɜ", "aɪ", "aʊ", "ɔɪ"]);
function letterClass(root: string, sounds: any[]): string {
  if (!/e$/.test(root)) return "none";
  const last = sounds.at(-1);
  const lastSyl = sounds.filter((s) => s.syl === last.syl);
  const open = !lastSyl.some((s) => s.slot === "coda");
  if (!open) return /[cg]e$/.test(root) ? `softening:${last.s}` : "silent";
  if (last.s === "ɚ" && /re$/.test(root)) return /[aeiouy]re$/.test(root) ? "silent-r" : (/[cg]re$/.test(root) ? `rhotic-cg:${sounds.at(-2)?.s}` : "rhotic");
  return /[aeiouy]e$/.test(root) ? "vowel:Ve" : `vowel:Ce:${root.slice(-3)}`;
}
function groupClass(v: any, sounds: any[]): string {
  const g = v.groups.at(-1); if (!g || !/e$/.test(g[0])) return "none";
  const ss = g[1].map((i: number) => sounds[i]?.s);
  const lastS = ss.at(-1);
  if (!lastS) return "silent(∅)";
  if (V.has(lastS)) return `${g[0]}=${ss.join("+")}`;
  return `cons:${g[0]}=${ss.join("+")}`;
}
for (const w of ["legacy", "other"]) {
  const tally = new Map<string, number>();
  const ex = new Map<string, string[]>();
  for (const r of rows) {
    const v = r[w]; if (!v || v.error) continue;
    const lc = letterClass(v.root, r.sounds);
    if (lc === "none") continue;
    const gc = groupClass(v, r.sounds);
    const key = `${lc.padEnd(22)} | ${gc}`;
    tally.set(key, (tally.get(key) ?? 0) + 1);
    const e = ex.get(key) ?? []; if (e.length < 3) e.push(`${r.seed}:${v.root}+${r.suffix}→${(v.parts ?? []).join("·")}`); ex.set(key, e);
  }
  console.log(`\n== ${w}`);
  const byClass = new Map<string, number>();
  for (const [k, n] of tally) { const c = k.split("|")[0].trim().split(":")[0]; byClass.set(c, (byClass.get(c) ?? 0) + n); }
  console.log([...byClass].map(([k, n]) => `${k}=${n}`).join("  "));
  for (const [k, n] of [...tally].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(5), k, " ", ex.get(k)!.join("  "));
}
