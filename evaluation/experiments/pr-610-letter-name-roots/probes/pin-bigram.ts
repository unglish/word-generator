// The pinned spellings of fitted-pair-bigram.test.ts under the tables in the working tree.
// Run from the repository root: REPO=$PWD bun pin-bigram.ts
const R = process.env.REPO!;
const { englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const writer = createWriterFromLanguage({ ...englishConfig, writer: "fitted-pair-bigram", gapSpellings: [], doubling });
const phonemes = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const keys = ["s n ɪ k", "p æ l i: g ɑ n", "ɪ v ɔɪ t ə", "p æ ŋ ə dʒ", "f aɪ d ə s", "θ ɪ ŋ", "k r æ b", "r ɪ t ɚ v", "t ɚ b ə l", "k ɜ t", "ʃ ə n", "ɛ k s t ə", "eɪ ʒ ə", "tʃ ɑ k", "j θ", "w ɛ ð ɚ"];
for (const k of keys) {
  const syllables = [{ onset: k.split(" ").map((s) => phonemes.get(s)), nucleus: [], coda: [], stress: "ˈ" }];
  console.log(JSON.stringify(k), JSON.stringify([0, 1, 2, 3, 4, 5].map((seed) => writeRoot(writer, { syllables, rand: createSeededRng(seed) }).written.clean)));
}
