// Fold-aware readers for the read-back probes: the chain reader at order 2 and 3 (fork A option 2) and the WX2
// letter reader refitted on the v2 alignments (option 1). forFold(f) gives readers fitted without fold f (-1: all).
import { buildChain, chainTables, readChain, type Chain } from "./chain.ts";
import { fromAligned, LetterReader, read as readLetters, scores as letterScores } from "./letter-reader.ts";
import type { AlignedRootLite } from "./ngram.ts";

export const SPIKE = { consonant: 0.02, vowel: 0.001 };

const VOWELS = new Set(["ə", "ɪ", "i:", "ɛ", "æ", "ɑ", "ɔ", "ʊ", "u", "ʌ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "ɚ", "ɜ"]);
/** The weakest intended unit by its marginal over every reading: overall, over vowel units and over consonant units. */
const weakest = (tag: string, units: { letters: string; sounds: string[]; share: number }[]) => {
  const min = (list: typeof units) => list.reduce<[number, string]>((best, u) => u.share < best[0] ? [u.share, `${u.letters}=/${u.sounds.join(" ")}/`] : best, [1, ""]);
  const [w, wu] = min(units), [v, vu] = min(units.filter((u) => u.sounds.some((s) => VOWELS.has(s)))), [c, cu] = min(units.filter((u) => !u.sounds.some((s) => VOWELS.has(s))));
  return { [`w${tag}`]: w, [`wU${tag}`]: wu, [`wV${tag}`]: v, [`wVU${tag}`]: vu, [`wC${tag}`]: c, [`wCU${tag}`]: cu } as Record<string, number | string>;
};

export function makeReaders(aligned: AlignedRootLite[], fallback: Record<string, string>) {
  const letter = new LetterReader(fromAligned(aligned));
  const cache = new Map<number, { tables: any; chain2: Chain; chain3: Chain }>();
  const forFold = (fold: number) => {
    if (!cache.has(fold)) {
      cache.clear();
      const tables = chainTables(fold < 0 ? aligned : aligned.filter((r) => r.fold !== fold));
      cache.set(fold, { tables, chain2: buildChain(tables, 2, fallback), chain3: buildChain(tables, 3, fallback) });
    }
    letter.setFold(fold);
    return cache.get(fold)!;
  };
  /** Every score for `word` read as `sounds`, with readers fitted without `fold`. */
  const score = (fold: number, word: string, sounds: string[]) => {
    const { chain2, chain3 } = forFold(fold);
    const c2 = readChain(chain2, word, sounds), c3 = readChain(chain3, word, sounds);
    const lr = readLetters(letter, word, sounds); const ls = letterScores(lr, sounds);
    return {
      post2: c2.posterior, best2: c2.best.sounds.join(" "),
      post3: c3.posterior, best3: c3.best.sounds.join(" "), bestUnits3: c3.best.units.join("|"),
      ...weakest("3", c3.units), ...weakest("2", c2.units),
      lC: ls.weakestConsonant, lCU: ls.weakestConsonantUnit, lV: ls.weakestVowel, lVU: ls.weakestVowelUnit,
      lPost: ls.posterior, lBest: lr.best.join(" "),
      lFlag: ls.weakestConsonant < SPIKE.consonant || ls.weakestVowel < SPIKE.vowel,
    };
  };
  return { forFold, score, letter };
}
export type Scores = ReturnType<ReturnType<typeof makeReaders>["score"]>;
