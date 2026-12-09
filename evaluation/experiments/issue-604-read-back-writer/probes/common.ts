// Shared setup for the #604 W4 pair trigram probes. Run from the repository root with REPO=$PWD.
const R = process.env.REPO!;
export const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
export const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
export const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
export const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
export const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
export const controlConfig = configFor("fitted-context-free");
export const bigramConfig = configFor("fitted-pair-bigram");
export const trigramConfig = configFor("fitted-pair-trigram");
export const base = createGenerator(englishConfig);
export const writers: Record<string, any> = {
  legacy: createWriterFromLanguage(englishConfig),
  control: createWriterFromLanguage(controlConfig),
  bigram: createWriterFromLanguage(bigramConfig),
  trigram: createWriterFromLanguage(trigramConfig),
};
export const fallback = adapters.fittedPairBigramConfigFromLanguage(bigramConfig).fallback;
export const show = (root: any[]) => root.map((s) => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
export const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
export const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;
const level = (mark: string | undefined) => mark === "ˈ" ? "primary" : mark === "ˌ" ? "secondary" : "unstressed";
/** Each sound with its syllable's stress and slot, as the aligned corpus records them. */
export const soundsOf = (root: any[]) => root.flatMap((s: any) => (["onset", "nucleus", "coda"] as const)
  .flatMap((slot) => s[slot].map((p: any) => ({ sound: p.sound, stress: level(s.stress), slot }))));
export const spell = (w: any, root: any[], seed: number) => writeRoot(w, { syllables: copy(root), rand: createSeededRng(seed) });
