import type { CodaConstraints } from "../config/language.js";
import type { Phoneme, Syllable } from "../types.js";

export type BannedNucleusCodaPairs = ReadonlyMap<string, ReadonlySet<string>>;

type NucleusCodaRule = NonNullable<CodaConstraints["bannedNucleusCodaCombinations"]>[number];
type OnsetRimeRule = NonNullable<CodaConstraints["bannedOnsetRimeCombinations"]>[number];
type WholeOnsetRule = NonNullable<CodaConstraints["wholeOnsetRimes"]>[number];
type RimePart = "nucleus" | "coda";

/** The nucleus and coda sounds that an onset excludes from its root syllable. */
export interface OnsetRimeBans {
  /** Banned sounds by the onset's last sound. */
  nucleus?: BannedNucleusCodaPairs;
  coda?: BannedNucleusCodaPairs;
  /** The rule for a whole onset, by {@link onsetKey}. Its coda bans include those of the onset's last sound. */
  whole?: ReadonlyMap<string, { readonly nuclei: ReadonlySet<string>; readonly coda: ReadonlySet<string> }>;
  /** The rimes that a whole onset can follow, by {@link onsetKey}. */
  after?: ReadonlyMap<string, { readonly nuclei: ReadonlySet<string>; readonly codaFinal: ReadonlySet<string> }>;
}

export interface RootRimePolicy {
  /** Sounds banned anywhere in the coda of a nucleus. */
  readonly nucleusCoda?: BannedNucleusCodaPairs;
  /** Sounds banned right after a nucleus: first in its coda or, if it has none, first in the next root syllable. */
  readonly nextSound?: BannedNucleusCodaPairs;
  readonly onsetRime?: OnsetRimeBans;
}

export function buildRootRimePolicy(constraints: CodaConstraints | undefined): RootRimePolicy {
  const rules = constraints?.bannedNucleusCodaCombinations;
  return {
    nucleusCoda: buildBannedNucleusPairs(rules?.filter(({ followingOnset }) => !followingOnset)),
    nextSound: buildBannedNucleusPairs(rules?.filter(({ followingOnset }) => followingOnset)),
    onsetRime: buildOnsetRimeBans(constraints?.bannedOnsetRimeCombinations, constraints?.wholeOnsetRimes),
  };
}

/** Index nucleus/coda rules by nucleus sound. */
function buildBannedNucleusPairs(rules: readonly NucleusCodaRule[] = []): BannedNucleusCodaPairs | undefined {
  const map = new Map<string, Set<string>>();
  for (const { nucleus, coda } of rules) {
    for (const n of nucleus) {
      const banned = map.get(n) ?? new Set<string>();
      for (const c of coda) banned.add(c);
      map.set(n, banned);
    }
  }
  return map.size ? map : undefined;
}

function indexOnsetRimeRules(rules: readonly OnsetRimeRule[], part: RimePart): Map<string, Set<string>> | undefined {
  const map = new Map<string, Set<string>>();
  for (const rule of rules) {
    for (const onset of rule.onsetFinal) {
      for (const sound of rule[part] ?? []) {
        const banned = map.get(onset) ?? new Set<string>();
        banned.add(sound);
        map.set(onset, banned);
      }
    }
  }
  return map.size ? map : undefined;
}

/** Index one kind of rule by the onset's last sound and the other by the whole onset. */
export function buildOnsetRimeBans(
  rules: readonly OnsetRimeRule[] = [],
  wholeRules: readonly WholeOnsetRule[] = [],
): OnsetRimeBans | undefined {
  const nucleus = indexOnsetRimeRules(rules, "nucleus");
  const coda = indexOnsetRimeRules(rules, "coda");
  const whole = new Map(wholeRules.flatMap(({ onsets, nuclei, bannedCoda = [] }) => onsets.map(onset => [
    onset.join(" "),
    { nuclei: new Set(nuclei), coda: new Set([...bannedCoda, ...coda?.get(onset.at(-1) ?? "") ?? []]) },
  ] as const)));
  const after = new Map(wholeRules.flatMap(({ onsets, after: rime }) => rime ? onsets.map(onset => [
    onset.join(" "), { nuclei: new Set(rime.nuclei), codaFinal: new Set(rime.codaFinal) },
  ] as const) : []));
  if (!nucleus && !coda && !whole.size) return undefined;
  return { nucleus, coda, ...(whole.size && { whole }), ...(after.size && { after }) };
}

/** An onset's sounds joined with a space. */
export function onsetKey(onset: readonly Phoneme[]): string {
  return onset.map(({ sound }) => sound).join(" ");
}

/** The coda sounds that a syllable's onset excludes, if any. */
export function excludedCodaAfterOnset(
  onset: readonly Phoneme[] | undefined,
  bans?: OnsetRimeBans,
): ReadonlySet<string> | undefined {
  if (!onset?.length) return undefined;
  return bans?.whole?.get(onsetKey(onset))?.coda ?? bans?.coda?.get(onset[onset.length - 1].sound);
}

export function isNucleusCompatibleWithOnset(
  nucleus: string,
  onset: readonly Phoneme[] | undefined,
  bans?: OnsetRimeBans,
): boolean {
  if (!onset?.length) return true;
  if (bans?.nucleus?.get(onset[onset.length - 1].sound)?.has(nucleus)) return false;
  return bans?.whole?.get(onsetKey(onset))?.nuclei.has(nucleus) ?? true;
}

