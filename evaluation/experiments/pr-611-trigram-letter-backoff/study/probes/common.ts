// Shared setup. Run from the repository root with REPO=$PWD ALIGNED=<aligned.jsonl>.
import { Counts, readAligned, sampler, asWriter, trigramProb, bigramProb, type Root } from "./model.ts";
const R = process.env.REPO!;
export const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
export const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
export const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
export const { TraceCollector } = await import(`${R}/src/core/trace.ts`);
export const { startFittedSpelling } = await import(`${R}/src/core/writers/fitted-spelling.ts`);
export const SC = await import(`${R}/evaluation/corpus/real-word-score.ts`);
export const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
export const { isLeftOutOfFit } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
export const fallback: Record<string, string> = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
export const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
export const shipped: Record<string, any> = {
  legacy: createWriterFromLanguage(englishConfig),
  bigram: createWriterFromLanguage(configFor("fitted-pair-bigram")),
  trigram: createWriterFromLanguage(configFor("fitted-pair-trigram")),
};
export const aligned: Root[] = readAligned(process.env.ALIGNED!);
export const fitted = (roots: Root[]) => roots.filter((r) => !isLeftOutOfFit(r as any));
export const base = createGenerator(englishConfig);
export const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;
export const show = (root: any[]) => root.map((s) => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
export const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
export const SEEDS = (start: number, n: number) => Array.from({ length: n }, (_, i) => start + 25 * i);

/** Spell a root with trace on; the trace's grapheme selections are the evidence. */
export function spellTraced(writer: any, syllables: any[], seed: number) {
  const trace = new TraceCollector();
  const out = writeRoot(writer, { syllables: copy(syllables), rand: createSeededRng(seed), trace });
  return { clean: out.written.clean as string, selections: trace.graphemeSelections as any[] };
}
export interface SpelledPair { key: string; letters: string; sounds: string[]; syllables: number[]; positions: string[]; p: number; weights: [string, number][] }
/** The spelled pairs, read from the trace: a selection followed by an empty one spells both sounds. */
export function pairsFromTrace(selections: any[]): SpelledPair[] {
  const sel = [...selections].sort((a, b) => a.index - b.index); const out: SpelledPair[] = [];
  for (let i = 0; i < sel.length; i++) {
    const s = sel[i]; const two = i + 1 < sel.length && sel[i + 1].selected === "" && sel[i + 1].weights.length === 0;
    const sounds = two ? [s.phoneme, sel[i + 1].phoneme] : [s.phoneme];
    const p = s.weights.find(([l]: any) => l === s.selected)?.[1] ?? 1;
    out.push({ key: [s.selected, ...sounds].join(" "), letters: s.selected, sounds, syllables: two ? [s.syllableIndex, sel[i + 1].syllableIndex] : [s.syllableIndex], positions: two ? [s.position, sel[i + 1].position] : [s.position], p, weights: s.weights });
    if (two) i++;
  }
  return out;
}
export function scratchWriters(roots: Root[], probFor: Record<string, (c: Counts) => any> = {}) {
  const c = new Counts(fitted(roots));
  const out: Record<string, any> = {
    bigram: asWriter("scratch-bigram", sampler(c, bigramProb(c), fallback, 2), startFittedSpelling),
    trigram: asWriter("scratch-trigram", sampler(c, trigramProb(c), fallback, 3), startFittedSpelling),
  };
  for (const [name, f] of Object.entries(probFor)) out[name] = asWriter(`scratch-${name}`, sampler(c, f(c), fallback, 3), startFittedSpelling);
  return { counts: c, writers: out };
}
