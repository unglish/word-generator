// Scratch: how often each selected-ending situation occurs per seed, for sizing findExample searches.
// bun rates.ts REPO FIRST COUNT
const [REPO, FIRST, COUNT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
const { englishConfig, createGenerator } = api;
const { unstressedRootEnding, ...pronunciation } = englishConfig.pronunciation;
const forced = (template?: string) => template ? { morphology: { ...englishConfig.morphology, templateWeights: { bare: 0, suffixed: 0, prefixed: 0, both: 0, [template]: 1 } } } : {};
const pair = (template?: string) => [createGenerator({ ...englishConfig, pronunciation, ...forced(template) }), createGenerator({ ...englishConfig, ...forced(template) })];
const finalRootVowel = (word: any) => {
  const root = word.lexical.root, last = root.at(-1);
  if (root.length < 2 || last.stress || last.nucleus.length !== 1 || last.coda.length !== 1 || last.coda[0].sound !== "k") return undefined;
  return last.nucleus[0].sound;
};
const runs: Record<string, any[]> = { default: pair(), prefixed: pair("prefixed"), both: pair("both"), bare: pair("bare"), suffixed: pair("suffixed") };
const hits: Record<string, number[]> = {};
for (let k = 0; k < Number(COUNT); k++) {
  const seed = Number(FIRST) + k;
  for (const [name, [control, reading]] of Object.entries(runs)) {
    const original = control.generateWord({ seed, trace: true });
    if (finalRootVowel(original) !== "i:") continue;
    const word = reading.generateWord({ seed, trace: true });
    if (word.pronunciation === original.pronunciation) continue;
    const key = `${name}: reading in a ${original.trace.morphology?.template} word`;
    (hits[key] ??= []).push(seed);
  }
}
for (const [k, v] of Object.entries(hits)) console.log(k, v.length, "first", v.slice(0, 4).join(","), "mean gap", Math.round(Number(COUNT) / v.length));
