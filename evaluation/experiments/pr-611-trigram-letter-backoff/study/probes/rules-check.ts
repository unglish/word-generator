// How many fitted roots each known-error rule flags, with the first 8 in corpus order.
import { aligned, fitted } from "./common.ts";
import { pairRules, isKnownMisaligned } from "./rules.ts";
const roots = fitted(aligned); const by: Record<string, string[]> = {}; let any = 0;
for (const r of roots) {
  const hits = new Set<string>(); r.pairs.forEach((_, k) => pairRules(r.pairs, k).forEach((n) => hits.add(n)));
  if (hits.size) any++;
  for (const h of hits) (by[h] ??= []).push(r.spelling + "=" + r.pairs.map((p) => `${p.letters}/${p.sounds.map((s) => s.sound).join(" ")}`).join("·"));
}
console.log(`fitted roots ${roots.length}; flagged by any rule ${any} (${(100 * any / roots.length).toFixed(2)}%)`);
for (const [n, l] of Object.entries(by)) console.log(`\n${n}: ${l.length}\n  ${l.slice(0, 8).join("\n  ")}`);
// The pairs each rule matches, most frequent first.
import { keyOf } from "./model.ts";
import { RULES } from "./rules.ts";
for (const [n, f] of Object.entries(RULES)) {
  const c = new Map<string, number>();
  for (const r of roots) r.pairs.forEach((p, k) => { if (f(r.pairs, k)) c.set(keyOf(p), (c.get(keyOf(p)) ?? 0) + 1); });
  console.log(`\n${n} pairs: ${[...c].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k.replace(" ", "=/")}/ ${v}`).join(", ")}`);
}
