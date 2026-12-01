/**
 * Onset-conditioned joint-rime variant (#555 E3).
 *
 * Same as syllable-based `joint-rime` for onset|previous-phone (with D3
 * post-trim redraw), but the nucleus is also conditioned on the last onset
 * phone with X4 class-backoff probabilities (E2 full-ref α=64; no hard
 * observation-count distribution switch). The coda is then drawn from joint
 * rimes that begin with that nucleus. Opt-in via `rootEngine: "joint-rime-onset"`.
 */
import type { Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { distributePhonemes } from "../shape-planner.js";
import type { RootEngine, VarietyRules } from "../root-engine.js";
import { traceStage } from "../trace.js";
import { registerRootEngine } from "./registry.js";
import {
  loadFittedEngineTables,
  type FittedWeightedOutcome,
} from "./fitted-data.js";
import {
  adjustBoundaryThenAlignOnset,
  codaAccept,
  drawCluster,
  drawOutcome,
  finishLexicalRoot,
  fittedPosition,
  lastPhoneSound,
  nucleusAccept,
  onsetAccept,
  pickNucleusRows,
  pickOnsetRows,
  pickRimeRows,
  resolveCluster,
} from "./fitted-common.js";

export const JOINT_RIME_ONSET_ENGINE_ID = "joint-rime-onset";

function drawCodaForNucleus(
  nucleusSound: string,
  rimeRows: readonly FittedWeightedOutcome[],
  codaPool: readonly Phoneme[],
  rand: RNG,
  codaLength: number,
  accept: (phones: Phoneme[]) => boolean,
): Phoneme[] {
  const matching = rimeRows.filter((row) => {
    const parts = row.outcome === "" ? [] : row.outcome.split(" ");
    return parts[0] === nucleusSound;
  });
  const lengthMatched = matching.filter((row) => {
    const parts = row.outcome === "" ? [] : row.outcome.split(" ");
    return Math.max(parts.length - 1, 0) === codaLength;
  });
  const pool = lengthMatched.length ? lengthMatched : matching;
  if (pool.length) {
    for (let attempt = 0; attempt < 12; attempt++) {
      const outcome = drawOutcome(pool, rand);
      const coda = resolveCluster(outcome.split(" ").slice(1).join(" "), codaPool);
      if (coda && accept(coda)) return coda;
    }
    for (const row of pool) {
      const coda = resolveCluster(row.outcome.split(" ").slice(1).join(" "), codaPool);
      if (coda && accept(coda)) return coda;
    }
  }
  // Prefer any accepting coda for this nucleus, then empty when legal.
  for (const row of matching) {
    const coda = resolveCluster(row.outcome.split(" ").slice(1).join(" "), codaPool);
    if (coda && accept(coda)) return coda;
  }
  if (accept([])) return [];
  throw new Error("joint-rime-onset: no coda satisfies variety constraints.");
}

export function createJointRimeOnsetEngine(rules: VarietyRules): RootEngine {
  const fitted = loadFittedEngineTables();
  return {
    id: JOINT_RIME_ONSET_ENGINE_ID,
    planShape(targets, rand) {
      return distributePhonemes(
        rules.tables,
        targets.phonemes,
        targets.syllables,
        rand,
        targets.edges,
      );
    },
    buildRoot(plans, input) {
      const t = input.trace;
      const word = {
        syllables: [] as Syllable[],
        pronunciation: "",
        written: { clean: "", hyphenated: "" },
      };
      const onsetPool = rules.tables.positionPhonemes.onset;
      const nucleusPool = rules.tables.positionPhonemes.nucleus;
      const codaPool = rules.tables.positionPhonemes.coda;
      const acceptOnset = onsetAccept(rules);

      traceStage(t, "engineDraws", word, () => {
        const selectRand = input.streams("select_segments");
        const syllables: Syllable[] = new Array(plans.length);
        for (let i = 0; i < plans.length; i++) {
          const plan = plans[i] as SyllableShapePlan;
          const pos = fittedPosition(i, plans.length);
          const isEndOfWord = i === plans.length - 1;
          const prevPhone = i > 0 ? lastPhoneSound(syllables[i - 1]!) : undefined;
          const onset = drawCluster(
            pickOnsetRows(fitted, pos, prevPhone),
            onsetPool,
            selectRand,
            plan.onsetLength,
            acceptOnset,
          );
          const onsetLast = onset.at(-1)?.sound ?? "#";
          const nucleus = drawCluster(
            pickNucleusRows(fitted, pos, onsetLast, "onset-conditioned"),
            nucleusPool,
            selectRand,
            1,
            nucleusAccept(rules, onset),
          );
          if (nucleus.length === 0) {
            throw new Error("joint-rime-onset: empty nucleus");
          }
          const coda = drawCodaForNucleus(
            nucleus[0].sound,
            pickRimeRows(fitted, pos),
            codaPool,
            selectRand,
            plan.codaLength,
            codaAccept(rules, onset, nucleus, isEndOfWord),
          );
          syllables[i] = { onset, nucleus, coda };
        }
        word.syllables = syllables;
      });

      traceStage(t, "generateSyllables", word, () => {
        const selectRand = input.streams("select_segments");
        const syllables = word.syllables;
        for (let i = 1; i < syllables.length; i++) {
          const pos = fittedPosition(i, plans.length);
          const plan = plans[i] as SyllableShapePlan;
          adjustBoundaryThenAlignOnset(
            rules,
            syllables[i - 1]!,
            syllables[i]!,
            input,
            i,
            fitted,
            pos,
            onsetPool,
            plan.onsetLength,
            selectRand,
            i === plans.length - 1,
          );
        }
        if (syllables.length > 1) {
          repairVowelHiatus(
            rules.tables.bridgePhonemeOptions,
            syllables,
            input.streams("repair_vowel_hiatus"),
            t,
          );
        }
        word.syllables = syllables;
      });

      return finishLexicalRoot(word, plans, input, rules, JOINT_RIME_ONSET_ENGINE_ID);
    },
  };
}

registerRootEngine(JOINT_RIME_ONSET_ENGINE_ID, createJointRimeOnsetEngine);
