// Scratch: roots with two primaries, and roots whose final stress differs from the stress stage's output, by cause.
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
const g = api.createGenerator(api.englishConfig);
const lv = (s: any) => (s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U");
const t: Record<string, number> = {};
const bump = (k: string) => (t[k] = (t[k] ?? 0) + 1);
for (let k = 0; k < Number(COUNT); k++) {
  const w = g.generateWord({ seed: Number(FIRST) + k, trace: true });
  const root = w.lexical.root.map(lv).join("");
  const stressed = w.trace.stages.find((s: any) => s.name === "applyStress")?.after.map(lv).join("") ?? "";
  const suffix = w.trace.morphology?.suffix ?? "";
  if (root.split("P").length - 1 > 1) bump(`two primaries (suffix ${suffix || "none"})`);
  if (stressed && stressed !== root) {
    const rules = [...new Set((w.trace.repairs ?? []).map((r: any) => r.rule))].sort().join("+") || "no repair";
    bump(`differs from stress stage: ${rules}${suffix ? " | suffixed" : ""}`);
  }
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(t).sort((a, b) => b[1] - a[1])), null, 1));
