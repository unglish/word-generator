// Shared setup for the letter-name-root probes (#604 W4). Run from the repository root with
// REPO=$PWD BEFORE=<scratch>/before-tree, where BEFORE holds src/ and evaluation/ of the base commit db76b035.
const A = process.env.REPO!, B = process.env.BEFORE!;
async function tree(R: string) {
  const { englishConfig } = await import(`${R}/src/index.ts`);
  await import(`${R}/src/core/writers/builtin.ts`);
  const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
  const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
  const configFor = (writer: string) => ({ ...englishConfig, writer, gapSpellings: [], doubling });
  return {
    writeRoot,
    writers: {
      legacy: createWriterFromLanguage(englishConfig),
      control: createWriterFromLanguage(configFor("fitted-context-free")),
      bigram: createWriterFromLanguage(configFor("fitted-pair-bigram")),
      trigram: createWriterFromLanguage(configFor("fitted-pair-trigram")),
    } as Record<string, any>,
  };
}
export const before = await tree(B);
export const after = await tree(A);
export const { createGenerator, englishConfig } = await import(`${A}/src/index.ts`);
export const { createSeededRng } = await import(`${A}/src/utils/random.ts`);
export const base = createGenerator(englishConfig);
export const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;
export const show = (root: any[]) => root.map((s) => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
export const soundList = (root: any[]) => root.flatMap((s: any) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound as string));
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
export const spell = (t: typeof after, name: string, root: any[], seed: number) =>
  t.writeRoot(t.writers[name], { syllables: copy(root), rand: createSeededRng(seed) });
export const clean = (t: typeof after, name: string, root: any[], seed: number) => spell(t, name, root, seed).written.clean as string;
/** The spelling as aligned-pair keys (`letters sound [sound]`): a unit followed by an empty unit spells both sounds. */
export function pairKeys(t: typeof after, name: string, root: any[], seed: number): string[] {
  const units = spell(t, name, root, seed).spelling.current().units.map((u: any) => u.selected as string);
  const sounds = soundList(root); const keys: string[] = [];
  for (let i = 0; i < units.length; i++) {
    if (i + 1 < units.length && units[i + 1] === "") { keys.push(`${units[i]} ${sounds[i]} ${sounds[i + 1]}`); i++; } else keys.push(`${units[i]} ${sounds[i]}`);
  }
  return keys;
}
export const LETTER_NAMES: Record<string, string[]> = {
  a: ["eɪ"], b: ["b", "i:"], c: ["s", "i:"], d: ["d", "i:"], e: ["i:"], f: ["ɛ", "f"], g: ["dʒ", "i:"],
  h: ["eɪ", "tʃ"], i: ["aɪ"], j: ["dʒ", "eɪ"], k: ["k", "eɪ"], l: ["ɛ", "l"], m: ["ɛ", "m"], n: ["ɛ", "n"],
  o: ["əʊ"], p: ["p", "i:"], q: ["k", "j", "u"], r: ["ɑ", "r"], s: ["ɛ", "s"], t: ["t", "i:"], u: ["j", "u"],
  v: ["v", "i:"], w: ["d", "ʌ", "b", "ə", "l", "j", "u"], x: ["ɛ", "k", "s"], y: ["w", "aɪ"], z: ["z", "i:"],
};
/** Every way to read `sounds` as a run of letter names, as letter strings (empty when none). */
export function letterRuns(sounds: string[]): string[] {
  const memo = new Map<number, string[]>();
  const from = (i: number): string[] => {
    if (i === sounds.length) return [""];
    if (memo.has(i)) return memo.get(i)!;
    const out: string[] = [];
    for (const [letter, name] of Object.entries(LETTER_NAMES)) {
      if (name.every((s, k) => sounds[i + k] === s)) for (const rest of from(i + name.length)) out.push(letter + rest);
    }
    memo.set(i, out); return out;
  };
  return from(0);
}
