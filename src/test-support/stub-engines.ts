/**
 * Stub root engines for the S2 seam (#555 / X1 step 5).
 *
 * Not production engines: `joint-rime` uses uniform placeholders; `mora` only
 * records what a mora engine would need. Import this module to register them.
 */
import type { Phoneme, Syllable, SyllableShapePlan } from "../types.js";
import { adjustBoundary, repairVowelHiatus } from "../core/segment-boundaries.js";
import {
  repairClusters,
  repairClusterShape,
  repairFinalCoda,
  repairHAfterBackVowel,
} from "../core/repair.js";
import { applyStress } from "../core/pronounce.js";
import { clearBannedSecondaryStress } from "../core/stress-repair.js";
import {
  alternateUnstressedRootNuclei,
  repairRootNuclei,
  repairStressedNuclei,
} from "../core/nucleus-repair.js";
import {
  engineWordContext,
  type RepairId,
  type RootBuildInput,
  type RootEngine,
  type VarietyRules,
} from "../core/root-engine.js";
import { registerRootEngine } from "../core/engines/registry.js";
import { distributePhonemes } from "../core/shape-planner.js";
import { noDraws } from "../core/stage-streams.js";
import { traceStage } from "../core/trace.js";
import getWeightedOption from "../utils/getWeightedOption.js";
import type { RNG } from "../utils/random.js";

function runRepair(
  id: RepairId,
  syllables: Syllable[],
  rules: VarietyRules,
  trace: RootBuildInput["trace"],
): void {
  const tables = rules.tables;
  switch (id) {
  case "repairClusters":
    if (tables.bannedSet) {
      repairClusters(syllables, tables.bannedSet, tables.clusterRepair!, trace);
    }
    return;
  case "repairFinalCoda":
    if (tables.allowedFinalSet) repairFinalCoda(syllables, tables.allowedFinalSet, trace);
    return;
  case "repairClusterShape":
    if (
      tables.clusterLimits ||
      tables.config.codaConstraints?.voicingAgreement ||
      tables.config.codaConstraints?.homorganicNasalStop
    ) {
      repairClusterShape(
        syllables,
        {
          clusterLimits: tables.clusterLimits,
          sonorityConstraints: tables.sonorityConstraints,
          codaConstraints: tables.config.codaConstraints,
          sonorityBySound: tables.sonorityBySound,
          codaAppendantSet: tables.codaAppendantSet,
          sonorityExemptSet: tables.sonorityExemptSet,
        },
        trace,
      );
    }
    return;
  case "repairHAfterBackVowel":
    repairHAfterBackVowel(syllables, trace);
    return;
  default: {
    const _exhaustive: never = id;
    void _exhaustive;
  }
  }
}

function pickUniform(options: Phoneme[], rand: RNG): Phoneme {
  if (options.length === 0) throw new Error("joint-rime stub: empty inventory");
  return getWeightedOption(
    options.map((phoneme) => [phoneme, 1] as [Phoneme, number]),
    rand,
  );
}

/**
 * Joint-rime stub with uniform placeholder tables. Calls the shared boundary
 * and hiatus helpers, then the variety's repair list and stress path.
 */
export function createJointRimeStub(rules: VarietyRules): RootEngine {
  return {
    id: "joint-rime",
    planShape(targets, rand) {
      return distributePhonemes(rules.tables, targets.phonemes, targets.syllables, rand, targets.edges);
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

      traceStage(t, "generateSyllables", word, () => {
        const syllables: Syllable[] = new Array(plans.length);
        const selectRand = input.streams("select_segments");
        for (let i = 0; i < plans.length; i++) {
          const plan = plans[i];
          const onset: Phoneme[] = [];
          for (let n = 0; n < plan.onsetLength; n++) onset.push(pickUniform(onsetPool, selectRand));
          const nucleus = [pickUniform(nucleusPool, selectRand)];
          const coda: Phoneme[] = [];
          for (let n = 0; n < plan.codaLength; n++) coda.push(pickUniform(codaPool, selectRand));
          const syllable: Syllable = { onset, nucleus, coda };
          if (i > 0) {
            adjustBoundary(
              rules.tables,
              syllables[i - 1],
              syllable,
              input.streams("adjust_boundary"),
              i,
              t,
            );
          }
          syllables[i] = syllable;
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

      for (const repairId of rules.repairs) {
        traceStage(t, repairId, word, () => runRepair(repairId, word.syllables, rules, t));
      }

      const context = engineWordContext(
        word.syllables,
        input,
        plans,
        noDraws("joint-rime stub drew outside stress stages."),
      );
      context.word = word;
      context.rand = input.streams("assign_stress");
      traceStage(t, "applyStress", word, () => applyStress(context, rules.stress));
      context.rand = input.streams("post_stress_repair");
      traceStage(t, "repairStressedNuclei", word, () =>
        repairStressedNuclei(context, rules.nucleusRepair),
      );
      traceStage(t, "repairNucleusWordPositions", word, () => {
        repairRootNuclei(context, rules.nucleusRepair);
        clearBannedSecondaryStress(context, rules.stress.nucleus);
      });
      const alternations = rules.tables.config.unstressedRootNuclei;
      if (alternations?.mode === input.mode && word.syllables.length > 1) {
        traceStage(t, "alternateUnstressedRootNuclei", word, () =>
          alternateUnstressedRootNuclei(context, rules.nucleusRepair, alternations, input.affixes),
        );
      }
      return word.syllables;
    },
  };
}

/** Gaps a mora engine would need before G6 can express Japanese-like roots. */
export const MORA_ENGINE_GAPS = [
  "mora plans (plan type is still SyllableShapePlan)",
  "geminates across syllables",
  "pitch accent (Syllable.stress is only ˈ/ˌ)",
] as const;

/**
 * Mora stub: throws with the G6 gap list. Compile-checks the RootEngine shape.
 */
export function createMoraStub(_rules: VarietyRules): RootEngine {
  return {
    id: "mora",
    planShape(_targets, _rand): readonly SyllableShapePlan[] {
      throw new Error(`mora engine cannot express: ${MORA_ENGINE_GAPS.join("; ")}`);
    },
    buildRoot(_plans, _input): Syllable[] {
      throw new Error(`mora engine cannot express: ${MORA_ENGINE_GAPS.join("; ")}`);
    },
  };
}

registerRootEngine("joint-rime", createJointRimeStub);
registerRootEngine("mora", createMoraStub);
