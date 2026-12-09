// How often a generated root's last sound has no pair that ends a fitted root (variant E falls back to its plain pairs).
import { aligned, fitted, readFixed, soundsOfSyllables } from "./common.ts";
const finals = new Set(fitted(aligned).map((r) => r.pairs.at(-1)!.sounds.at(-1)!.sound));
const by = new Map<string, number>(); let n = 0;
for (const r of readFixed(process.argv[2])) { const s = soundsOfSyllables(r.syl).at(-1)!.s; if (!finals.has(s)) { n++; by.set(s, (by.get(s) ?? 0) + 1); } }
console.log(`${n} of 50000 roots end in a sound no fitted root ends in:`, Object.fromEntries(by));
