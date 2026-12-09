// Two scouted fixes for backoff junctions (#604 W4 odd-spelling study). Neither has a parameter.
import { Counts, EDGE, Level, NONE, lettersOf, type Prob } from "./model.ts";

/** The letters a history ends with: `^` before the root, then b's letters, padded with a's last letters when b is short. */
const lastLetters = (a: string, b: string, n: number) => {
  const tail = b === EDGE ? "^" : (a === EDGE ? "^" : a === NONE ? "" : lettersOf(a)) + lettersOf(b);
  return tail.slice(-n);
};
/** The letter just before b's letters: a's last letter, or `^` when b opens the root. */
const letterBefore = (a: string) => a === EDGE ? "^" : lettersOf(a).slice(-1);

/**
 * Idea A, letter backoff. Two letter levels join the chain:
 * P(w | a b) backs off to P(w | ℓ, b), where ℓ is the letter just before b (a's last letter), then to P(w | b),
 * which backs off to P(w | last two letters), then P(w | last letter), then P(w). All Witten-Bell, counted from the
 * same chains. When a two-pair history never preceded the next sound, the draw still sees the letter before b.
 */
export function letterBackoffProb(c: Counts): Prob {
  const mid = new Level(), two = new Level(), one = new Level();
  for (const toks of c.chains) for (let i = 2; i < toks.length; i++) {
    const a = toks[i - 2], b = toks[i - 1], w = toks[i];
    if (b !== EDGE) mid.add(letterBefore(a) + "\t" + b, w);
    two.add(lastLetters(a, b, 2), w); one.add(lastLetters(a, b, 1), w);
  }
  const floor = (a: string, b: string, w: string) => two.wb(lastLetters(a, b, 2), w, one.wb(lastLetters(a, b, 1), w, c.pu(w)));
  const p2 = (a: string, b: string, w: string) => c.one.wb(b, w, floor(a, b, w));
  const pm = (a: string, b: string, w: string) => b === EDGE ? p2(a, b, w) : mid.wb(letterBefore(a) + "\t" + b, w, p2(a, b, w));
  return (a, b, w) => c.two.wb(a + "\t" + b, w, pm(a, b, w));
}

/**
 * Idea B, continuation backoff (Kneser-Ney's lower orders under Witten-Bell weights). When P(w | a b) backs off, the
 * one-pair level counts how many different pairs a came before b w, not how often b w occurred; the unigram counts
 * how many different pairs came before w. A pair that follows b after many different letters is preferred at a
 * junction the two-pair level does not cover. The root's first draw has no two-pair level and keeps raw counts.
 */
export function continuationProb(c: Counts): Prob {
  const seen3 = new Set<string>(), seen2 = new Set<string>();
  const cont = new Level(); const uniCont = new Map<string, number>(); let types = 0;
  for (const toks of c.chains) for (let i = 2; i < toks.length; i++) {
    const a = toks[i - 2], b = toks[i - 1], w = toks[i];
    if (a !== NONE) { const k = a + "\t" + b + "\t" + w; if (!seen3.has(k)) { seen3.add(k); cont.add(b, w); } }
    const k2 = b + "\t" + w; if (!seen2.has(k2)) { seen2.add(k2); uniCont.set(w, (uniCont.get(w) ?? 0) + 1); types++; }
  }
  const pc = (w: string) => (uniCont.get(w) ?? 1) / types;
  return (a, b, w) => b === EDGE ? c.one.wb(b, w, c.pu(w)) : c.two.wb(a + "\t" + b, w, cont.wb(b, w, pc(w)));
}
