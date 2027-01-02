/** Settles the places where two root syllables meet: codas that clash with the next onset, and vowels that touch. */
import type { MedialCodaDrop, MedialOnsetAlternation, Weights } from "../config/language.js";
import type { Phoneme, Syllable } from "../types.js";
import getWeightedOption, { coinFlip } from "../utils/getWeightedOption.js";
import { hasSounds, soundsOf } from "../utils/phonemes.js";
import type { Stage } from "./nucleus-repair.js";
import { dropsOnset, isBannedJoin, isLegalCluster, isLegalJoin, risesTowardEnd, sameSonority, type Phonology } from "./phonology.js";
import { recordRepair, type StructuralTrace, type WordTrace } from "./trace.js";

type DropReason = Extract<StructuralTrace, { event: "boundaryDrop" }>["reason"];

function dropCodaEnd(left: Syllable, right: Syllable, index: number, reason: DropReason, trace: WordTrace | undefined): void {
  trace?.structural.push({
    event: "boundaryDrop", reason, rightSyllableIndex: index,
    dropped: left.coda[left.coda.length - 1].sound, coda: soundsOf(left.coda), onset: soundsOf(right.onset),
  });
  left.coda.pop();
}

/** Drop the end of a coda that the next onset makes hard to say. `canDrop` can refuse a coda that gets shorter by choice. */
export function adjustJoin(
  phonology: Phonology, syllables: readonly Syllable[], index: number, { rand, trace }: Stage,
  canDrop: (shorter: readonly Phoneme[]) => boolean = () => true,
): void {
  const rules = phonology.config.sonority;
  const left = syllables[index - 1];
  const right = syllables[index];
  if (!rules || !left.coda.length || !right.onset.length) return;
  const drop = (reason: DropReason) => dropCodaEnd(left, right, index, reason, trace);
  const mayDrop = (chance: number) => coinFlip(rand, chance) && canDrop(left.coda.slice(0, -1));
  if (sameSonority(rules, left.coda[left.coda.length - 1], right.onset[0]) && mayDrop(rules.equalSonorityDrop)) drop("equal-sonority");
  if (risesTowardEnd(rules, left.coda) && mayDrop(rules.risingCodaDrop)) drop("rising-coda");
  while (!isLegalJoin(phonology, left.coda, right.onset)) drop("illegal-join");
}

/** Shorten a cluster that dictionary roots rarely have before this onset. */
export function dropMedialCoda(
  drops: readonly MedialCodaDrop[], syllables: readonly Syllable[], index: number,
  isLegal: (shorter: readonly Phoneme[]) => boolean, { rand, trace }: Stage,
): void {
  const left = syllables[index - 1];
  const right = syllables[index];
  const rule = drops.find(({ coda, onsetInitial }) => right.onset[0]?.sound === onsetInitial && hasSounds(left.coda, coda));
  if (!rule) return;
  const following = [...right.onset, ...right.nucleus, ...right.coda];
  if (rule.keepBefore.some((sounds) => hasSounds(following, sounds)) || !isLegal(left.coda.slice(0, -1))) return;
  if (coinFlip(rand, rule.probability)) dropCodaEnd(left, right, index, "medial-coda", trace);
}

/** Put an onset between two vowels, if one `fits` before syllable `i`. */
export function bridgeVowels(
  bridges: Weights<Phoneme>, phonology: Phonology, syllables: readonly Syllable[], { rand, trace }: Stage,
  fits: (i: number, bridge: Phoneme) => boolean,
): void {
  for (let i = 1; i < syllables.length; i++) {
    const left = syllables[i - 1];
    const right = syllables[i];
    if (left.coda.length || right.onset.length) continue;
    const options = bridges.filter(([bridge]) => !dropsOnset(phonology, left, [bridge]) && fits(i, bridge));
    if (!options.length) continue;
    const bridge = getWeightedOption(options, rand);
    right.onset = [bridge];
    trace?.structural.push({ event: "vowelHiatusFallback", inserted: bridge.sound, rightSyllableIndex: i });
  }
}

/** Drop the coda sounds and onsets that the variety never has at a join. */
export function dropBannedSounds(phonology: Phonology, syllables: readonly Syllable[], trace: WordTrace | undefined): void {
  for (let i = 1; i < syllables.length; i++) {
    const left = syllables[i - 1];
    const right = syllables[i];
    const coda = soundsOf(left.coda);
    while (isBannedJoin(phonology, left.coda, right.onset)) left.coda.pop();
    recordRepair(trace, "repairClusters", coda, soundsOf(left.coda), `before root syllable ${i}`);
  }
  for (let i = 1; i < syllables.length; i++) {
    const right = syllables[i];
    if (!dropsOnset(phonology, syllables[i - 1], right.onset)) continue;
    recordRepair(trace, "repairHAfterBackVowel", soundsOf(right.onset), "", `root syllable ${i}`);
    right.onset = [];
  }
}

/** Swap an onset for the one dictionary roots have between this coda and this rime, as in *function*. */
export function alternateOnsets(
  rules: readonly MedialOnsetAlternation[], phonology: Phonology, syllables: readonly Syllable[], trace: WordTrace | undefined,
): void {
  for (let i = 1; i < syllables.length; i++) {
    const { coda } = syllables[i - 1];
    const right = syllables[i];
    const rule = rules.find(({ source, coda: before, rimes }) => hasSounds(right.onset, [source]) && hasSounds(coda, before)
      && rimes.some((rime) => hasSounds([...right.nucleus, ...right.coda], rime)));
    const target = rule && phonology.phonemeBySound.get(rule.target);
    if (!target || !isLegalJoin(phonology, coda, [target], rules) || isBannedJoin(phonology, coda, [target])) continue;
    if (!isLegalCluster(phonology, "onset", [target], false) || !phonology.rimes.syllableFits({ ...right, onset: [target] })) continue;
    recordRepair(trace, "alternateMedialOnset", soundsOf(right.onset), target.sound, `root syllable ${i}`);
    right.onset = [target];
  }
}
