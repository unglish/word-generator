// Count onsetless /aɪ/ slots in the ai-ie-onset.test.ts sample (legacy writer,
// one RNG, seed 472, 10,000 words) with and without the #463 ban, and list the
// words whose count differs.
// Usage: node --import tsx ai-onsetless.mts <repoRoot>
const [repo] = process.argv.slice(2);
const { createGenerator, createSeededRng } = await import(`${repo}/src/index.ts`);
const { legacyEnglishConfig } = await import(`${repo}/src/config/english.ts`);
const { nucleusSlots } = await import(`${repo}/src/test-support/syllable-shape.ts`);

const rules = legacyEnglishConfig.codaConstraints.bannedNucleusCodaCombinations.filter(
  (r: any) => !(r.coda.includes("ŋ") && r.nucleus.includes("i:")),
);
const noBan = { ...legacyEnglishConfig, codaConstraints: { ...legacyEnglishConfig.codaConstraints, bannedNucleusCodaCombinations: rules } };

function run(config: any) {
  const gen = createGenerator(config);
  const rand = createSeededRng(472);
  return Array.from({ length: 10_000 }, () => gen.generateWord({ rand, trace: true }));
}
const count = (w: any) => nucleusSlots(w, "aɪ").filter((s: any) => s.onsetLength === 0).length;
const a = run(noBan), b = run(legacyEnglishConfig);
let ta = 0, tb = 0;
for (let i = 0; i < a.length; i++) {
  const x = count(a[i]), y = count(b[i]);
  ta += x; tb += y;
  if (x !== y || a[i].written.clean !== b[i].written.clean) {
    console.log(`#${i} ${a[i].written.clean} /${a[i].pronunciation}/ (${x}) -> ${b[i].written.clean} /${b[i].pronunciation}/ (${y})`);
  }
}
console.log(`onsetless /aɪ/ slots: no ban ${ta}, ban ${tb}`);
