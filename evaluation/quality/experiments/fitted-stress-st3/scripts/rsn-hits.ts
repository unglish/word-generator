// Scratch: words whose trace records repairStressedNuclei, with root length and the repair.
//   bun rsn-hits.ts REPO FIRST COUNT
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
let hits = 0, multi = 0;
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  const w = api.generateWord({ seed, trace: true });
  const reps = w.trace.repairs.filter((r: any) => r.rule === "repairStressedNuclei");
  if (!reps.length) continue;
  hits++;
  const n = w.lexical.root.length;
  if (n > 1) multi++;
  if (hits <= 12) console.log(seed, w.written.clean, w.pronunciation, "root syllables", n, JSON.stringify(reps), JSON.stringify(w.trace.fittedStress));
}
console.log({ hits, multiSyllableRoots: multi, seeds: Number(COUNT) });
