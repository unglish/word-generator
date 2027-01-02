/** Draws the consonants after a syllable's vowel from a dictionary's counts of whole rimes. */
import type { FittedRootConfig, RootRules, Weights } from "../../config/language.js";
import type { Phoneme } from "../../types.js";
import { memo } from "../../utils/memo.js";
import { soundsOf } from "../../utils/phonemes.js";
import type { RNG } from "../../utils/random.js";
import { codaLengthIndex, type FittedStressTable } from "../fitted-stress-data.js";
import { isLegalCluster, type Phonology } from "../phonology.js";
import { matchingCodaPenalty, penalizeCodas } from "../root-repetition.js";
import { blendCounts, distribution, draw, reweight, sum, type Distribution } from "./distribution.js";
import { clusterResolver, type FittedEngineTables, type FittedPos, type FittedStressLetter, type FittedWeightedOutcome, type RootLengthClass } from "./fitted-data.js";

type Rows = readonly FittedWeightedOutcome[];
type Codas = Weights<readonly Phoneme[]>;

/** Syllables at the pooled shares that smooth each root length's counts. */
const PRIOR_FINAL_RIMES = 512;

const bucketOf = ({ outcome }: FittedWeightedOutcome) => codaLengthIndex(outcome.split(" ").length - 1);

/** How often each vowel has each coda length. */
function vowelShares(rows: Rows): readonly ReadonlyMap<string, number>[] {
  return [0, 1, 2].map((bucket) => {
    const own = rows.filter((row) => bucketOf(row) === bucket);
    const total = sum(own.map(({ weight }) => weight));
    const shares = new Map<string, number>();
    for (const { outcome, weight } of own) {
      const [vowel] = outcome.split(" ");
      shares.set(vowel, (shares.get(vowel) ?? 0) + weight / total);
    }
    return shares;
  });
}

export type FinalRimes = ReturnType<typeof createFinalRimes>;

/**
 * Root endings differ by length: "ayt" closes far more three-syllable roots
 * (*celebrate*) than two-syllable ones. Counts by length are thin, so they lean
 * on the pooled ones.
 */
export function createFinalRimes({ rimeByPosStress, finalRimesByLength }: FittedEngineTables) {
  const build = memo((length: RootLengthClass) => memo((stress: FittedStressLetter) => {
    const pooled = rimeByPosStress[`final:${stress}`];
    const totals = [0, 1, 2].map((bucket) => sum(pooled.map((row) => bucketOf(row) === bucket ? row.weight : 0)));
    const rows = pooled.map((row) => ({
      outcome: row.outcome,
      weight: (finalRimesByLength[length][stress][row.outcome] ?? 0) + PRIOR_FINAL_RIMES * row.weight / totals[bucketOf(row)],
    }));
    const base = vowelShares(pooled);
    /** By coda length, how much more often each vowel has it at this root length than at any. */
    const vowelFactors = vowelShares(rows).map((shares, bucket) =>
      new Map([...shares].map(([vowel, share]) => [vowel, share / (base[bucket].get(vowel) ?? share)])));
    return { rows, vowelFactors };
  }));
  return (length: RootLengthClass, stress: FittedStressLetter) => build(length)(stress);
}

/** Whether a root can have this coda here. Its last one has to end a dictionary root, and the order of its sounds still counts. */
export function codaLegality({ finalCodaCounts }: FittedRootConfig, phonology: Phonology) {
  const bySonority: Phonology = { ...phonology, attested: { onset: phonology.attested.onset } };
  return (coda: readonly Phoneme[], atRootEnd: boolean): boolean => atRootEnd
    ? !coda.length || (soundsOf(coda, ",") in finalCodaCounts && isLegalCluster(bySonority, "coda", coda, true))
    : isLegalCluster(phonology, "coda", coda, false);
}

export interface CodaContext {
  readonly pos: FittedPos;
  readonly stress: FittedStressLetter;
  readonly rootLength: RootLengthClass | undefined;
  readonly onset: readonly Phoneme[];
  readonly vowel: Phoneme;
  readonly length: number;
}

