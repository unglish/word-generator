/** Which onsets, nuclei and codas a root may put next to each other. */
import type { CodaConstraints } from "../config/language.js";
import type { Phoneme, Syllable } from "../types.js";
import { soundsOf } from "../utils/phonemes.js";

type SoundSets = ReadonlyMap<string, ReadonlySet<string>>;

const NONE: ReadonlySet<string> = new Set();

function index(entries: readonly (readonly [key: string, sounds: readonly string[]])[]): SoundSets {
  const sets = new Map<string, Set<string>>();
  for (const [key, sounds] of entries) sets.set(key, new Set([...sets.get(key) ?? [], ...sounds]));
  return sets;
}

export type RimeRules = ReturnType<typeof createRimeRules>;

export function createRimeRules(constraints: CodaConstraints = {}) {
  const { bannedNucleusCodaCombinations: pairs = [], bannedOnsetRimeCombinations: rimes = [], wholeOnsetRimes = [] } = constraints;
  /** Sounds banned anywhere in the coda of a nucleus. */
  const inCoda = index(pairs.filter(({ followingOnset }) => !followingOnset)
    .flatMap(({ nucleus, coda }) => nucleus.map((vowel) => [vowel, coda] as const)));
  /** Sounds banned right after a nucleus. */
  const rightAfter = index(pairs.filter(({ followingOnset }) => followingOnset)
    .flatMap(({ nucleus, coda }) => nucleus.map((vowel) => [vowel, coda] as const)));
  /** Banned nuclei and coda sounds by the onset's last sound. */
  const nucleusBans = index(rimes.flatMap(({ onsetFinal, nucleus = [] }) => onsetFinal.map((onset) => [onset, nucleus] as const)));
  const codaBans = index(rimes.flatMap(({ onsetFinal, coda = [] }) => onsetFinal.map((onset) => [onset, coda] as const)));
  const whole = new Map(wholeOnsetRimes.flatMap(({ onsets, nuclei, bannedCoda = [], after }) => onsets.map((onset) => [
    onset.join(" "), { nuclei, after, bannedCoda: new Set([...bannedCoda, ...codaBans.get(onset.at(-1) ?? "") ?? []]) },
  ] as const)));

  /** The coda sounds that an onset excludes from its syllable. */
  function bannedCodaAfter(onset: readonly Phoneme[]): ReadonlySet<string> {
    if (!onset.length) return NONE;
    return whole.get(soundsOf(onset))?.bannedCoda ?? codaBans.get(onset[onset.length - 1].sound) ?? NONE;
  }

  function nucleusFitsOnset(nucleus: string, onset: readonly Phoneme[]): boolean {
    if (!onset.length) return true;
    if (nucleusBans.get(onset[onset.length - 1].sound)?.has(nucleus)) return false;
    return whole.get(soundsOf(onset))?.nuclei.includes(nucleus) ?? true;
  }

  function onsetFollows(onset: readonly Phoneme[], nucleus: string | undefined, coda: readonly Phoneme[] = []): boolean {
    const after = whole.get(soundsOf(onset))?.after;
    const last = coda.at(-1);
    return !after || (nucleus !== undefined && last !== undefined && after.nuclei.includes(nucleus) && after.codaFinal.includes(last.sound));
  }

  /** Whether an onset can follow this syllable, or start the root. */
  const onsetFitsAfter = (onset: readonly Phoneme[], previous: Syllable | undefined): boolean =>
    onsetFollows(onset, previous?.nucleus[0].sound, previous?.coda);

  function nucleusFitsCoda(nucleus: string, coda: readonly Phoneme[]): boolean {
    if (!coda.length) return true;
    if (rightAfter.get(nucleus)?.has(coda[0].sound)) return false;
    const banned = inCoda.get(nucleus);
    return !banned || !coda.some(({ sound }) => banned.has(sound));
  }

  /** An open syllable's nucleus meets the next root syllable's first sound. */
  function nucleusFitsNextOnset(nucleus: string, coda: readonly Phoneme[], next: readonly Phoneme[] = []): boolean {
    return coda.length > 0 || !next.length || !rightAfter.get(nucleus)?.has(next[0].sound);
  }

  function nucleusFits(nucleus: string, { onset, coda }: Syllable, next: readonly Phoneme[] | undefined): boolean {
    return nucleusFitsOnset(nucleus, onset) && nucleusFitsCoda(nucleus, coda) && nucleusFitsNextOnset(nucleus, coda, next)
      && onsetFollows(next ?? [], nucleus, coda);
  }

  /** Whether a whole syllable obeys its onset's rules and its nucleus's. */
  function syllableFits({ onset, nucleus, coda }: Syllable): boolean {
    const banned = bannedCodaAfter(onset);
    return nucleusFitsOnset(nucleus[0].sound, onset) && !coda.some(({ sound }) => banned.has(sound))
      && nucleusFitsCoda(nucleus[0].sound, coda);
  }

  return { bannedCodaAfter, nucleusFitsOnset, onsetFitsAfter, nucleusFitsCoda, nucleusFitsNextOnset, nucleusFits, syllableFits };
}
