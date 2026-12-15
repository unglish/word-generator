// Scratch: do structural repairs ever change a joint-rime-onset root's syllable count from its shape plan?
//   bun plan-length.ts REPO FIRST COUNT
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
const g = api.createGenerator(api.englishConfig);
let roots = 0, mismatch = 0;
for (let k = 0; k < Number(COUNT); k++) {
  for (const syllableCount of [0, 4, 7]) {
    const w = g.generateWord({ seed: Number(FIRST) + k, trace: true, ...(syllableCount ? { syllableCount } : {}) });
    const stressed = w.trace.stages.filter((s: any) => s.name === "applyStress");
    const plans = w.trace.syllablePlans?.length;
    for (const s of stressed) { roots++; if (s.after.length !== plans) mismatch++; }
  }
}
console.log({ roots, mismatch });
