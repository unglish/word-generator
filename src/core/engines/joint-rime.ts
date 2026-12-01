/**
 * Syllable-based joint-rime engine (#555 E3).
 *
 * Draws the nucleus and its following coda together from fitted *dictionary
 * syllable* rime tables, and conditions each non-initial onset on the previous
 * syllable's last phone **after** that syllable's trailing boundary trim (X1
 * D3). Named comparison arm: open syllables may pair a vowel with an empty
 * coda, then draw the next sound separately. See `vowel-neighbor` for the
 * across-boundary V+next candidate. Opt-in via `rootEngine: "joint-rime"`.
 */
import type { Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { distributePhonemes } from "../shape-planner.js";
import type { RootEngine, VarietyRules } from "../root-engine.js";
import { traceStage } from "../trace.js";
import { registerRootEngine } from "./registry.js";
import { loadFittedEngineTables, type FittedWeightedOutcome } from "./fitted-data.js";
import {
  adjustBoundaryThenAlignOnset,
  drawOutcome,
  finishLexicalRoot,
  fittedPosition,
  lastPhoneSound,
  onsetAccept,
  pickOnsetRows,
  pickRimeRows,
  resolveCluster,
  rimeAccept,
  drawCluster,
} from "./fitted-common.js";

export const JOINT_RIME_ENGINE_ID = "joint-rime";

function drawRime(
  rows: readonly FittedWeightedOutcome[],
  nucleusPool: readonly Phoneme[],
  codaPool: readonly Phoneme[],
  rand: RNG,
  codaLength: number,
  accept: (nucleus: Phoneme[], coda: Phoneme[]) => boolean,
): { nucleus: Phoneme[]; coda: Phoneme[] } {
  const lengthMatched = rows.filter((row) => {
    const segs = row.outcome === "" ? [] : row.outcome.split(" ");
    return Math.max(segs.length - 1, 0) === codaLength;
  });
  const preferred = lengthMatched.length ? lengthMatched : rows;

  for (let attempt = 0; attempt < 16; attempt++) {
    const pool = attempt < 10 ? preferred : rows;
    const outcome = drawOutcome(pool, rand);
    const parts = outcome === "" ? [] : outcome.split(" ");
    if (parts.length === 0) continue;
    const nucleus = resolveCluster(parts[0], nucleusPool);
    const coda = resolveCluster(parts.slice(1).join(" "), codaPool);
    if (nucleus?.length && coda && accept(nucleus, coda)) return { nucleus, coda };
  }
  for (const row of preferred) {
    const parts = row.outcome === "" ? [] : row.outcome.split(" ");
    if (parts.length === 0) continue;
    const nucleus = resolveCluster(parts[0], nucleusPool);
    const coda = resolveCluster(parts.slice(1).join(" "), codaPool);
    if (nucleus?.length && coda && accept(nucleus, coda)) return { nucleus, coda };
  }
  for (const row of rows) {
    const parts = row.outcome === "" ? [] : row.outcome.split(" ");
    if (parts.length === 0) continue;
    const nucleus = resolveCluster(parts[0], nucleusPool);
    const coda = resolveCluster(parts.slice(1).join(" "), codaPool);
    if (nucleus?.length && coda && accept(nucleus, coda)) return { nucleus, coda };
  }
  for (const phone of nucleusPool) {
    if (accept([phone], [])) return { nucleus: [phone], coda: [] };
  }
  throw new Error("joint-rime: no rime satisfies variety constraints.");
}

export function createJointRimeEngine(rules: VarietyRules): RootEngine {
  const fitted = loadFittedEngineTables();
  return {
    id: JOINT_RIME_ENGINE_ID,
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
          const { nucleus, coda } = drawRime(
            pickRimeRows(fitted, pos),
            nucleusPool,
            codaPool,
            selectRand,
            plan.codaLength,
            rimeAccept(rules, onset, isEndOfWord),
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

      return finishLexicalRoot(word, plans, input, rules, JOINT_RIME_ENGINE_ID);
    },
  };
}

registerRootEngine(JOINT_RIME_ENGINE_ID, createJointRimeEngine);
