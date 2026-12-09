// Spellings for the bigram-unchanged test, from the writer module named by MODULE (HEAD's fitted-pair-bigram.ts copied beside it).
const R = process.env.REPO!;
const { englishConfig } = await import(`${R}/src/index.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const { createFittedPairBigramWriter } = await import(`${R}/src/core/writers/${process.env.MODULE}`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const w = createFittedPairBigramWriter(adapters.fittedPairBigramConfigFromLanguage(englishConfig));
const ph = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const roots = ["s n ɪ k", "p æ l i: g ɑ n", "ɪ v ɔɪ t ə", "p æ ŋ ə dʒ", "f aɪ d ə s", "θ ɪ ŋ", "k r æ b", "r ɪ t ɚ v", "t ɚ b ə l", "k ɜ t", "ʃ ə n", "ɛ k s t ɹ ə", "eɪ ʒ ə", "tʃ ɑ k", "j u: θ", "w ɛ ð ɚ"];
const out: Record<string, string[]> = {};
for (const r of roots) {
  const sounds = r.split(" ").filter((s) => ph.has(s));
  out[sounds.join(" ")] = Array.from({ length: 6 }, (_, seed) => writeRoot(w, { syllables: [{ onset: sounds.map((s) => ph.get(s)), nucleus: [], coda: [], stress: "ˈ" }], rand: createSeededRng(seed) }).written.clean);
}
console.log(JSON.stringify(out));
