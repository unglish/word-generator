/**
 * Onset-conditioned joint-rime variant (#555 E3).
 *
 * Same as syllable-based `joint-rime` for onset|previous-phone (with D3
 * post-trim redraw), but the nucleus is also conditioned on the last onset
 * phone with X4 class-backoff probabilities (E2 full-ref α=64; no hard
 * observation-count distribution switch). The coda is then drawn from joint
 * rimes that begin with that nucleus. This is the default English root engine.
 */
import type { GenerationMode, Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import type { RootRepetitionPolicy } from "../../config/language.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import { prepareRootFinalCodas } from "../root-final-codas.js";
import { matchingCodaPenalty, tripleNucleusPenalty, weightMatchingCoda } from "../root-repetition.js";
import { fittedClusterAccept } from "./fitted-cluster-legality.js";
import type { RNG } from "../../utils/random.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { distributePhonemes, type RootShapeWeights } from "../shape-planner.js";
import {
  buildRootRules,
  repetitionForMode,
  type RootEngine,
  type RootRulesConfig,
} from "../root-engine.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import { validateBoundaryDrops, type BoundaryDropPolicy } from "../segment-boundaries.js";
import { traceStage } from "../trace.js";
import {
  rimeTablePos,
  type FittedEngineTables,
  type FittedPos,
} from "./fitted-data.js";
import {
  adjustBoundaryThenAlignOnset,
  codaAccept,
  drawCluster,
  finishLexicalRoot,
  fittedPosition,
  lastPhoneSound,
  nucleusAccept,
  onsetAccept,
  pickNucleusRows,
  pickOnsetRows,
  pickRimeRows,
  phonemeClassMap,
  resolveCluster,
  type FittedRules,
} from "./fitted-common.js";

export const JOINT_RIME_ONSET_ENGINE_ID = "joint-rime-onset";

/** Complete config for the joint-rime-onset root engine. */
export interface JointRimeOnsetConfig extends RootRulesConfig {
  /** Name of this config. Metadata only. */
  readonly name: string;
  /** Fitted onset, onset→nucleus and joint-rime distributions. */
  model: FittedEngineTables;
  /** Inventory whose features define the model's onset classes for nucleus backoff. */
  onsetClassInventory: readonly Phoneme[];
  /** Weights for the shared shape planner. */
  shape: RootShapeWeights;
  /**
   * Audited root-final coda counts by mode, keyed by comma-joined sounds.
   * A mode with counts draws final codas from them instead of checking each
   * fitted rime against the cluster limits.
   */
  rootFinalCodas?: Partial<Record<GenerationMode, Readonly<Record<string, number>>>>;
  /** Chances of dropping a coda consonant at a syllable boundary. */
  boundaryDrops: BoundaryDropPolicy;
  /** Whether /j/ or /w/ may open a syllable after an open syllable. */
  glideAfterOpenSyllable: boolean;
  /** Onsets that may bridge a vowel hiatus, with weights. */
  hiatusBridges: readonly (readonly [string, number])[];
}

type CodaChoices = [Phoneme[], number][];
type RimesByNucleus = Map<string, CodaChoices>;

/** Resolve table outcomes once, using the configured inventory and mode-specific final codas. */
function prepareRimes(
  rules: FittedRules,
  config: JointRimeOnsetConfig,
  pos: FittedPos,
  mode: GenerationMode,
) {
  const tables = rules.tables;
  const final = pos === "final" || pos === "mono";
  const counts = final && config.rootFinalCodas?.[mode];
  const audit = counts ? prepareRootFinalCodas(tables, counts) : undefined;
  const legalCluster = fittedClusterAccept(tables, "coda", final);
  const byNucleus: RimesByNucleus = new Map();
  for (const row of pickRimeRows(config.model, pos)) {
    const [nucleus, ...tail] = row.outcome.split(" ");
    const coda = tail.length && audit
      ? audit.get(nucleus)?.get(tail.length)
        ?.find(([listed]) => listed.every((phone, i) => phone.sound === tail[i]))?.[0]
      : resolveCluster(tail.join(" "), tables.positionPhonemes.coda);
    if (!coda || (!audit && !legalCluster(coda))) continue;
    const entries = byNucleus.get(nucleus) ?? [];
    entries.push([coda, row.weight]);
    byNucleus.set(nucleus, entries);
  }
  return { byNucleus, audit };
}

function drawCodaForNucleus(
  rimes: ReturnType<typeof prepareRimes>,
  onset: Phoneme[],
  nucleus: Phoneme[],
  length: number,
  accept: (coda: Phoneme[]) => boolean,
  repetition: RootRepetitionPolicy | undefined,
  preserved: ReadonlySet<string> | undefined,
  rand: RNG,
): Phoneme[] {
  const vowel = nucleus[0].sound;
  const fitted = rimes.byNucleus.get(vowel) ?? [];
  let choices = fitted.filter(([coda]) => coda.length === length && accept(coda));
  if (!choices.length && length === 0 && accept([])) return [];
  if (!choices.length && rimes.audit) {
    // A custom corpus can license codas absent from the fitted training table.
    const listed = rimes.audit.get(vowel);
    choices = (listed?.get(length) ?? listed?.get(1) ?? []).filter(([coda]) => accept(coda));
  }
  if (!choices.length) choices = fitted.filter(([coda]) => accept(coda));
  if (!choices.length) {
    if (accept([])) return [];
    throw new Error("joint-rime-onset: no coda satisfies variety constraints.");
  }
  const penalty = matchingCodaPenalty(repetition, onset);
  if (penalty) choices = weightMatchingCoda(choices, coda => coda[0]?.sound ?? "", penalty, preserved);
  return getWeightedOption(choices, rand).slice();
}

/** Build a joint-rime-onset root engine from its config. */
export function createJointRimeOnsetEngine(config: JointRimeOnsetConfig): RootEngine {
  validateBoundaryDrops(config.boundaryDrops, "boundaryDrops");
  const rules: FittedRules = { ...buildRootRules(config), boundaryDrops: config.boundaryDrops };
  const fitted = config.model;
  const classes = phonemeClassMap(config.onsetClassInventory);
  const planner = {
    shape: config.shape,
    clusterLimits: rules.tables.clusterLimits,
    maxOnsetLength: rules.tables.maxOnsetLength,
    maxCodaLength: rules.tables.maxCodaLength,
  };
  const rimes = new Map<string, ReturnType<typeof prepareRimes>>();
  const hardOnset = onsetAccept(rules);
  const initialOnset = fittedClusterAccept(rules.tables, "onset", true);
  const medialOnset = fittedClusterAccept(rules.tables, "onset", false);
  const acceptInitialOnset = (phones: Phoneme[]) => hardOnset(phones) && initialOnset(phones);
  const acceptMedialOnset = (phones: Phoneme[]) => hardOnset(phones) && medialOnset(phones);
  function acceptsAfter(previous: Syllable | undefined, phones: Phoneme[]): boolean {
    if (!previous) return acceptInitialOnset(phones);
    if (!acceptMedialOnset(phones)) return false;
    const first = phones[0]?.sound;
    if (!first || previous.coda.length) return true;
    return config.glideAfterOpenSyllable || (first !== "j" && first !== "w");
  }
  const bridges = resolveWeightedPhonemes(config.hiatusBridges, config.phonotactics.phonemes, "hiatusBridges")
    .filter(([phone]) => acceptMedialOnset([phone]));
  const preserve = config.rootRepetition?.preserveCodaInitials;
  const preserved = preserve && new Set(preserve);
  return {
    id: JOINT_RIME_ONSET_ENGINE_ID,
    name: config.name,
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

