// Dropped one-sound pair keys: main's fitted bigram table (pinned base-out) vs a refit table.
import { readFileSync } from "node:fs";
const [base, next, perKey] = process.argv.slice(2).map(p => JSON.parse(readFileSync(p, "utf8")).pairs as string[]);
const one = (k: string) => k.split(" ").length === 2;
const gone = (t: string[]) => { const s = new Set(t); return base.filter(k => k && !s.has(k)); };
const g = gone(next);
console.log("base pairs", base.length - 1, "refit pairs", next.length - 1, "dropped", g.length, "all one-sound", g.every(one), "two-sound dropped", g.filter(k => !one(k)).length);
if (perKey) { const p = new Set(gone(perKey)); console.log("per-key dropped", p.size, "pooled ⊂ per-key", g.every(k => p.has(k)), "back:", [...p].filter(k => !g.includes(k)).length); }
const s = new Set(next);
for (const k of ["dd d+$", "dd d", "ugh f+$", "ugh f", "gh f+$", "ce ʃ-$", "ce ʃ", "r w", "pb b", "aye aɪ+$", "ge g+$", "chi ʃ", "tsh ʃ", "se ʃ", "teth θ", "th θ"]) console.log(JSON.stringify(k), s.has(k) ? "kept" : "dropped");
