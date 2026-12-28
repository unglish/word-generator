import type { GenerationWeights } from "../config/language.js";
import type { Phoneme, Syllable } from "../types.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";
import type { RNG } from "../utils/random.js";
import {
  classifySspViolation,
  hasRisingCodaTowardBoundary,
  validateJunction,
  type JunctionSonority,
} from "./junction.js";
import { rootRepairsDropOnset, type OnsetDropRules } from "./repair.js";
import type { StructuralRecorder } from "./segment-selection.js";

/** Chances of dropping a coda consonant at a syllable boundary. */
export type BoundaryDropPolicy = GenerationWeights["boundaryPolicy"];

/** Sonority data a boundary adjustment reads. */
export interface BoundarySonority extends JunctionSonority {
  sonorityLevels: ReadonlyMap<Phoneme, number>;
}

/** Apply the configured drops, then trim the left coda until the junction is legal. */
export function adjustBoundary(
  sonority: BoundarySonority,
  drops: BoundaryDropPolicy,
  prevSyllable: Syllable,
  currentSyllable: Syllable,
  rand: RNG,
  rightSyllableIndex: number,
  trace?: StructuralRecorder,
  canDrop?: (shorter: Phoneme[]) => boolean,
): void {
  const leftSyllableIndex = rightSyllableIndex - 1;
  const lastCodaPhoneme = prevSyllable.coda.at(-1);
  const firstOnsetPhoneme = currentSyllable.onset[0];

  if (!lastCodaPhoneme || !firstOnsetPhoneme)
    return;

  const lastCodaSonority = sonority.sonorityLevels.get(lastCodaPhoneme) ?? 0;
  const firstOnsetSonority = sonority.sonorityLevels.get(firstOnsetPhoneme) ?? 0;
  const { equalSonorityDrop, risingCodaDrop } = drops;
  if (
    firstOnsetSonority === lastCodaSonority &&
    coinFlip(rand, equalSonorityDrop) && canDrop?.(prevSyllable.coda.slice(0, -1)) !== false
  ) {
    trace?.recordStructural({
      event: "boundaryDrop",
      dropped: lastCodaPhoneme.sound,
      beforeOnset: firstOnsetPhoneme.sound,
      equalSonority: lastCodaSonority,
      probability: equalSonorityDrop,
      leftSyllableIndex,
      rightSyllableIndex,
    });
    prevSyllable.coda.pop();
  }

  if (
    prevSyllable.coda.length > 0 &&
    currentSyllable.onset.length > 0 &&
    hasRisingCodaTowardBoundary(prevSyllable.coda, sonority) &&
    coinFlip(rand, risingCodaDrop) && canDrop?.(prevSyllable.coda.slice(0, -1)) !== false
  ) {
    const preDropCoda = prevSyllable.coda.map((p) => p.sound);
    const dropped = prevSyllable.coda.pop()!;
    trace?.recordStructural({
      event: "risingCodaBoundaryDrop",
      dropped: dropped.sound,
      preDropCoda,
      remainingCoda: prevSyllable.coda.map((p) => p.sound),
      onset: currentSyllable.onset.map((p) => p.sound),
      probability: risingCodaDrop,
      leftSyllableIndex,
      rightSyllableIndex,
    });
  }

  const maxDrops = prevSyllable.coda.length;
  for (let d = 0; d < maxDrops; d++) {
    if (prevSyllable.coda.length === 0) break;
    if (validateJunction(prevSyllable.coda, currentSyllable.onset, sonority))
      break;
    const violation = classifySspViolation(
      prevSyllable.coda,
      currentSyllable.onset,
      sonority,
    );
    const preDropCoda = prevSyllable.coda.map((p) => p.sound);
    const dropped = prevSyllable.coda.pop()!;
    if (violation) {
      trace?.recordStructural({
        event: "sspBoundaryDrop",
        dropped: dropped.sound,
        preDropCoda,
        remainingCoda: prevSyllable.coda.map((p) => p.sound),
        onset: currentSyllable.onset.map((p) => p.sound),
        violation,
        leftSyllableIndex,
        rightSyllableIndex,
      });
      continue;
    }
    trace?.recordStructural({
      event: "junctionBoundaryDrop",
      dropped: dropped.sound,
      preDropCoda,
      remainingCoda: prevSyllable.coda.map((p) => p.sound),
      onset: currentSyllable.onset.map((p) => p.sound),
      leftSyllableIndex,
      rightSyllableIndex,
    });
  }
}

/**
 * After segment selection, bridge each remaining open vowel-to-vowel boundary
 * with an onset the root repairs keep. Boundaries in `planned` stay open: the
 * plan asked for them. Where the repairs would drop every bridge, the hiatus
 * stays and the trace says so.
 */
export function repairVowelHiatus(
  bridgeOptions: [Phoneme, number][],
  rules: OnsetDropRules,
  syllables: Syllable[],
  planned: readonly number[],
  rand: RNG,
  trace?: StructuralRecorder,
  canBridge?: (left: Syllable, right: Syllable, bridge: Phoneme) => boolean,
): void {
  if (bridgeOptions.length === 0) return;

  for (let i = 1; i < syllables.length; i++) {
    const prev = syllables[i - 1];
    const curr = syllables[i];

    if (prev.coda.length === 0 && curr.onset.length === 0 && !planned.includes(i)) {
      const kept = bridgeOptions.filter(([bridge]) =>
        !rootRepairsDropOnset(rules, prev, [bridge]) && (!canBridge || canBridge(prev, curr, bridge)));
      if (kept.length === 0) {
        trace?.recordStructural({
          event: "vowelHiatusKept",
          leftNucleus: prev.nucleus.map(p => p.sound),
          leftSyllableIndex: i - 1,
          rightSyllableIndex: i,
        });
        continue;
      }
      const bridge = getWeightedOption(kept, rand);
      curr.onset.unshift(bridge);
      trace?.recordStructural({
        event: "vowelHiatusFallback",
        inserted: bridge.sound,
        leftSyllableIndex: i - 1,
        rightSyllableIndex: i,
      });
    }
  }
}
