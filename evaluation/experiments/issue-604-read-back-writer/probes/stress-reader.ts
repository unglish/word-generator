// Fork A, my own idea: the pair chain with every vowel keyed by its syllable's stress (p, s, u), read the other way
// with the intended stress pattern given: P(sounds | letters, stress) = the chain's weight over splits giving those
// letters and keyed sounds, over its weight over every split and reading of those letters whose vowels carry the
// intended stress tags in order. The writer it would sit behind stays unkeyed; only the reader reads stress.
import { buildChain, chainTables, readChain, type Chain } from "./chain.ts";
import { keyRoots } from "./variants.ts";
import type { AlignedRootLite } from "./ngram.ts";

const TAG: Record<string, string> = { "ˈ": "p", "ˌ": "s" };
/** A root's sounds with each nucleus sound keyed by its syllable's stress, and the vowel tags in order. */
export const keyedOf = (syllables: any[]) => {
  const sounds: string[] = [], tags: string[] = [];
  for (const s of syllables) {
    const tag = TAG[s.stress] ?? "u";
    for (const p of s.onset) sounds.push(p.sound);
    for (const p of s.nucleus) { sounds.push(`${p.sound}~${tag}`); tags.push(tag); }
    for (const p of s.coda) sounds.push(p.sound);
  }
  return { sounds, tags };
};
/** The same from an aligned root's pairs. */
export const keyedOfAligned = (root: AlignedRootLite) => {
  const S: Record<string, string> = { primary: "p", secondary: "s", unstressed: "u" };
  const sounds: string[] = [], tags: string[] = [];
  for (const p of root.pairs) for (const s of p.sounds) {
    if ((s as any).slot === "nucleus") { sounds.push(`${s.sound}~${S[s.stress!]}`); tags.push(S[s.stress!]); } else sounds.push(s.sound);
  }
  return { sounds, tags };
};
/** "h i:~p r d" style: parse a witness's keyed sounds. */
export const keyedOfText = (text: string) => {
  const sounds = text.split(" "); const tags = sounds.filter((s) => s.includes("~")).map((s) => s.split("~")[1]);
  return { sounds, tags };
};

export function makeStressReader(aligned: AlignedRootLite[], inventory: string[], fallback: Record<string, string>) {
  const cache = new Map<number, Chain>();
  const forFold = (fold: number) => {
    if (!cache.has(fold)) {
      cache.clear();
      const keyed = keyRoots(fold < 0 ? aligned : aligned.filter((r) => r.fold !== fold)) as AlignedRootLite[];
      const tables = chainTables(keyed);
      // A keyed vowel no pair spells reads as the inventory fallback would: one unseen pair.
      const spelled = new Set((tables.bigram.pairs as string[]).slice(1).map((p) => p.split(" ").slice(1).join(" ")));
      const keyedFallback: Record<string, string> = { ...fallback };
      const plainBest = new Map<string, string>();
      for (const p of tables.bigram.pairs.slice(1) as string[]) { const [l, ...s] = p.split(" "); if (s.length === 1) { const base = s[0].split("~")[0]; if (!plainBest.has(base)) plainBest.set(base, l); } }
      for (const sound of inventory) for (const t of ["p", "s", "u"]) { const k = `${sound}~${t}`; if (!spelled.has(k)) keyedFallback[k] = plainBest.get(sound) ?? fallback[sound] ?? "e"; }
      cache.set(fold, buildChain(tables, 3, keyedFallback));
    }
    return cache.get(fold)!;
  };
  const score = (fold: number, word: string, keyed: { sounds: string[]; tags: string[] }) => {
    const r = readChain(forFold(fold), word, keyed.sounds, keyed.tags);
    let w = 1, wu = "";
    for (const u of r.units) if (u.share < w) { w = u.share; wu = `${u.letters}=/${u.sounds.join(" ")}/`; }
    return { postS: r.posterior, wS: w, wUS: wu, bestS: r.best.sounds.join(" ") };
  };
  return { forFold, score };
}
