// Short bare monosyllables: legacy against the trigram on the same draws (one lexicon-bare development stream).
const R = process.env.REPO!;
const english = await import(`${R}/src/config/english.ts`);
const { createGenerator, createSeededRng } = await import(`${R}/src/index.ts`);
for (const name of ["legacyEnglishConfig", "englishConfig"]) {
  const g = createGenerator(english[name]);
  const rand = createSeededRng(2380207674);
  const byPhones: Record<number, Record<number, number>> = {};
  const two: Record<string, number> = {}, twoPhoneSpell: Record<string, Record<string, number>> = {};
  for (let i = 0; i < 40000; i++) {
    const w = g.generateWord({ morphology: false, rand });
    if (w.syllables.length !== 1) continue;
    const s = w.syllables[0];
    const phones = s.onset.length + s.nucleus.length + s.coda.length;
    const len = w.written.clean.length;
    (byPhones[phones] ??= {})[len] = (byPhones[phones][len] ?? 0) + 1;
    if (len === 2) two[w.written.clean] = (two[w.written.clean] ?? 0) + 1;
    if (phones === 2) { const k = w.pronunciation; (twoPhoneSpell[k] ??= {})[w.written.clean] = (twoPhoneSpell[k][w.written.clean] ?? 0) + 1; }
  }
  console.log(name, "letters by phone count:", JSON.stringify(byPhones));
  console.log(name, "two-letter words:", Object.entries(two).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([w, n]) => `${w}:${n}`).join(" "));
  const top = Object.entries(twoPhoneSpell).sort((a, b) => Object.values(b[1]).reduce((x, y) => x + y) - Object.values(a[1]).reduce((x, y) => x + y)).slice(0, 12);
  for (const [p, sp] of top) console.log("  ", p, Object.entries(sp).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w, n]) => `${w}:${n}`).join(" "));
}
