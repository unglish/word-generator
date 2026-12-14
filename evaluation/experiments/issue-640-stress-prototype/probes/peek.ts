const REPO = process.argv[2];
const { createGenerator, englishConfig, generateWord } = await import(`${REPO}/src/index.ts`);
const show = (syls: any[]) => syls.map((s) => `${s.stress ?? ""}${s.onset.map((p: any) => p.sound).join("")}|${s.nucleus.map((p: any) => p.sound + (p.reduced ? "®" : "")).join("")}|${s.coda.map((p: any) => p.sound).join("")}`).join(" . ");
for (const seed of [2604341, 2604074, 2605781, 2604056, 2604517, 2605419, 2604104]) {
  const w = generateWord({ seed });
  console.log(seed, w.written.clean, `/${w.pronunciation}/`);
  console.log("   lexical.root     :", show(w.lexical.root));
  console.log("   lexical.syllables:", show(w.lexical.syllables), "rootStart", w.lexical.rootSyllableStart);
  console.log("   syllables        :", show(w.syllables));
}
const sf = createGenerator({ ...englishConfig, rootEngine: "sound-first" });
for (const seed of [2604341, 2604074]) {
  const w = sf.generateWord({ seed, morphology: false });
  console.log("sound-first bare", seed, w.written.clean, `/${w.pronunciation}/`, "|", show(w.lexical.root), "|", show(w.syllables));
}