export function createCodaSampler(
  config: RootRules & FittedRootConfig, { finalSchwaCodas }: FittedStressTable, phonology: Phonology, finalRimes: FinalRimes,
) {
  const { rimeByPos, rimeByPosStress } = config.fittedRoots;
  const { rimes } = phonology;
  const resolve = clusterResolver(phonology.inventory.coda);
  const isLegal = codaLegality(config, phonology);

  /** Codas by vowel, in the order of the counts. */
  function codasOf(rows: Rows, pos: FittedPos): ReadonlyMap<string, Codas> {
    const codas = new Map<string, Codas>();
    for (const { outcome, weight } of rows) {
      const [vowel, ...sounds] = outcome.split(" ");
      const coda = resolve(sounds.join(" "));
      if (coda && isLegal(coda, pos === "final" || pos === "mono")) codas.set(vowel, [...codas.get(vowel) ?? [], [coda, weight]]);
    }
    return codas;
  }
  const atStress = memo((pos: FittedPos) => memo((stress: FittedStressLetter) => codasOf(rimeByPosStress[`${pos}:${stress}`], pos)));
  const atRootEnd = memo((length: RootLengthClass) => memo((stress: FittedStressLetter) => codasOf(finalRimes(length, stress).rows, "final")));
  const atAnyStress = memo((pos: FittedPos) => codasOf(rimeByPos[pos], pos));

  /** Codas of the planned length at this stress, then at the nearest to it, then of any length but none, then none. */
  function candidates({ pos, stress, rootLength, onset, vowel, length }: CodaContext): Codas {
    const banned = rimes.bannedCodaAfter(onset);
    const levels: readonly FittedStressLetter[] = stress === "S" ? ["S", "P"] : [stress];
    const sources = [...levels.map(rootLength ? atRootEnd(rootLength) : atStress(pos)), atAnyStress(pos)]
      .map((codas) => (codas.get(vowel.sound) ?? []).filter(([coda]) =>
        rimes.nucleusFitsCoda(vowel.sound, coda) && !coda.some(({ sound }) => banned.has(sound))));
    const ofLength = sources.map((codas) => codas.filter(([coda]) => coda.length === length));
    if (length === 0 && !ofLength[0].length && rimes.nucleusFitsCoda(vowel.sound, [])) return [];
    const closed = sources.map((codas) => codas.filter(([coda]) => length > 0 && coda.length > 0));
    return [...ofLength, ...closed, ...sources].find((codas) => codas.length > 0) ?? [];
  }

  /** In *-CəC*, the dictionary's own counts of the coda after this onset. */
  function schwaCounts({ pos, stress, onset, vowel, length }: CodaContext, codas: Codas): readonly number[] | undefined {
    // eslint-disable-next-line no-restricted-syntax -- finalSchwaCodas counts codas after this vowel by definition.
    if (pos !== "final" || stress !== "U" || onset.length !== 1 || vowel.sound !== "ə" || length !== 1) return undefined;
    const counts = finalSchwaCodas[onset[0].sound];
    return counts && codas.length > 1 && codas.every(([coda]) => coda.length === 1)
      ? codas.map(([[{ sound }]]) => counts[sound] ?? 0) : undefined;
  }

  function prepare(context: CodaContext): Distribution<readonly Phoneme[]> | undefined {
    const codas = candidates(context);
    if (!codas.length) return undefined;
    const penalty = matchingCodaPenalty(config.rootRepetition, context.onset);
    const penalize = (rows: Codas) => penalty
      ? penalizeCodas(rows, ([first]) => first?.sound, penalty, config.rootRepetition?.preserveCodaInitials ?? []) : rows;
    const base = penalize(codas);
    const counts = schwaCounts(context, codas);
    if (!counts) return distribution(base);
    const blended = blendCounts(codas.map(([, weight]) => weight), counts);
    return distribution(reweight(base, penalize(codas.map(([coda], i) => [coda, blended[i]])).map(([, weight]) => weight)));
  }

  const prepared = new Map<string, Distribution<readonly Phoneme[]> | "none">();
  return (context: CodaContext, rand: RNG): Phoneme[] => {
    const { pos, stress, rootLength, onset, vowel, length } = context;
    const key = `${pos}:${stress}:${rootLength}|${soundsOf(onset)}|${vowel.sound}|${length}`;
    let codas = prepared.get(key);
    if (!codas) prepared.set(key, codas = prepare(context) ?? "none");
    return codas === "none" ? [] : [...draw(codas, rand)];
  };
}
