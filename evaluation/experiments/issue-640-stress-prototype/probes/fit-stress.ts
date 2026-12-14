// Scratch: fit the prototype's stress table from the aligned dictionary roots.
// Model: P(pattern | syllable count) x product over syllables of P(vowel, open or closed | stress level, position).
// Syllables are the corpus's own (sound.syllable, sound.slot), the split the engine tables were fitted from.
import { readFileSync, writeFileSync } from "node:fs";
const [ALIGNED, OUT] = process.argv.slice(2);
const level: Record<string, string> = { primary: "P", secondary: "S", unstressed: "U" };
const prior: Record<string, Record<string, number>> = {};
const emission: Record<string, Record<string, number>> = {};
const features = new Set<string>();
let roots = 0;
for (const line of readFileSync(ALIGNED, "utf8").trim().split("\n")) {
  const record = JSON.parse(line);
  const syllables: { nucleus: string[]; coda: string[]; stress: string }[] = [];
  for (const sound of record.pairs.flatMap((pair: any) => pair.sounds)) {
    syllables[sound.syllable] ??= { nucleus: [], coda: [], stress: level[sound.stress] };
    if (sound.slot === "nucleus") syllables[sound.syllable].nucleus.push(sound.sound);
    if (sound.slot === "coda") syllables[sound.syllable].coda.push(sound.sound);
  }
  const n = syllables.length;
  if (n < 2) continue;
  roots++;
  const pattern = syllables.map((s) => s.stress).join("");
  (prior[n] ??= {})[pattern] = (prior[n][pattern] ?? 0) + 1;
  syllables.forEach((s, i) => {
    const position = i === 0 ? "initial" : i === n - 1 ? "final" : "medial";
    const feature = `${s.nucleus.join(" ")}/${s.coda.length ? "closed" : "open"}`;
    const key = `${s.stress}/${position}`;
    (emission[key] ??= {})[feature] = (emission[key][feature] ?? 0) + 1;
    features.add(feature);
  });
}
const emissionTotals = Object.fromEntries(Object.entries(emission).map(([k, v]) => [k, Object.values(v).reduce((a, b) => a + b, 0)]));
writeFileSync(OUT, JSON.stringify({ alpha: 0.1, featureCount: features.size, prior, emission, emissionTotals }));
console.log(`fitted from ${roots} roots of 2+ syllables; ${features.size} features; patterns per length: ${Object.entries(prior).map(([n, p]) => `${n}:${Object.keys(p).length}`).join(" ")}`);
