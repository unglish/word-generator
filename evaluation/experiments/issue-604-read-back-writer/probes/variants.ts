// Scratch stress-keyed variants (#604 W4), not shipped: every nucleus sound is keyed by its syllable's stress
// (p primary, s secondary, u unstressed) in the aligned roots and in the root being spelled, and the shipped pair
// chain is fitted and run on those keys. A keyed vowel no one-sound pair spells takes the letters that spell the
// plain vowel most often in the aligned roots (or the inventory fallback, for /ɜ/).
const R = process.env.REPO!;
const { fitPairBigramTable, fitPairTrigramTable, fitWriterTable } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createFittedPairChainWriter } = await import(`${R}/src/core/writers/fitted-pair-chain.ts`);
const { createFittedPairBigramWriter } = await import(`${R}/src/core/writers/fitted-pair-bigram.ts`);
const { createFittedPairTrigramWriter } = await import(`${R}/src/core/writers/fitted-pair-trigram.ts`);
const { createFittedContextFreeWriter } = await import(`${R}/src/core/writers/fitted-context-free.ts`);
import type { AlignedRootLite } from "./ngram.ts";
const STRESS: Record<string, string> = { primary: "p", secondary: "s", unstressed: "u" };
const SOURCE = { alignment: "scratch" } as any;
export const keyed = (sound: string, slot: string, stress: string) => slot === "nucleus" ? `${sound}~${STRESS[stress]}` : sound;
export const keyRoots = (roots: AlignedRootLite[]) => roots.map((r) => ({ ...r, pairs: r.pairs.map((p) => ({ ...p, sounds: p.sounds.map((s: any) => ({ ...s, sound: keyed(s.sound, s.slot, s.stress) })) })) }));
const level = (mark: string | undefined) => mark === "ˈ" ? "primary" : mark === "ˌ" ? "secondary" : "unstressed";
/** The root's syllables with each nucleus phoneme's sound keyed by stress. */
export const keySyllables = (syllables: any[]) => syllables.map((s) => ({ ...s, onset: [...s.onset], coda: [...s.coda],
  nucleus: s.nucleus.map((p: any) => ({ ...p, sound: keyed(p.sound, "nucleus", level(s.stress)) })) }));
/** Pair chain tables from these aligned roots. */
export function chainTables(roots: AlignedRootLite[]) {
  const bigram = { version: "fitted-pair-bigram-v1", source: SOURCE, ...fitPairBigramTable(roots as any) };
  const trigrams = { version: "fitted-pair-trigram-v1", source: SOURCE, ...fitPairTrigramTable(roots as any, bigram.pairs) };
  return { bigram, trigrams };
}
export function plainWriters(roots: AlignedRootLite[], fallback: Record<string, string>, controlFallback: Record<string, string>) {
  const { bigram, trigrams } = chainTables(roots);
  return {
    control: createFittedContextFreeWriter({ table: { ...fitWriterTable(roots as any) }, fallback: controlFallback }),
    bigram: createFittedPairBigramWriter({ table: bigram, fallback }),
    trigram: createFittedPairTrigramWriter({ table: bigram, trigrams, fallback }),
  };
}
/** Stress-keyed bigram and trigram writers; `missing` counts keyed vowels spelled by the fallback. */
export function stressWriters(roots: AlignedRootLite[], inventory: string[], fallback: Record<string, string>) {
  const keyedRoots = keyRoots(roots);
  const { bigram, trigrams } = chainTables(keyedRoots as any);
  const plain = fitWriterTable(roots as any).sounds as Record<string, Record<string, number>>;
  const spelled = new Set(bigram.pairs.slice(1).map((p: string) => p.split(" ").slice(1)).filter((s: string[]) => s.length === 1).map(([s]: string[]) => s));
  const keyedFallback: Record<string, string> = {};
  for (const sound of inventory) for (const tag of ["p", "s", "u"]) {
    const key = `${sound}~${tag}`;
    if (spelled.has(key)) continue;
    keyedFallback[key] = plain[sound] ? Object.keys(plain[sound])[0] : fallback[sound];
  }
  for (const [sound, letters] of Object.entries(fallback)) keyedFallback[sound] = letters;
  const wrap = (writer: any) => ({ id: writer.id, write: (input: any) => writer.write({ ...input, syllables: keySyllables(input.syllables) }) });
  return {
    keyedFallback,
    bigram: wrap(createFittedPairChainWriter("stress-bigram", { table: bigram, fallback: keyedFallback })),
    trigram: wrap(createFittedPairChainWriter("stress-trigram", { table: bigram, trigrams, fallback: keyedFallback })),
  };
}
