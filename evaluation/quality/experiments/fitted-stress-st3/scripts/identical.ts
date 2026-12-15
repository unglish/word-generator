// Scratch: are an engine's words byte-identical between two checkouts, traced and untraced?
//   bun identical.ts BASE CANDIDATE ENGINE FIRST COUNT
const [BASE, CAND, ENGINE, FIRST, COUNT] = process.argv.slice(2);
const sides = await Promise.all([BASE, CAND].map(async repo => {
  const api = await import(`${repo}/src/index.ts`);
  await import(`${repo}/src/core/engines/sound-first.ts`);
  return api.createGenerator({ ...api.englishConfig, rootEngine: ENGINE });
}));
let differ = 0, first: number | undefined;
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  for (const trace of [false, true]) {
    const [a, b] = sides.map(g => JSON.stringify(g.generateWord({ seed, trace })));
    if (a !== b) { differ++; first ??= seed; }
  }
}
console.log(`${ENGINE}: ${Number(COUNT)} seeds x traced/untraced, differing ${differ}${first !== undefined ? `, first seed ${first}` : ""}`);
