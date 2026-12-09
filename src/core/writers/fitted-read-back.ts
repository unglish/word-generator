/**
 * The read-back writers (#604 W4): a pair chain writer, bigram or trigram,
 * whose spelling is read back before it is kept.
 *
 * It draws a whole root from the chain and reads it back with the
 * stress-keyed reader (`read-back.ts`). A draw whose score falls below the
 * threshold for the root's vowel count is flagged, and the writer draws
 * again, up to `READ_BACK_DRAWS` draws. It keeps the first draw that is not
 * flagged; when every draw is flagged it keeps the one that read back best,
 * the earliest on a tie. Each draw takes its numbers from `input.rand`, so
 * an unflagged first draw is the chain writer's own spelling.
 */
import { TraceCollector, type ReadBackCandidateTrace } from "../trace.js";
import { createFittedPairChainWriter, type FittedPairChainConfig } from "./fitted-pair-chain.js";
import type { FittedReadBackTable } from "./fitted-read-back-data.js";
import { createReadBackReader, readBackBucket, stressKeyedSounds } from "./read-back.js";
import type { Writer, WrittenRoot } from "./registry.js";

export const FITTED_PAIR_BIGRAM_READ_BACK_WRITER_ID = "fitted-pair-bigram-read-back";
export const FITTED_PAIR_TRIGRAM_READ_BACK_WRITER_ID = "fitted-pair-trigram-read-back";

/**
 * The most draws per root. With it, a root whose draws are each flagged half
 * the time keeps a flagged spelling one time in 256.
 */
export const READ_BACK_DRAWS = 8;

export interface FittedReadBackConfig extends FittedPairChainConfig {
  readonly readBack: FittedReadBackTable;
  /** The reader's letters for each stress-keyed sound none of its one-sound pairs spells. */
  readonly readBackFallback: Readonly<Record<string, string>>;
}

interface Draw {
  readonly root: WrittenRoot;
  readonly score: number;
  readonly trace?: TraceCollector;
  readonly candidate?: ReadBackCandidateTrace;
}

export function createFittedReadBackWriter(id: string, config: FittedReadBackConfig): Writer {
  const chain = createFittedPairChainWriter(id, config);
  const { pairs, histories, thresholds } = config.readBack;
  const reader = createReadBackReader(pairs, histories, config.readBackFallback);

  return {
    id,
    write: (input) => {
      const intended = stressKeyedSounds(input.syllables);
      const threshold = thresholds[readBackBucket(intended.tags.length)];
      const draws: Draw[] = [];
      let kept = -1;
      while (kept < 0 && draws.length < READ_BACK_DRAWS) {
        const trace = input.trace && new TraceCollector();
        const root = chain.write({ ...input, trace });
        const { score, weakest } = reader.read(root.written.clean, intended);
        const flagged = score < threshold;
        const candidate = input.trace
          ? { written: root.written.clean, score, flagged, ...(weakest && { weakest: { ...weakest, sounds: [...weakest.sounds] } }) }
          : undefined;
        draws.push({ root, score, trace, candidate });
        if (!flagged) kept = draws.length - 1;
      }
      if (kept < 0) {
        kept = 0;
        for (let k = 1; k < draws.length; k++) if (draws[k].score > draws[kept].score) kept = k;
      }
      const chosen = draws[kept];
      if (input.trace) {
        for (const selection of chosen.trace!.graphemeSelections) input.trace.recordGraphemeSelection(selection);
        input.trace.readBack = {
          maxDraws: READ_BACK_DRAWS, threshold, candidates: draws.map((draw) => draw.candidate!), kept,
        };
      }
      return chosen.root;
    },
  };
}
