/** Count roots into the sound tables a fitted engine draws from. */
import {
  FITTED_ENGINE_TABLES_VERSION, fittedPosition, rootLengthClass, type FittedEngineTables, type FittedStressLetter,
} from "../../src/core/engines/fitted-data.js";
import { ENDING_ROOT_SYLLABLES, endingKey } from "../../src/core/engines/root-endings.js";
import { phonemes } from "../../src/elements/phonemes.js";
import { soundKey, type CorpusRoot, type RootSyllable, type Stress } from "./roots.js";
import { byCount, bumpIn, rows, type Tallies, type Tally } from "./tallies.js";

const STRESS_LETTERS: Record<Stress, FittedStressLetter> = { 1: "P", 2: "S", 0: "U" };
const manners = new Map(phonemes.map(phone => [phone.sound, phone.mannerOfArticulation]));

/** The kind of sound before a vowel: the edge of the root or the consonant's manner. */
export function onsetClass(sound: string): string {
  if (sound === "#") return "edge";
  const manner = manners.get(sound);
  return manner ? `consonant:${manner}` : `unknown:${sound}`;
}
const weighted = (tally: Tally) => byCount(tally).map(([outcome, weight]) => ({ outcome, weight }));
const counts = (tally: Tally) => Object.fromEntries(byCount(tally));

const byPosition = (table: Tallies) => {
  const at = (position: string) => weighted(table.get(position) ?? new Map());
  return { mono: at("mono"), init: at("init"), medial: at("medial"), final: at("final") };
};

/** The last vowel but one and everything after it, and the key that endings like it are counted under. */
function endingOf(syllables: readonly RootSyllable[]) {
  const [before, last] = syllables.slice(-2);
  const length = rootLengthClass(syllables.length);
  if (!length) throw new Error("A root with an ending needs two syllables.");
  return {
    key: endingKey(length, STRESS_LETTERS[before.stress] + STRESS_LETTERS[last.stress],
      before.coda.length, last.onset.length, last.coda.length),
    outcome: [[before.nucleus], before.coda, last.onset, [last.nucleus], last.coda].map(soundKey).join("/"),
  };
}

/** Count the sounds of the roots by position, stress and neighbour. Each root has one vote. */
export function fitEngineTables(roots: readonly CorpusRoot[], mappedRootsDigest: string): FittedEngineTables {
  const table = (): Tallies => new Map();
  const onsetByPos = table(), codaByPos = table(), rimeByPos = table(), rimeByPosStress = table();
  const finalRimesByLength = table(), rootEndings = table(), vowelPairs = table(), onsetByPrev = table();
  const vowelsByOnset = table(), placesByOnset = table();
  const nucleusByOnset = table(), nucleusByOnsetClass = table();
  const nucleusByOnsetStress = table(), nucleusByOnsetClassStress = table();
  let monoExcludedUnstressed = 0;

  for (const { syllables } of roots) {
    if (syllables.length >= ENDING_ROOT_SYLLABLES) {
      const { key, outcome } = endingOf(syllables);
      bumpIn(rootEndings, key, outcome);
    }
    for (const [index, syllable] of syllables.entries()) {
      const position = fittedPosition(index, syllables.length);
      const stress = STRESS_LETTERS[syllable.stress];
      // Leave out "a" and its like, so a stressed one-syllable root never draws the weak "uh".
      if (position === "mono" && stress !== "P") {
        monoExcludedUnstressed++;
        continue;
      }
      const place = `${position}:${stress}`;
      const onset = soundKey(syllable.onset), nucleus = syllable.nucleus.sound;
      const rime = soundKey([syllable.nucleus, ...syllable.coda]);
      const onsetEnd = syllable.onset.at(-1)?.sound ?? "#";

      bumpIn(onsetByPos, position, onset);
      bumpIn(codaByPos, position, soundKey(syllable.coda));
      bumpIn(rimeByPos, position, rime);
      bumpIn(rimeByPosStress, place, rime);
      if (position === "final") bumpIn(finalRimesByLength, `${rootLengthClass(syllables.length)}:${stress}`, rime);
      if (onset) {
        bumpIn(vowelsByOnset, onset, nucleus);
        bumpIn(placesByOnset, onset, place);
      }
      bumpIn(nucleusByOnset, `${position}|${onsetEnd}`, nucleus);
      bumpIn(nucleusByOnsetClass, `${position}|${onsetClass(onsetEnd)}`, nucleus);
      bumpIn(nucleusByOnsetStress, `${place}|${onsetEnd}`, nucleus);
      bumpIn(nucleusByOnsetClassStress, `${place}|${onsetClass(onsetEnd)}`, nucleus);

      const before = syllables[index - 1];
      if (!before) continue;
      const beforeEnd = (before.coda.at(-1) ?? before.nucleus).sound;
      bumpIn(onsetByPrev, `${position}|${beforeEnd}`, onset);
      if (!before.coda.length && !onset) bumpIn(vowelPairs, beforeEnd, nucleus);
    }
  }

  const finalRimes = (length: string) => {
    const at = (stress: FittedStressLetter) => counts(finalRimesByLength.get(`${length}:${stress}`) ?? new Map());
    return { P: at("P"), S: at("S"), U: at("U") };
  };
  const places = rows(placesByOnset, counts);
  return {
    version: FITTED_ENGINE_TABLES_VERSION,
    source: { mappedRootsDigest, policy: "audited-min3", weighting: "distinct", roots: roots.length, monoExcludedUnstressed },
    onsetByPos: byPosition(onsetByPos),
    codaByPos: byPosition(codaByPos),
    rimeByPos: byPosition(rimeByPos),
    rimeByPosStress: rows(rimeByPosStress, weighted),
    finalRimesByLength: { "2": finalRimes("2"), "3": finalRimes("3"), "4+": finalRimes("4+") },
    rootEndings: rows(rootEndings, counts),
    vowelPairs: rows(vowelPairs, counts),
    onsetVowels: Object.fromEntries(Object.entries(rows(vowelsByOnset, counts))
      .map(([onset, vowels]) => [onset, { vowels, places: places[onset] }])),
    onsetByPrev: rows(onsetByPrev, weighted),
    nucleusByOnset: rows(nucleusByOnset, weighted),
    nucleusByOnsetClass: rows(nucleusByOnsetClass, weighted),
    nucleusByOnsetStress: rows(nucleusByOnsetStress, weighted),
    nucleusByOnsetClassStress: rows(nucleusByOnsetClassStress, weighted),
  };
}
