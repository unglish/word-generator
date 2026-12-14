import type { RootRepetitionPolicy } from "../../config/language.js";
import { vowelMultiplier, type ProtoLevel, type ProtoPosition } from "../proto-stress.js";
import type { Phoneme } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import { validateJunction } from "../junction.js";
import {
  excludedAfterOnset, isNucleusCompatibleWithCoda, isNucleusCompatibleWithFollowingOnset,
  isNucleusCompatibleWithOnset,
} from "../rime-compatibility.js";
import type { RootRules } from "../root-engine.js";
import { matchingCodaPenalty, weightMatchingCoda } from "../root-repetition.js";
import { fittedClusterAllowed } from "./fitted-common.js";
import {
  createClusterResolver, prepareDistribution, sampleDistribution, type WeightedDistribution,
} from "./fitted-sampling.js";
import type { SoundFirstTransition } from "./sound-first-data.js";

/** The longest suffix supported as a root onset in at least three audited roots. */
export function canonicalCodaLength(run: readonly string[], auditedOnsets: ReadonlySet<string>): number {
  for (let cut = 0; cut < run.length; cut++) {
    if (auditedOnsets.has(run.slice(cut).join(" "))) return cut;
  }
  return run.length; // The empty onset is always supported.
}

interface Window {
  rightVowel: Phoneme;
  /** The canonical cut licenses a window; its two halves are never drawn separately. */
  coda: Phoneme[];
  onset: Phoneme[];
  outcome: string;
  internal: number;
  final: number;
}
type Choices = [Window, number][];
type Destination = "internal" | "final";

/** Witten–Bell interpolation: T distinct observed outcomes give the pooled
 * distribution T pseudo-observations alongside the N positional observations. */
function conditionOnDestination<T extends { outcome: string | number; internal: number; final: number }>(
  choices: [T, number][], destination: Destination,
): [T, number][] {
  const observed = new Set<T["outcome"]>();
  let pooledTotal = 0;
  for (const [window, weight] of choices) {
    if (window[destination] > 0) observed.add(window.outcome);
    pooledTotal += weight;
  }
  if (!observed.size) return choices;
  const priorScale = observed.size / pooledTotal;
  return choices.map(([window, weight]) => [window, window[destination] + priorScale * weight]);
}

