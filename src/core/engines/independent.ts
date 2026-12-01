/**
 * Independent-draw control engine (#555 E3).
 *
 * Onset, nucleus and coda are each drawn by syllable position from the E2
 * fitted tables. Not the English default — opt-in via `rootEngine: "independent"`.
 */
import type { Syllable, SyllableShapePlan } from "../../types.js";
import { distributePhonemes } from "../shape-planner.js";
import type { RootEngine, VarietyRules } from "../root-engine.js";
import { registerRootEngine } from "./registry.js";
import { loadFittedEngineTables } from "./fitted-data.js";
import {
  applyBoundaryAndHiatus,
  codaAccept,
  drawCluster,
  finishLexicalRoot,
  fittedPosition,
  nucleusAccept,
  onsetAccept,
  pickCodaRows,
  pickNucleusRows,
  pickOnsetRows,
} from "./fitted-common.js";
import { traceStage } from "../trace.js";

export const INDEPENDENT_ENGINE_ID = "independent";

export function createIndependentEngine(rules: VarietyRules): RootEngine {
  const fitted = loadFittedEngineTables();
  return {
    id: INDEPENDENT_ENGINE_ID,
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
          const onset = drawCluster(
            pickOnsetRows(fitted, pos, undefined),
            onsetPool,
            selectRand,
            plan.onsetLength,
            acceptOnset,
          );
          const nucleus = drawCluster(
            pickNucleusRows(fitted, pos, undefined, "independent"),
            nucleusPool,
            selectRand,
            1,
            nucleusAccept(rules, onset),
          );
          if (nucleus.length === 0) {
            throw new Error("independent engine: empty nucleus draw");
          }
          const coda = drawCluster(
            pickCodaRows(fitted, pos),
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
        applyBoundaryAndHiatus(rules, word.syllables, input);
      });

      return finishLexicalRoot(word, plans, input, rules, INDEPENDENT_ENGINE_ID);
    },
  };
}

registerRootEngine(INDEPENDENT_ENGINE_ID, createIndependentEngine);
