import assert from "node:assert/strict";
import { englishConfig } from "../../../src/config/english.js";
import type { BaseSpellingTrace } from "../../../src/core/base-spelling.js";
import type { GraphemeTrace } from "../../../src/core/trace.js";
import type { Word } from "../../../src/types.js";
import { isVowelChar } from "../../../src/utils/letters.js";

type Family = "ordinary" | "ck" | "tch" | "dge";
type Direction = "codaToOnset" | "onsetToCoda";

interface PhoneCue {
  phoneIndex: number;
  sound: string;
  /** Empty for a deleted spelling; null for ambiguous or noncontiguous attribution. */
  letters: string | null;
  visibleCue: Family | null;
  dgPlusVowelE: boolean;
  /** Stressed, short vowel with its one matching letter, followed by this singleton and a written vowel. */
  singletonContext: Family | null;
  /** Unmarked singleton passing the documented late writer's sound, letter, length and follower filters. */
  unmarkedInWriterWindow: boolean;
}
export type SpellingCueObservation = PhoneCue & { direction: Direction };
export type VisibleBoundaryCue = PhoneCue & { visibleCue: Family; letters: string };

const familyCounts = () => ({ ordinary: 0, ck: 0, tch: 0, dge: 0 });
const cueTotals = () => ({
  ambiguousOrDiscontinuous: 0, deleted: 0,
  visibleCues: familyCounts(), dgPlusVowelE: 0,
  shortVowelSingletons: familyCounts(), alreadyMarkedSingletons: familyCounts(), unmarkedInWriterWindow: familyCounts(),
});
const directionCounts = () => ({ boundaries: 0, movedPhones: 0, ...cueTotals() });
const adjacentCounts = () => ({ boundaries: 0, phones: 0, ...cueTotals() });

export function createSpellingCueCounts() {
  return { comparableBoundaries: 0, changedBoundaries: 0, adjacent: { unchanged: adjacentCounts(), changed: adjacentCounts() },
    codaToOnset: directionCounts(), onsetToCoda: directionCounts() };
}

function countCue(totals: ReturnType<typeof cueTotals>, cue: PhoneCue) {
  if (cue.letters === null) totals.ambiguousOrDiscontinuous++;
  if (cue.letters === "") totals.deleted++;
  if (cue.visibleCue) totals.visibleCues[cue.visibleCue]++;
  if (cue.dgPlusVowelE) totals.dgPlusVowelE++;
  if (cue.singletonContext) {
    totals.shortVowelSingletons[cue.singletonContext]++;
    if (cue.visibleCue) totals.alreadyMarkedSingletons[cue.singletonContext]++;
    if (cue.unmarkedInWriterWindow) totals.unmarkedInWriterWindow[cue.singletonContext]++;
  }
}

const doubling = englishConfig.doubling!;
const medial = doubling.medialOnset!;
const closures = medial.closureSpellings!;
const ordinaryRules = doubling.realizations!.filter(rule =>
  rule.scope === undefined && rule.reading.kind === "single-phone" && rule.to === rule.from.repeat(2));

interface PhoneLetters { start: number; end: number; text: string }

/** Use the final writer ledger. Only an explicitly attributed respelling may assign a general rewrite. */
function spellingByPhone(base: BaseSpellingTrace, choices: readonly GraphemeTrace[]) {
  const offsets = base.phones.map(() => [] as number[]);
  const ambiguous = new Set<number>();
  for (const [index, cell] of base.cells.entries()) {
    const origin = cell.origin;
    if (origin.kind !== "rewrite") {
      offsets[base.units[origin.unitId].choiceId].push(index);
      continue;
    }
    if (origin.spellingUnitId !== undefined) {
      offsets[base.units[origin.spellingUnitId].choiceId].push(index);
      continue;
    }
    const ids = origin.sourceUnitIds.map(id => base.units[id].choiceId);
    const edit = base.edits[origin.editId];
    const respelling = ids.length === 1 ? choices[ids[0]].letterRespelled : undefined;
    if (respelling?.rule === edit.rule && respelling.form === edit.after) {
      offsets[ids[0]].push(index);
    } else {
      ids.forEach(id => ambiguous.add(id));
    }
  }
  return offsets.map((owned, id): PhoneLetters | null => {
    if (ambiguous.has(id)) return null;
    if (owned.length === 0) return { start: -1, end: -1, text: "" };
    const start = owned[0];
    const end = owned[owned.length - 1] + 1;
    return end - start === owned.length ? { start, end, text: base.surface.slice(start, end) } : null;
  });
}

function visibleFamily(sound: string, letters: string | null, dgPlusVowelE: boolean): Family | null {
  if (letters === null) return null;
  if (sound === "k" && letters === "ck") return "ck";
  if (sound === "tʃ" && letters === "tch") return "tch";
  if (sound === "dʒ" && (letters === "dge" || dgPlusVowelE)) return "dge";
  return /^([bcdfghjklmnpqrstvwxyz])\1$/.test(letters) ? "ordinary" : null;
}

