// Scratch: words ending in written y whose last vowel is /aɪ/ (lately /ˈleɪtˌlaɪ/), and words with /ɜ/, per side.
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
let yAi = 0, yI = 0, er3 = 0; const ex: string[] = [];
for (let k = 0; k < Number(COUNT); k++) {
  const w = api.generateWord({ seed: Number(FIRST) + k });
  const ipa = w.pronunciation, sp = w.written.clean;
  if (/y$/.test(sp) && /aɪ$/.test(ipa)) { yAi++; if (ex.length < 8) ex.push(`${sp} /${ipa}/`); }
  if (/y$/.test(sp) && /i:$/.test(ipa)) yI++;
  if (ipa.includes("ɜ")) er3++;
}
console.log(`y for final /aɪ/: ${yAi}  y for final /i:/: ${yI}  words with /ɜ/: ${er3}  e.g. ${ex.join(", ")}`);
