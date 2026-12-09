/**
 * The context-free fitted writer (#604 W4 control).
 *
 * It spells each sound with a letter group drawn at the rate the aligned
 * dictionary roots use it for that sound, with no regard to neighbours,
 * position or stress. Where two adjacent sounds have a pair that spells both,
 * as `x` spells /k s/, it first draws whether one pair spells both, at the
 * dictionary's rate. It is the baseline later fitted writers must beat.
 */
import type { RNG } from "../../utils/random.js";
import type { FittedWriterTable, LetterCounts } from "./fitted-writer-data.js";
import { startFittedSpelling, type FittedDraw } from "./fitted-spelling.js";
import type { Writer } from "./registry.js";

export const FITTED_CONTEXT_FREE_WRITER_ID = "fitted-context-free";

export interface FittedContextFreeConfig {
  readonly table: FittedWriterTable;
  /**
   * The spelling of each sound the generator can emit and the table has no
   * row for. A table row always wins.
   */
  readonly fallback: Readonly<Record<string, string>>;
}

/** Cumulative weights over letter groups, for one draw. */
interface Choice {
  readonly letters: readonly string[];
  readonly cumulative: readonly number[];
  readonly total: number;
  /** The table counts, for the trace. */
  readonly weights: ReadonlyArray<[string, number]>;
}

interface Sequence {
  readonly joint: Choice;
  /** The chance that one pair spells both sounds. */
  readonly jointShare: number;
}

function choiceOf(counts: LetterCounts): Choice {
  const weights = Object.entries(counts);
  let total = 0;
  const cumulative = weights.map(([, count]) => total += count);
  return { letters: weights.map(([letters]) => letters), cumulative, total, weights };
}

function draw(choice: Choice, rand: RNG): { letters: string; draw: FittedDraw } {
  const roll = rand() * choice.total;
  const index = choice.cumulative.findIndex((bound) => roll < bound);
  return { letters: choice.letters[index === -1 ? choice.letters.length - 1 : index], draw: { weights: choice.weights, roll } };
}

export function createFittedContextFreeWriter({ table, fallback }: FittedContextFreeConfig): Writer {
  const sounds = new Map<string, Choice>();
  for (const [sound, weights] of Object.entries(table.sounds)) sounds.set(sound, choiceOf(weights));
  for (const [sound, letters] of Object.entries(fallback)) {
    if (!sounds.has(sound)) sounds.set(sound, choiceOf({ [letters]: 1 }));
  }
  const sequences = new Map<string, Sequence>();
  for (const [key, { split, joint }] of Object.entries(table.sequences)) {
    const choice = choiceOf(joint);
    sequences.set(key, { joint: choice, jointShare: choice.total / (choice.total + split) });
  }
  const soundChoice = (sound: string): Choice => {
    const choice = sounds.get(sound);
    if (!choice) throw new Error(`Writer "${FITTED_CONTEXT_FREE_WRITER_ID}" has no spelling for /${sound}/.`);
    return choice;
  };

  return {
    id: FITTED_CONTEXT_FREE_WRITER_ID,
    write: ({ syllables, rand, trace }) => {
      const spelling = startFittedSpelling(syllables, trace);
      const { phones } = spelling;
      for (let i = 0; i < phones.length; i++) {
        const phone = phones[i];
        const next = phones[i + 1];
        const sequence = next && sequences.get(`${phone.soundAtSpelling} ${next.soundAtSpelling}`);
        if (sequence && rand() < sequence.jointShare) {
          // One letter group spells both sounds. The ledger gives it to the first phone and an empty unit to the second.
          const { letters, draw: drawn } = draw(sequence.joint, rand);
          spelling.append(phone, letters, drawn, next);
          i++;
          continue;
        }
        const { letters, draw: drawn } = draw(soundChoice(phone.soundAtSpelling), rand);
        spelling.append(phone, letters, drawn);
      }
      return spelling.finish();
    },
  };
}