/** Inputs are measured on today's spelling. A future writer might choose different vowel and consonant letters. */
function singletonExposure(word: Word, leftIndex: number, sound: string, before: PhoneLetters | null,
  at: PhoneLetters | null, after: PhoneLetters | null, visible: Family | null) {
  const none = { family: null, unmarked: false };
  const root = word.lexical!.root;
  const left = root[leftIndex];
  const right = root[leftIndex + 1];
  const vowel = left.nucleus[0];
  const surface = word.written.clean;
  if (!left.stress || left.nucleus.length !== 1 || left.coda.length + right.onset.length !== 1 ||
      !before || !at?.text || !after?.text || before.end !== at.start || at.end !== after.start ||
      !isVowelChar(after.text[0], after.start, surface)) return none;
  const form = closures.forms.find(rule => rule.phoneme === sound);
  const ordinary = ordinaryRules.find(rule => rule.phoneme === sound && rule.from === at.text);
  const family = visible ?? (form?.from.includes(at.text)
    ? sound === "k" ? "ck" : sound === "tʃ" ? "tch" : "dge"
    : ordinary ? "ordinary" : null);
  if (!family || before.text !== (family === "ordinary" ? medial : closures).nucleusSpellings[vowel.sound]) return none;
  if (visible) return { family, unmarked: false };

  const length = root.length === 2 ? "two" : root.length === 3 ? "three" : "longer";
  const tense = right.nucleus[0]?.tense || word.syllables[leftIndex + 1].nucleus[0]?.tense;
  const exception = form?.allowBeforeTenseFinal;
  const exceptionApplies = exception && after.end === surface.length &&
    right.nucleus[0]?.sound === exception.phoneme &&
    word.syllables[leftIndex + 1].nucleus[0]?.sound === exception.phoneme && exception.spellings.includes(after.text);
  if (tense && !exceptionApplies) return { family, unmarked: false };
  if (!form) return { family, unmarked: medial.consonants.includes(sound) && medial.probability[length] > 0 };
  let end = after.start;
  while (end < surface.length && isVowelChar(surface[end], end, surface)) end++;
  const letters = surface.slice(after.start, end);
  const rate = form.probabilityByVowelLetters?.[letters] ?? form.probability[length];
  return { family, unmarked: end <= after.end && (!form.beforeVowelLetters || form.beforeVowelLetters.includes(letters)) &&
    (!form.requireFollowingConsonant || end < surface.length) && rate > 0 };
}

export function observeSpellingCues(counts: ReturnType<typeof createSpellingCueCounts>, word: Word,
  leftSyllableIndex: number, suppliedCodaSize: number, derivedCodaSize: number,
  visibleAtBoundary?: (cue: VisibleBoundaryCue) => void): SpellingCueObservation[] {
  counts.comparableBoundaries++;
  const changed = suppliedCodaSize !== derivedCodaSize;
  const adjacent = changed ? counts.adjacent.changed : counts.adjacent.unchanged;
  adjacent.boundaries++;
  const base = word.trace?.baseSpelling;
  const root = word.lexical?.root;
  assert(base && root && word.trace && base.surface === word.written.clean, "Expected a traced bare lexical root");
  const left = root[leftSyllableIndex];
  const right = root[leftSyllableIndex + 1];
  assert.equal(left.coda.length, suppliedCodaSize);
  const cluster = [...left.coda, ...right.onset];
  assert(derivedCodaSize >= 0 && derivedCodaSize <= cluster.length);
  if (!cluster.length) return [];
  const phones = base.phones.filter(phone => (phone.syllableIndex === leftSyllableIndex && phone.segment === "coda") ||
    (phone.syllableIndex === leftSyllableIndex + 1 && phone.segment === "onset"));
  assert.deepEqual(phones.map(p => p.soundAtSpelling), cluster.map(p => p.sound));
  const spans = spellingByPhone(base, word.trace.graphemeSelections);
  const direction = suppliedCodaSize > derivedCodaSize ? "codaToOnset" : "onsetToCoda";
  const bucket = counts[direction];
  if (changed) {
    counts.changedBoundaries++;
    bucket.boundaries++;
  }
  const moved: SpellingCueObservation[] = [];
  const start = Math.min(suppliedCodaSize, derivedCodaSize);
  const end = Math.max(suppliedCodaSize, derivedCodaSize);
  for (const [offset, phone] of phones.entries()) {
    const index = phone.id;
    const at = spans[index];
    const next = spans[index + 1];
    const sound = phone.soundAtSpelling;
    const dgPlusVowelE = sound === "dʒ" && at?.text === "dg" && base.phones[index + 1]?.segment === "nucleus" &&
      next?.start === at.end && next.text.startsWith("e");
    const letters = at?.text ?? null;
    const visibleCue = visibleFamily(sound, letters, dgPlusVowelE);
    const { family: singletonContext, unmarked } = singletonExposure(word, leftSyllableIndex, sound,
      spans[index - 1], at, next, visibleCue);
    const cue = { phoneIndex: index, sound, letters, visibleCue, dgPlusVowelE,
      singletonContext, unmarkedInWriterWindow: unmarked };
    adjacent.phones++;
    countCue(adjacent, cue);
    if (visibleCue && letters !== null) visibleAtBoundary?.({ ...cue, visibleCue, letters });
    if (start <= offset && offset < end) {
      bucket.movedPhones++;
      countCue(bucket, cue);
      moved.push({ ...cue, direction });
    }
  }
  return moved;
}
