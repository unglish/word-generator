// Spellers for the W5 root-end study: the shipped trigram and the scouted changes. Each speller takes the root's
// sounds (with slot and stress) and a rand, and returns the draws.
import { fallback, fitted, aligned, type RootSound } from "./common.ts";
import { Counts, sampler, shippedProb, type Draw, type Prob, type Root, type Sampler } from "./model.ts";

/** A position's tag: the stress of the latest nucleus before it, or `^` before the first. */
export type Stressing = (stress: string) => string;
const S3: Stressing = (s) => s === "primary" ? "P" : s === "secondary" ? "S" : "U";
const S2: Stressing = (s) => s === "unstressed" ? "U" : "S";
export function tagsAt(sounds: { slot: string; stress: string }[], stressing: Stressing): string[] {
  const out: string[] = []; let tag = "^";
  for (let i = 0; i <= sounds.length; i++) {
    out.push(tag);
    if (i < sounds.length && sounds[i].slot === "nucleus") tag = stressing(sounds[i].stress);
  }
  return out;
}
/** Per drawn token of an aligned root (its pairs, then the end), the tag where it starts. */
function tokenTags(r: Root, stressing: Stressing): string[] {
  const at = tagsAt(r.pairs.flatMap((p) => p.sounds), stressing);
  const out: string[] = []; let pos = 0;
  for (const p of r.pairs) { out.push(at[pos]); pos += p.sounds.length; }
  out.push(at[pos]);
  return out;
}
/** The shipped levels, with two pairs and the position's stress tag above them (Witten-Bell, no parameter). */
const taggedProb = (c: Counts): Prob => {
  const base = shippedProb(c);
  return (a, b, w, tag) => c.twoTagged.wb(a + "\t" + b + "\t" + tag, w, base(a, b, w));
};

export type Speller = (sounds: RootSound[], rand: () => number) => Draw[];
export type Maker = (roots: Root[]) => Speller;
const plain = (s: Sampler): Speller => (sounds, rand) => s(sounds.map((x) => x.s), rand);
const tagged = (stressing: Stressing): Maker => (roots) => {
  const c = new Counts(fitted(roots), undefined, (r) => tokenTags(r, stressing));
  const s = sampler(c, taggedProb(c), fallback);
  return (sounds, rand) => s(sounds.map((x) => x.s), rand, tagsAt(sounds, stressing));
};
/** How a variant marks each sound: `$` on the root's last sound, `+`/`-` on a stressed/unstressed nucleus. */
interface Marks { end?: boolean; stress?: boolean; endStress?: boolean }
const stressMark = (stress: string) => stress === "unstressed" ? "-" : "+";
export function markSounds(sounds: { slot: string; stress: string }[], names: string[], m: Marks): string[] {
  return names.map((s, i) => {
    const last = i === names.length - 1;
    const nucleusMark = m.stress && sounds[i].slot === "nucleus" ? stressMark(sounds[i].stress) : "";
    // endStress: the last sound carries its syllable's stress (unless a nucleus mark already says it) and the end.
    const endMark = (m.end || m.endStress) && last ? (m.endStress && !nucleusMark ? stressMark(sounds[i].stress) : "") + "$" : "";
    return s + nucleusMark + endMark;
  });
}
/** The chain over marked sounds: every level as shipped, the pairs keyed by their marked sounds. */
const marked = (m: Marks, withTags?: Stressing): Maker => (roots) => {
  const tokens = (r: Root) => {
    const flat = r.pairs.flatMap((p) => p.sounds);
    const names = markSounds(flat, flat.map((x) => x.sound), m);
    let at = 0;
    return r.pairs.map((p) => [p.letters, ...p.sounds.map(() => names[at++])].join(" "));
  };
  const c = new Counts(fitted(roots), tokens, withTags ? (r) => tokenTags(r, withTags) : undefined);
  const s = sampler(c, withTags ? taggedProb(c) : shippedProb(c), fallback);
  return (sounds, rand) => s(markSounds(sounds, sounds.map((x) => x.s), m), rand, withTags ? tagsAt(sounds, withTags) : undefined);
};
export const MAKERS: Record<string, Maker> = {
  shipped: (roots) => { const c = new Counts(fitted(roots)); return plain(sampler(c, shippedProb(c), fallback)); },
  /** Stress above two pairs: primary, secondary, unstressed. */
  S3: tagged(S3),
  /** Stress above two pairs: stressed, unstressed. */
  S2: tagged(S2),
  /** The root's last pair is its own token: the end is seen at every level of the last draw. */
  E: marked({ end: true }),
  /** Nucleus pairs keyed by stress (stressed or not), at every level that reads a pair. */
  V: marked({ stress: true }),
  /** Both. */
  EV: marked({ end: true, stress: true }),
  /** The root's last pair is its own token and carries its syllable's stress; other pairs as shipped. */
  ES: marked({ endStress: true }),
};
const cache = new Map<string, Speller>();
/** A speller fitted on every aligned root. */
export function makeSpeller(name: string): Speller {
  if (!cache.has(name)) { const m = MAKERS[name]; if (!m) throw new Error(`no variant ${name}`); cache.set(name, m(aligned)); }
  return cache.get(name)!;
}
