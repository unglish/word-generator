/**
 * Onset-conditioned joint-rime variant (#555 E3).
 *
 * Same as syllable-based `joint-rime` for onset|previous-phone (with D3
 * post-trim redraw), but the nucleus is also conditioned on the last onset
 * phone with X4 class-backoff probabilities (E2 full-ref α=64; no hard
 * observation-count distribution switch). The coda is then drawn from joint
 * rimes that begin with that nucleus. Opt-in via `rootEngine: "joint-rime-onset"`.
 */
import type { GenerationMode, Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import type { RootRepetitionPolicy } from "../../config/language.js";
import getWeightedOption from "../../utils/getWeightedOption.js";
import { prepareRootFinalCodas } from "../root-final-codas.js";
import { matchingCodaPenalty, tripleNucleusPenalty, weightMatchingCoda } from "../root-repetition.js";
import { fittedClusterAccept } from "./fitted-cluster-legality.js";
import type { RNG } from "../../utils/random.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { distributePhonemes } from "../shape-planner.js";
import type { RootEngine, VarietyRules } from "../root-engine.js";
import { traceStage } from "../trace.js";
import { registerRootEngine } from "./registry.js";
import {
  loadFittedEngineTables,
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
  resolveCluster,
} from "./fitted-common.js";

export const JOINT_RIME_ONSET_ENGINE_ID = "joint-rime-onset";

type CodaChoices = [Phoneme[], number][];
type RimesByNucleus = Map<string, CodaChoices>;

/** Resolve table outcomes once, using the active variety's inventory and mode-specific final profile. */
function prepareRimes(rules: VarietyRules, fitted: FittedEngineTables, pos: FittedPos, mode: GenerationMode) {
  const tables = rules.tables;
  const final = pos === "final" || pos === "mono";
  const profile = final && tables.config.generationWeights.codaLength.rootFinalByMode?.[mode];
  const audit = profile ? prepareRootFinalCodas(tables, profile.counts) : undefined;
  const legalCluster = fittedClusterAccept(tables, "coda", final);
  const byNucleus: RimesByNucleus = new Map();
  for (const row of pickRimeRows(fitted, pos)) {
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

export function createJointRimeOnsetEngine(rules: VarietyRules): RootEngine {
  const fitted = loadFittedEngineTables();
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
    if (!first) return true;
    const left = previous.coda.at(-1)?.sound;
    if (left) return rules.tables.config.clusterWeights?.boundary?.[left]?.[first] !== 0;
    return rules.tables.config.hiatusPolicy?.postVowelGlideMultiplier !== 0
      || (first !== "j" && first !== "w");
  }
  const bridges = rules.tables.bridgePhonemeOptions.filter(([phone]) => acceptMedialOnset([phone]));
  const preserve = rules.tables.config.rootRepetition?.preserveCodaInitials;
  const preserved = preserve && new Set(preserve);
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
            phones => acceptsAfter(syllables[i - 1], phones),
          );
          const onsetLast = onset.at(-1)?.sound ?? "#";
          let vowelRows = pickNucleusRows(fitted, pos, onsetLast, "onset-conditioned");
          const repeated = tripleNucleusPenalty({
            syllables, syllableCount: plans.length, currSyllableIndex: i, rootRepetition: input.rootRepetition,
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
            table = prepareRimes(rules, fitted, pos, input.mode);
            rimes.set(key, table);
          }
          const coda = drawCodaForNucleus(
            table, onset, nucleus, plan.codaLength,
            codaAccept(rules, onset, nucleus, isEndOfWord), input.rootRepetition, preserved, selectRand,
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

registerRootEngine(JOINT_RIME_ONSET_ENGINE_ID, createJointRimeOnsetEngine);
