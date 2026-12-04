/**
 * Onset-conditioned joint-rime variant (#555 E3).
 *
 * Same as syllable-based `joint-rime` for onset|previous-phone (with D3
 * post-trim redraw), but the nucleus is also conditioned on the last onset
 * phone with X4 class-backoff probabilities (E2 full-ref α=64; no hard
 * observation-count distribution switch). The coda is then drawn from joint
 * rimes that begin with that nucleus. This is the default English root engine.
 */
import type { Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import { tripleNucleusPenalty } from "../root-repetition.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { distributePhonemes } from "../shape-planner.js";
import {
  repetitionForMode,
  rootRules,
  type SyllableRootEngine,
  type RootPhonology,
} from "../root-engine.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import type { BoundaryDropPolicy } from "../segment-boundaries.js";
import { traceStage } from "../trace.js";
import { rimeTablePos } from "./fitted-data.js";
import {
  adjustBoundaryThenAlignOnset,
  codaAccept,
  prepareRimes,
  drawCodaForNucleus,
  type FittedEdgeConfig,
  drawCluster,
  finishLexicalRoot,
  fittedPosition,
  lastPhoneSound,
  nucleusAccept,
  fittedClusterAllowed,
  pickNucleusRows,
  pickOnsetRows,
  type FittedRules,
} from "./fitted-common.js";

export const JOINT_RIME_ONSET_ENGINE_ID = "joint-rime-onset";

/**
 * The joint-rime-onset root engine's own settings. Legality, stress and the
 * inventory that defines the model's onset classes come from the shared
 * {@link RootPhonology}.
 */
export interface JointRimeOnsetConfig extends FittedEdgeConfig {
  /** Chances of dropping a coda consonant at a syllable boundary. */
  boundaryDrops: BoundaryDropPolicy;
}

/** Build a joint-rime-onset root engine from its config and the shared phonology. */
export function createJointRimeOnsetEngine(config: JointRimeOnsetConfig, phonology: RootPhonology): SyllableRootEngine {
  const rules: FittedRules = { ...rootRules(config, phonology), boundaryDrops: config.boundaryDrops };
  const fitted = config.model;
  const classes = rules.tables.phonemeBySound;
  const planner = { shape: config.shape, limits: rules.tables };
  const rimes = new Map<string, ReturnType<typeof prepareRimes>>();
  const acceptInitialOnset = fittedClusterAllowed(rules, "onset", true);
  const acceptMedialOnset = fittedClusterAllowed(rules, "onset", false);
  function acceptsAfter(previous: Syllable | undefined, phones: Phoneme[]): boolean {
    if (!previous) return acceptInitialOnset(phones);
    if (!acceptMedialOnset(phones)) return false;
    const first = phones[0]?.sound;
    if (!first || previous.coda.length) return true;
    return config.glideAfterOpenSyllable || (first !== "j" && first !== "w");
  }
  const bridges = resolveWeightedPhonemes(config.hiatusBridges, rules.tables.phonemeBySound)
    .filter(([phone]) => acceptMedialOnset([phone]));
  const preserve = config.rootRepetition?.preserveCodaInitials;
  const preserved = preserve && new Set(preserve);
  return {
    id: JOINT_RIME_ONSET_ENGINE_ID,
    planShape(targets, rand) {
      return distributePhonemes(
        planner,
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

      traceStage(t, "engineDraws", word, () => {
        const selectRand = input.streams("select_segments");
        const rootRepetition = repetitionForMode(rules.rootRepetition, input.mode);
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
            phones => acceptsAfter(syllables[i - 1], phones),
          );
          const onsetLast = onset.at(-1)?.sound ?? "#";
          let vowelRows = pickNucleusRows(fitted, pos, onsetLast, classes);
          const repeated = tripleNucleusPenalty({
            syllables, syllableCount: plans.length, currSyllableIndex: i, rootRepetition,
          });
          if (repeated) vowelRows = vowelRows.map(row => row.outcome === repeated.sound
            ? { ...row, weight: row.weight * repeated.multiplier } : row);
          const nucleus = drawCluster(
            vowelRows,
            nucleusPool,
            selectRand,
            1,
            nucleusAccept(rules, onset),
          );
          if (nucleus.length === 0) {
            throw new Error("joint-rime-onset: empty nucleus");
          }
          const key = input.mode + "/" + rimeTablePos(pos);
          let table = rimes.get(key);
          if (!table) {
            table = prepareRimes(rules, config, pos, input.mode);
            rimes.set(key, table);
          }
          const coda = drawCodaForNucleus(
            table, onset, nucleus, plan.codaLength,
            codaAccept(rules, onset, nucleus, isEndOfWord), rootRepetition, preserved, selectRand,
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
            phones => acceptsAfter(syllables[i - 1], phones),
          );
        }
        if (syllables.length > 1) {
          repairVowelHiatus(
            bridges,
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

