// Scratch: one line per seed, written form and pronunciation, for paired comparisons.
const [REPO, FIRST, COUNT, OUT] = process.argv.slice(2);
const { generateWord } = await import(`${REPO}/src/index.ts`);
const lines: string[] = [];
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  const w = generateWord({ seed });
  lines.push(`${seed}\t${w.written.clean}\t${w.pronunciation}`);
}
await Bun.write(OUT, lines.join("\n") + "\n");
let counters = "";
try { counters = JSON.stringify((await import(`${REPO}/src/core/proto-stress.ts`)).protoCounters); } catch { /* main has no prototype module */ }
console.log(`${lines.length} words -> ${OUT} ${counters}`);
