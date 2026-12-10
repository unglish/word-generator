// Vowel sounds written with no vowel letter, as each table holds them.
// Usage: bun table-pairs.ts DATA_DIR
import { readFileSync } from "node:fs";
import { join } from "node:path";
const dir = process.argv[2];
const VOWELS = new Set(["aɪ","aʊ","eɪ","i:","u","æ","ɑ","ɔ","ɔɪ","ə","əʊ","ɚ","ɛ","ɪ","ʊ","ʌ","ɜ"]);
const plain = (s: string) => s.replace(/[+-]\$$/, "");
const vowelless = (l: string) => !/[aeiouy]/.test(l);
const kept = (letters: string, sounds: string[]) =>
  (sounds.length === 2 && sounds.includes("ə") && sounds.some(s => !VOWELS.has(s))) || (letters === "r" && sounds.length === 1 && sounds[0] === "ɚ");
const out: string[] = [];
const bigram = JSON.parse(readFileSync(join(dir, "fitted-pair-bigram-v2.json"), "utf8"));
const totals = new Map<number, number>();
bigram.follows.forEach((f: number[]) => { for (let k = 0; k < f.length; k += 2) totals.set(f[k], (totals.get(f[k]) ?? 0) + f[k + 1]); });
bigram.pairs.forEach((key: string, i: number) => {
  if (!key) return; const [letters, ...raw] = key.split(" "); const sounds = raw.map(plain);
  if (vowelless(letters) && sounds.some(s => VOWELS.has(s))) out.push(`pair\t${key}\t${totals.get(i)}\t${kept(letters, sounds) ? "exception" : "OFFENDING"}`);
});
const control = JSON.parse(readFileSync(join(dir, "fitted-writer-v1.json"), "utf8"));
for (const [sound, letters] of Object.entries<Record<string, number>>(control.sounds)) for (const [l, n] of Object.entries(letters))
  if (VOWELS.has(sound) && vowelless(l)) out.push(`control-sound\t${l} ${sound}\t${n}\t${kept(l, [sound]) ? "exception" : "OFFENDING"}`);
for (const [seq, { joint }] of Object.entries<any>(control.sequences)) for (const [l, n] of Object.entries<number>(joint)) {
  const sounds = seq.split(" ");
  if (sounds.some((s: string) => VOWELS.has(s)) && vowelless(l)) out.push(`control-seq\t${l} ${seq}\t${n}\t${kept(l, sounds) ? "exception" : "OFFENDING"}`);
}
console.log(`source\t${JSON.stringify(control.source.leftOut)}\troots ${control.source.roots}`);
console.log(out.join("\n"));
console.log(`offending ${out.filter(l => l.endsWith("OFFENDING")).length}`);
