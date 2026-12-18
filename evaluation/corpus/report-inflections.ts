/** npm run report:inflections */
import { readInflectionReference, scoreInflections } from "./inflection-reference.js";

const { observations, rimes, suffixed } = readInflectionReference();
const totals = new Map<string, number>();
for (const { final, total } of rimes.values()) totals.set(final, (totals.get(final) ?? 0) + total);
const counts = new Map<string, { ed: number; ing: number; s: number }>();
for (const { contexts, ending } of observations) {
  const final = contexts.find(key => key.startsWith("final "))!;
  const row = counts.get(final) ?? { ed: 0, ing: 0, s: 0 };
  row[ending]++;
  counts.set(final, row);
}

console.log({ suffixed, competing: observations.length });
console.table([...totals.keys()].sort().map(final => ({
  final, ...(counts.get(final) ?? { ed: 0, ing: 0, s: 0 }), suffixed: totals.get(final),
})));
console.table(scoreInflections(observations));
