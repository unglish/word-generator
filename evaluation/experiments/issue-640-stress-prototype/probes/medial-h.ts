// Scratch: where does a root-medial /h/ come from? Share that the hiatus bridge inserted.
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const { generateWord } = await import(`${REPO}/src/index.ts`);
let rootsWithMedialH = 0, bridged = 0, medialH = 0, afterOpen = 0; const ex: string[] = [];
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  const w = generateWord({ seed, trace: true });
  const root = w.lexical.root;
  let has = false;
  root.forEach((s: any, i: number) => {
    if (i > 0 && s.onset.length === 1 && s.onset[0].sound === "h") { has = true; medialH++; if (root[i - 1].coda.length === 0) afterOpen++; }
  });
  if (!has) continue;
  rootsWithMedialH++;
  const viaBridge = (w.trace.structural ?? []).some((e: any) => e.event === "vowelHiatusFallback" && e.inserted === "h");
  if (viaBridge) bridged++; else if (ex.length < 6) ex.push(`${seed} ${w.written.clean} /${w.pronunciation}/`);
}
console.log(`${COUNT} words: roots with a medial lone /h/ onset ${rootsWithMedialH}; of those, the selected attempt's trace records an /h/ bridge in ${bridged} (${(100 * bridged / rootsWithMedialH).toFixed(1)}%)`);
console.log(`medial /h/ onsets ${medialH}, after an open syllable ${afterOpen}`);
console.log("not bridged, e.g.: " + ex.join("; "));
