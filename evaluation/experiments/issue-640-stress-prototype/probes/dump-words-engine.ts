// Scratch: one line per seed for a named root engine (default | sound-first).
const [REPO, ENGINE, FIRST, COUNT, OUT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
if (ENGINE === "sound-first") await import(`${REPO}/src/core/engines/sound-first.ts`);
const generator = api.createGenerator(ENGINE === "default" ? api.englishConfig : { ...api.englishConfig, rootEngine: ENGINE });
const lines: string[] = [];
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  const w = generator.generateWord({ seed });
  lines.push(`${seed}\t${w.written.clean}\t${w.pronunciation}`);
}
await Bun.write(OUT, lines.join("\n") + "\n");
console.log(`${lines.length} words -> ${OUT}`);
