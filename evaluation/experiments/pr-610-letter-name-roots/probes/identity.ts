// The default generator's words, before and after, seeds 0..N-1 with morphology on and traces on: SHA-256 of each.
//   REPO=$PWD BEFORE=<before-tree> bun identity.ts N
import { createHash } from "node:crypto";
const n = Number(process.argv[2]);
const digest = async (R: string) => {
  const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
  const g = createGenerator(englishConfig); const h = createHash("sha256");
  for (let seed = 0; seed < n; seed++) h.update(JSON.stringify(g.generateWord({ seed, trace: true }))).update("\n");
  return h.digest("hex");
};
const b = await digest(process.env.BEFORE!), a = await digest(process.env.REPO!);
console.log(JSON.stringify({ words: n, before: b, after: a, equal: a === b }));