/** Whether an onset can follow a syllable with this nucleus and coda. At the start of a root there is no nucleus. */
export function isOnsetAllowedAfter(
  onset: readonly Phoneme[],
  nucleus: string | undefined,
  coda: readonly Phoneme[],
  bans?: OnsetRimeBans,
): boolean {
  const rime = bans?.after?.get(onsetKey(onset));
  if (!rime) return true;
  const last = coda.at(-1)?.sound;
  return nucleus !== undefined && last !== undefined && rime.nuclei.has(nucleus) && rime.codaFinal.has(last);
}

/** Whether a nucleus allows a sound at this index of its coda. */
export function isNucleusCodaPairAllowed(
  nucleus: string,
  coda: string,
  index: number,
  { nucleusCoda, nextSound }: RootRimePolicy,
): boolean {
  return !nucleusCoda?.get(nucleus)?.has(coda) && !(index === 0 && nextSound?.get(nucleus)?.has(coda));
}

export function isNucleusCompatibleWithCoda(nucleus: string, coda: readonly Phoneme[], policy: RootRimePolicy): boolean {
  return conflictingCodaIndex(nucleus, coda, policy) === -1;
}

function conflictingCodaIndex(nucleus: string, coda: readonly Phoneme[], policy: RootRimePolicy): number {
  return coda.findIndex(({ sound }, index) => !isNucleusCodaPairAllowed(nucleus, sound, index, policy));
}

/**
 * An open syllable's nucleus is directly followed by the next root syllable's
 * first onset phoneme; a closed syllable's coda sits between them.
 */
export function isNucleusCompatibleWithFollowingOnset(
  nucleus: string,
  coda: readonly Phoneme[],
  nextOnset: readonly Phoneme[] | undefined,
  { nextSound }: RootRimePolicy,
): boolean {
  if (coda.length > 0 || !nextOnset?.length) return true;
  return !nextSound?.get(nucleus)?.has(nextOnset[0].sound);
}

export function permitsRootNucleus(
  sound: string,
  syllable: Syllable,
  followingOnset: readonly Phoneme[] | undefined,
  policy: RootRimePolicy,
): boolean {
  return rootNucleusRejection(sound, syllable, followingOnset, policy) === undefined;
}

type NucleusRejection = { kind: "onset-rime"; onset: string }
  | { kind: "nucleus-coda"; codaIndex: number }
  | { kind: "nucleus-onset"; onset: string };

function rootNucleusRejection(
  sound: string,
  syllable: Syllable,
  followingOnset: readonly Phoneme[] | undefined,
  policy: RootRimePolicy,
): NucleusRejection | undefined {
  if (!isNucleusCompatibleWithOnset(sound, syllable.onset, policy.onsetRime)) {
    return { kind: "onset-rime", onset: syllable.onset[syllable.onset.length - 1].sound };
  }
  const codaIndex = conflictingCodaIndex(sound, syllable.coda, policy);
  if (codaIndex !== -1) return { kind: "nucleus-coda", codaIndex };
  const next = followingOnset?.[0];
  if (next && !(isNucleusCompatibleWithFollowingOnset(sound, syllable.coda, followingOnset, policy)
    && isOnsetAllowedAfter(followingOnset, sound, syllable.coda, policy.onsetRime))) {
    return { kind: "nucleus-onset", onset: next.sound };
  }
  return undefined;
}

export function assertRootRimeCompatibility(
  syllables: readonly Syllable[],
  policy: RootRimePolicy,
): void {
  if (!policy.nucleusCoda && !policy.nextSound && !policy.onsetRime) return;
  for (const [si, syllable] of syllables.entries()) {
    const codaBans = excludedCodaAfterOnset(syllable.onset, policy.onsetRime);
    const onsetBanned = codaBans && syllable.coda.find(phoneme => codaBans.has(phoneme.sound));
    if (onsetBanned) {
      throw new Error(`Excluded lexical-root onset/rime pair /${syllable.onset.at(-1)!.sound}/ + /${onsetBanned.sound}/ at syllable ${si}.`);
    }
    for (const [ni, nucleus] of syllable.nucleus.entries()) {
      const nextOnset = ni === syllable.nucleus.length - 1 ? syllables[si + 1]?.onset : undefined;
      const rejection = rootNucleusRejection(nucleus.sound, syllable, nextOnset, policy);
      if (rejection?.kind === "onset-rime") {
        throw new Error(`Excluded lexical-root onset/rime pair /${rejection.onset}/ + /${nucleus.sound}/ at syllable ${si}.`);
      }
      if (rejection?.kind === "nucleus-coda") {
        const ci = rejection.codaIndex;
        throw new Error(`Excluded lexical-root nucleus/coda pair /${nucleus.sound}/ + /${syllable.coda[ci].sound}/ at syllable ${si}, nucleus ${ni}, coda ${ci}.`);
      }
      if (rejection?.kind === "nucleus-onset") {
        throw new Error(`Excluded lexical-root nucleus/onset pair /${nucleus.sound}/ + /${rejection.onset}/ at syllables ${si}-${si + 1}.`);
      }
    }
  }
}
