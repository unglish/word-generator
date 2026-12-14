// Scratch: how often each repair stage changes the selected root, from public traces.
const REPO = process.argv[2];
const first = Number(process.argv[3]); const count = Number(process.argv[4]);
const { generateWord } = await import(`${REPO}/src/index.ts`);
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);
const rules = new Map<string, number>(); const rootsWith = new Map<string, number>(); const stressedTo = new Map<string, number>();
const events = new Map<string, number>(); const bridges = new Map<string, number>(); const wordsWithEvent = new Map<string, number>();
let anyRepair = 0, poly = 0, polyStressRepair = 0, mono = 0, monoStressRepair = 0, withSchwaOnly = 0;
const examples = new Map<string, string[]>();
for (let k = 0; k < count; k++) {
  const seed = first + k;
  const w = generateWord({ seed, trace: true });
  const t = w.trace;
  const seen = new Set<string>();
  for (const r of t.repairs ?? []) {
    bump(rules, r.rule); seen.add(r.rule);
    if (r.rule === "repairStressedNuclei") bump(stressedTo, `${r.before}>${r.after}`);
    const list = examples.get(r.rule) ?? []; if (list.length < 4) { list.push(`${seed} ${w.written.clean} /${w.pronunciation}/ ${r.before}>${r.after}`); examples.set(r.rule, list); }
  }
  for (const rule of seen) bump(rootsWith, rule);
  if (seen.size) anyRepair++;
  const n = w.lexical.root.length;
  if (n === 1) { mono++; if (seen.has("repairStressedNuclei")) monoStressRepair++; } else { poly++; if (seen.has("repairStressedNuclei")) polyStressRepair++; }
  const seenEvents = new Set<string>();
  for (const e of t.structural ?? []) {
    if (e.event === "aspirationDecision") continue;
    bump(events, e.event); seenEvents.add(e.event);
    if (e.event === "vowelHiatusFallback" || e.inserted) bump(bridges, `${e.event}:${e.inserted}`);
  }
  for (const e of seenEvents) bump(wordsWithEvent, e);
}
const pct = (x: number, of: number) => `${(100 * x / of).toFixed(2)}%`;
console.log(`# ${count} words, seeds ${first}..${first + count - 1} (selected attempt's trace)`);
console.log(`words with any recorded repair: ${anyRepair} (${pct(anyRepair, count)})`);
console.log(`repairStressedNuclei fired: monosyllabic roots ${monoStressRepair}/${mono} (${pct(monoStressRepair, mono)}), longer roots ${polyStressRepair}/${poly} (${pct(polyStressRepair, poly)})`);
console.log("\nwords per repair rule:"); for (const [rule, n] of [...rootsWith].sort((a, b) => b[1] - a[1])) console.log(`  ${rule.padEnd(36)} ${String(n).padStart(6)} ${pct(n, count)}   e.g. ${(examples.get(rule) ?? []).slice(0, 2).join(" ; ")}`);
console.log("\nrepairStressedNuclei replacements (top 25):"); console.log("  " + [...stressedTo].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, n]) => `${k} ${n}`).join(" | "));
const toVowel = new Map<string, number>(); for (const [k, n] of stressedTo) toVowel.set(k.split(">")[1], (toVowel.get(k.split(">")[1]) ?? 0) + n);
console.log("  by replacement vowel: " + [...toVowel].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(" | "));
console.log("\nwords per structural event:"); for (const [e, n] of [...wordsWithEvent].sort((a, b) => b[1] - a[1])) console.log(`  ${e.padEnd(36)} ${String(n).padStart(6)} ${pct(n, count)}`);
console.log("inserted bridges: " + [...bridges].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(" | "));