export function prepareWindows(rules: RootRules, glideAfterOpenSyllable: boolean, transitions: readonly SoundFirstTransition[], auditedOnsets: ReadonlySet<string>) {
  const { tables } = rules;
  const rimes = rules.nucleusRepair.rimes;
  const nuclei = new Map(tables.positionPhonemes.nucleus.map(phone => [phone.sound, phone]));
  const legalOnset = fittedClusterAllowed(rules, "onset", false);
  const legalCoda = fittedClusterAllowed(rules, "coda", false);
  const resolveOnset = createClusterResolver(tables.positionPhonemes.onset);
  const resolveCoda = createClusterResolver(tables.positionPhonemes.coda);
  const maxCoda = tables.clusterLimits?.maxCoda ?? tables.maxCodaLength;
  const exact = new Map<string, Choices>();
  const pooled = new Map<number, Choices>();
  const runs = new Map<string, Pick<Window, "coda" | "onset"> | null>();
  const preserve = rules.rootRepetition?.preserveCodaInitials;
  const preserved = preserve && new Set(preserve);

  function resolveRun(run: readonly string[]) {
    const key = run.join(" ");
    if (runs.has(key)) return runs.get(key);
    const cut = canonicalCodaLength(run, auditedOnsets);
    const coda = resolveCoda(run.slice(0, cut).join(" "));
    const onset = resolveOnset(run.slice(cut).join(" "));
    let resolved = null;
    if (coda && onset && coda.length <= maxCoda && legalCoda(coda) && legalOnset(onset)) {
      const last = coda.at(-1)?.sound;
      const first = onset[0]?.sound;
      const bannedJoin = last && first && tables.bannedSet?.has(last + "|" + first);
      const bannedGlide = !last && (first === "j" || first === "w")
        && !glideAfterOpenSyllable;
      if (!bannedJoin && !bannedGlide && validateJunction(coda, onset, tables)) {
        resolved = { coda, onset };
      }
    }
    runs.set(key, resolved);
    return resolved;
  }

  function allowsLeft(left: string, window: Window) {
    return isNucleusCompatibleWithCoda(left, window.coda, rimes.nucleusCoda)
      && isNucleusCompatibleWithFollowingOnset(left, window.coda, window.onset, rimes.followingOnset);
  }

  for (const { leftVowel, consonants, rightVowel, weight, internalWeight, finalWeight } of transitions) {
    const next = nuclei.get(rightVowel);
    const resolved = resolveRun(consonants);
    if (!next || !resolved || !nuclei.has(leftVowel)
      || !isNucleusCompatibleWithOnset(rightVowel, resolved.onset, rimes.onsetRime)) continue;
    const window = { ...resolved, rightVowel: next, outcome: [...consonants, rightVowel].join(" "),
      internal: internalWeight, final: finalWeight };
    if (!allowsLeft(leftVowel, window)) continue;
    const length = consonants.length;
    const key = leftVowel + "/" + length;
    if (!exact.has(key)) exact.set(key, []);
    if (!pooled.has(length)) pooled.set(length, []);
    exact.get(key)!.push([window, weight]);
    pooled.get(length)!.push([window, weight]);
  }

  const lengths = [...pooled.keys()].sort((a, b) => a - b);
  const available = new Map<string, Choices>();
  const distributions = new Map<string, WeightedDistribution<Choices[number]>>();
  const weightOf = ([, weight]: Choices[number]) => weight;
  function options(
    key: string, left: string, excluded: ReadonlySet<string> | undefined, length: number, destination?: Destination,
  ): Choices {
    const cached = available.get(key);
    if (cached) return cached;
    const lengthsByDistance = [...lengths].sort((a, b) => Math.abs(a - length) - Math.abs(b - length));
    for (const n of lengthsByDistance) {
      const exactRows = exact.get(left + "/" + n) ?? [];
      let choices = excluded ? exactRows.filter(([window]) => !window.coda.some(p => excluded.has(p.sound))) : exactRows;
      if (!choices.length) {
        // Unseen left-vowel context: preserve the run length and the observed
        // run + next-vowel pair, and check the actual left vowel anew.
        choices = pooled.get(n)!.filter(([window]) => allowsLeft(left, window)
          && !window.coda.some(p => excluded?.has(p.sound)));
      }
      if (choices.length) {
        if (destination) choices = conditionOnDestination(choices, destination);
        available.set(key, choices);
        return choices;
      }
    }
    throw new Error("sound-first: no legal fitted transition after /" + left + "/.");
  }

  const lengthRows = Array.from(pooled, ([length, choices]) => {
    const counts = { outcome: length, internal: 0, final: 0 };
    let total = 0;
    for (const [window, weight] of choices) {
      counts.internal += window.internal;
      counts.final += window.final;
      total += weight;
    }
    return [counts, total] as [typeof counts, number];
  });
  const lengthWeights = (destination?: Destination): [number, number][] => {
    const rows = destination ? conditionOnDestination(lengthRows, destination) : lengthRows;
    return rows.map(([row, weight]) => [row.outcome, weight]);
  };
  return {
    lengthWeights: { pooled: lengthWeights(), internal: lengthWeights("internal"), final: lengthWeights("final") },
    draw(left: string, precedingOnset: Phoneme[], length: number, repeatedVowel: boolean,
      repetition: RootRepetitionPolicy | undefined, rand: RNG, destination?: Destination,
      proto?: { level: ProtoLevel; position: ProtoPosition }): Window {
      const excluded = excludedAfterOnset(precedingOnset, "coda", rimes.onsetRime);
      const onsetTail = precedingOnset.at(-1)?.sound ?? "";
      const baseKey = `${left}/${excluded ? onsetTail : ""}/${length}/${destination ?? ""}`;
      const penalty = matchingCodaPenalty(repetition, precedingOnset);
      const tripleMult = repeatedVowel ? repetition?.tripleNucleusMultiplier : undefined;
      const distKey = `${baseKey}/${penalty ? `${penalty.sound}:${penalty.multiplier}` : ""}/${tripleMult ?? ""}/${proto ? proto.level + proto.position : ""}`;
      let dist = distributions.get(distKey);
      if (!dist) {
        let choices = options(baseKey, left, excluded, length, destination);
        if (penalty) choices = weightMatchingCoda(choices, w => w.coda[0]?.sound ?? "", penalty, preserved);
        if (tripleMult !== undefined) {
          choices = choices.map(([w, weight]) => [w, w.rightVowel.sound === left ? weight * tripleMult : weight]);
        }
        // PROTOTYPE variant "planned": the planned stress level of the next vowel reweights each window.
        if (proto) {
          choices = choices.map(([w, weight]) =>
            [w, weight * vowelMultiplier(w.rightVowel.sound, proto.level, proto.position)]);
        }
        dist = prepareDistribution(choices, weightOf);
        distributions.set(distKey, dist);
      }
      return sampleDistribution(dist, rand)[0];
    },
  };
}
