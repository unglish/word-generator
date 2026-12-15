// Scratch: words whose pronunciation has /ə/ directly before a vowel across a syllable break (e.g. /rə.ɪŋ/),
// and words with two adjacent stressed syllables at the root start. bun schwa-hiatus.ts REPO FIRST COUNT
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
const vowelStart = /^[ˈˌ]?(ə|ɪ|i:|ɚ|ɛ|æ|eɪ|ɑ|aɪ|əʊ|ɔ|ʌ|u|aʊ|ʊ|ɔɪ|ɜ)/;
let hiatus = 0; const ex: string[] = [];
for (let k = 0; k < Number(COUNT); k++) {
  const w = api.generateWord({ seed: Number(FIRST) + k });
  const sy = w.syllables;
  for (let i = 0; i + 1 < sy.length; i++) {
    const a = sy[i], b = sy[i + 1];
    if (a.coda.length === 0 && a.nucleus.at(-1)?.sound === "ə" && b.onset.length === 0) {
      hiatus++; if (ex.length < 8) ex.push(`${w.written.clean} /${w.pronunciation}/`); break;
    }
  }
}
console.log(`${REPO.split("/").pop()}: words with /ə/ before an onsetless syllable ${hiatus}/${COUNT}; e.g. ${ex.join(", ")}`);
