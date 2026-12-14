// Scratch: crude spot counts for the rare-pair spelling residuals named in #486, #507, #535 and #536, at HEAD.
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const { generateWord } = await import(`${REPO}/src/index.ts`);
const counts: Record<string, number> = {}; const examples: Record<string, string[]> = {};
const hit = (k: string, seed: number, w: any) => { counts[k] = (counts[k] ?? 0) + 1; (examples[k] ??= []).length < 4 && examples[k].push(`${seed} ${w.written.clean} /${w.pronunciation}/`); };
let chForK = 0, kTotal = 0;
for (let i = 0; i < Number(COUNT); i++) {
  const seed = Number(FIRST) + i;
  const w = generateWord({ seed, trace: true });
  const written: string = w.written.clean; const ipa: string = w.pronunciation.replace(/[ˈˌ.]/g, "");
  if (written.includes("pb")) hit("pb", seed, w);
  if (/^cr/.test(written) && /^kʰ?w/.test(ipa)) hit("cr for /kw/ at the start", seed, w);
  if (/of$/.test(written) && /ʌv$/.test(ipa)) hit("final of for /ʌv/", seed, w);
  if (/ge$/.test(written) && /g$/.test(ipa)) hit("final ge for /g/", seed, w);
  let wordHasChK = false;
  for (const g of w.trace?.graphemeSelections ?? []) {
    if (g.phoneme === "k") { kTotal++; if (String(g.selected ?? g.form ?? g.grapheme ?? "").toLowerCase() === "ch") { chForK++; wordHasChK = true; } }
  }
  if (wordHasChK) hit("word with ch for /k/", seed, w);
}
console.log(`# ${COUNT} words from seed ${FIRST}`);
for (const [k, n] of Object.entries(counts)) console.log(`${k}: ${n}  e.g. ${examples[k].join("; ")}`);
console.log(`/k/ written ch: ${chForK} of ${kTotal} traced /k/ selections`);
