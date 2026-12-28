/**
 * Onset-conditioned joint-rime variant (#555 E3).
 *
 * Single onsets in unstressed final syllables use the previous phone and planned
 * coda length on both the initial draw and the post-trim redraw. The nucleus uses the last onset
 * phone with X4 class-backoff probabilities (E2 full-ref α=64; no hard
 * observation-count distribution switch). The coda is then drawn from joint
 * rimes that begin with that nucleus. Roots of three or more syllables usually
 * draw everything from the last vowel but one as a single ending instead
 * (`root-endings.ts`). This is the default English root engine.
 */
import { JOINT_RIME_ONSET_ENGINE_ID } from "../../config/builtin-ids.js";
import type { MedialOnsetAlternation } from "../../config/language.js";
import { matchesCoda, validateJunction } from "../junction.js";
import type { Phoneme, Syllable, SyllableShapePlan } from "../../types.js";
import type { RNG } from "../../utils/random.js";
import { isOnsetAllowedAfter } from "../rime-compatibility.js";
import { matchingCodaPenalty, tripleNucleusPenalty } from "../root-repetition.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import {
  distributePhonemes,
  sampleRootFinalCodaLength,
  sampleRootInitialOnsetLength,
  sampleVowelPairs,
  type RootEdgePolicy,
} from "../shape-planner.js";
import type { RootSection } from "../config-sections.js";
import {
  rootRules,
  type SyllableRootEngine,
  type RootPhonology,
} from "../root-engine.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import type { BoundaryDropPolicy } from "../segment-boundaries.js";
import { traceStage, type TraceCollector } from "../trace.js";
import { closureOf, codaLengthIndex, STRESS_LEVEL_LETTERS } from "../fitted-stress-data.js";
import type { FittedStressLetter, RootLengthClass } from "./fitted-data.js";
import {
  adjustBoundaryThenAlignOnset,
  prepareRimes,
  rimeAccept,
  type FittedEdgeConfig,
  createNucleusSampler,
  finishLexicalRoot,
  fittedPosition,
  lastPhoneSound,
  fittedClusterAllowed,
  pickOnsetRows,
  type FittedRules,
} from "./fitted-common.js";
import { createClusterSampler } from "./fitted-sampling.js";
import { createFinalRimes } from "./final-rimes.js";
import { createEndingSampler, type RootEnding } from "./root-endings.js";
import { planFittedStress, type PlannedStress } from "../fitted-stress.js";

/**
 * The joint-rime-onset root engine's own settings. Legality, stress and the
 * inventory that defines the model's onset classes come from the shared
 * {@link RootPhonology}.
 */
export interface JointRimeOnsetConfig extends FittedEdgeConfig, Pick<RootSection, "edges" | "vowelPairs"> {
  /** Chances of dropping a coda consonant at a syllable boundary. */
  boundaryDrops: BoundaryDropPolicy;
  medialCodaDrops?: FittedRules["medialCodaDrops"];
  medialOnsetAlternations?: readonly MedialOnsetAlternation[];
}

const levelLetter = (planned: PlannedStress, index: number) =>
  STRESS_LEVEL_LETTERS[planned.levels[index]!] as FittedStressLetter;

function matchesAlternation(rule: MedialOnsetAlternation, left: Phoneme[], right: Syllable): boolean {
  return right.onset[0].sound === rule.source && matchesCoda(left, rule.coda)
    && rule.rimes.some(([vowel, ...tail]) =>
      vowel === right.nucleus[0].sound && matchesCoda(right.coda, tail));
}

/** Wait for the repaired root rime. Raw draws and their coda trimming stay unchanged. */
function prepareMedialOnsets(
  medialOnsetAlternations: readonly MedialOnsetAlternation[] | undefined,
  rules: FittedRules,
  acceptMedialOnset: (phones: readonly Phoneme[]) => boolean,
) {
  if (!medialOnsetAlternations?.length) return;
  const junction = { ...rules.tables, medialOnsetAlternations };
  const alternations = medialOnsetAlternations.flatMap(rule => {
    const target = rules.tables.positionPhonemes.onset.find(p => p.sound === rule.target);
    if (!target || !acceptMedialOnset([target])) return [];
    if (rules.tables.bannedSet?.has(`${rule.coda.at(-1)}|${target.sound}`)) return [];
    return [{ rule, target }];
  });

  return (syllables: Syllable[], trace?: TraceCollector) => {
    for (let i = 1; i < syllables.length; i++) {
      const left = syllables[i - 1].coda;
      const right = syllables[i];
      if (!left.length || right.onset.length !== 1 || right.nucleus.length !== 1) continue;
      for (const { rule, target } of alternations) {
        if (!matchesAlternation(rule, left, right)) continue;
        const onset = [target];
        if (!validateJunction(left, onset, junction)) continue;
        if (!rimeAccept(rules, onset, i === syllables.length - 1)(right.nucleus, right.coda)) continue;
        traceStage(trace, "alternateMedialOnset", { syllables }, () => {
          right.onset = onset;
          trace?.recordRepair("alternateMedialOnset", rule.source, rule.target, `root syllable ${i}`);
        });
        break;
      }
    }
  };
}

/** Build a joint-rime-onset root engine from its config and the shared phonology. */
export function createJointRimeOnsetEngine(config: JointRimeOnsetConfig, phonology: RootPhonology): SyllableRootEngine {
  const rules: FittedRules = {
    ...rootRules(config, phonology),
    boundaryDrops: config.boundaryDrops,
    medialCodaDrops: config.medialCodaDrops,
  };
  const fitted = config.model;
  const sampleOnset = createClusterSampler(rules.tables.positionPhonemes.onset);
  const sampleNucleus = createNucleusSampler(fitted, rules);
  const fittedStress = rules.stress.fitted;
  const sampleWeakFinal = fittedStress?.unstressedFinalOnsets.size
    ? createClusterSampler(rules.tables.positionPhonemes.onset, fittedStress.unstressedFinalOnsets)
    : sampleOnset;
  const planner = { shape: config.shape, limits: rules.tables };
  const edgePolicy: RootEdgePolicy = {
    maxOnsetLength: rules.tables.maxOnsetLength,
    maxCodaLength: rules.tables.maxCodaLength,
    rootInitial: config.edges.initial,
    rootFinal: config.edges.final,
    planGuardProbability: config.shape.planGuardProbability,
    vowelPairs: config.vowelPairs,
  };
  const finalRimesFor = createFinalRimes(fitted);
  const rimeTables = new Array<ReturnType<typeof prepareRimes> | undefined>(16 * 4);
  const posIds = { mono: 0, init: 1, medial: 2, final: 3 } as const;
  const stressIds: Record<FittedStressLetter, number> = { P: 1, S: 2, U: 3 };
  /** Slot 0 holds the pooled rows: one-syllable roots, earlier syllables, and models without per-length counts. */
  const lengthIds: Record<RootLengthClass, number> = { "2": 1, "3": 2, "4+": 3 };
  const soundIds = new Map<string, number>([["#", 0]]);
  for (const sound of rules.tables.phonemeBySound.keys()) {
    if (!soundIds.has(sound)) soundIds.set(sound, soundIds.size);
  }
  const prevStride = soundIds.size;
  const posList = ["mono", "init", "medial", "final"] as const;
  const onsetRowsByPosPrev = new Array<ReturnType<typeof pickOnsetRows> | undefined>(4 * prevStride);
  const finalOnsetConditional = new Uint8Array(prevStride);
  const finalOnsetContexts = new Array<ReturnType<NonNullable<typeof fittedStress>["finalOnsetsByContext"]["get"]>>(prevStride);
  for (let pi = 0; pi < posList.length; pi++) {
    const pos = posList[pi];
    for (const [sound, id] of soundIds) {
      const rows = pickOnsetRows(fitted, pos, sound);
      onsetRowsByPosPrev[pi * prevStride + id] = rows;
      if (pos === "final") {
        if (fitted.onsetByPrev[`final|${sound}`] === rows) finalOnsetConditional[id] = 1;
        finalOnsetContexts[id] = fittedStress?.finalOnsetsByContext.get(sound);
      }
    }
  }
  const onsetRowsByPos = [
    pickOnsetRows(fitted, "mono", undefined),
    pickOnsetRows(fitted, "init", undefined),
    pickOnsetRows(fitted, "medial", undefined),
    pickOnsetRows(fitted, "final", undefined),
  ] as const;
  const acceptInitialOnset = fittedClusterAllowed(rules, "onset", true);
  const acceptMedialOnset = fittedClusterAllowed(rules, "onset", false);
  const alternateOnsets = prepareMedialOnsets(config.medialOnsetAlternations, rules, acceptMedialOnset);
  function acceptsAfter(previous: Syllable | undefined, phones: readonly Phoneme[]): boolean {
    if (!isOnsetAllowedAfter(phones, previous?.nucleus.at(-1)?.sound, previous?.coda ?? [], rules.nucleusRepair.rimes.onsetRime)) return false;
    if (!previous) return acceptInitialOnset(phones);
    if (!acceptMedialOnset(phones)) return false;
    const first = phones[0];
    if (!first || previous.coda.length) return true;
    return config.glideAfterOpenSyllable || first.mannerOfArticulation !== "glide";
  }
  const drawEnding = createEndingSampler(config, rules, acceptsAfter);
  /** Whether the repetition policy would make any sound of this ending less likely. */
  function repeats(syllables: readonly Syllable[], syllableCount: number): boolean {
    const { rootRepetition } = rules;
    return [syllableCount - 2, syllableCount - 1].some(index => {
      const { onset, nucleus, coda } = syllables[index];
      const vowel = tripleNucleusPenalty({ syllables, syllableCount, currSyllableIndex: index, rootRepetition });
      const start = matchingCodaPenalty(rootRepetition, onset);
      return (vowel && vowel.sound === nucleus[0]?.sound) || (start && start.sound === coda[0]?.sound);
    });
  }
  const bridges = resolveWeightedPhonemes(config.hiatusBridges, rules.tables.phonemeBySound)
    .filter(([phone]) => acceptMedialOnset([phone]));
  return {
    id: JOINT_RIME_ONSET_ENGINE_ID,
    sampleEdges({ phonemes, syllables }, rand) {
      const finalCodaLength = sampleRootFinalCodaLength(edgePolicy, phonemes, syllables, rand);
      const lengths = {
        finalCodaLength,
        initialOnsetLength: sampleRootInitialOnsetLength(edgePolicy, phonemes, syllables, finalCodaLength, rand),
      };
      return { ...lengths, vowelPairs: sampleVowelPairs(edgePolicy, phonemes, syllables, lengths, rand) };
    },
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
      // Fitted stress is drawn from the shape plan before any sound, so each nucleus is drawn for its level.
      const planned = fittedStress && plans.length > 1
        ? planFittedStress(fittedStress, plans.map((plan, i) => closureOf(plan.codaLength, plans[i + 1]?.onsetLength)),
          input.streams("assign_stress"))
        : undefined;
      const weakFinal = planned?.pattern.endsWith("U");
      function drawOnset(
        i: number, previous: string | undefined, rand: RNG, accept: (phones: readonly Phoneme[]) => boolean,
      ): Phoneme[] {
        const pos = fittedPosition(i, plans.length);
        const posIdx = posIds[pos];
        const prevId = previous !== undefined ? soundIds.get(previous) : undefined;
        const rows = previous === undefined
          ? onsetRowsByPos[posIdx]
          : prevId !== undefined
            ? onsetRowsByPosPrev[posIdx * prevStride + prevId]!
            : pickOnsetRows(fitted, pos, previous);
        const length = plans[i].onsetLength;
        if (!weakFinal || pos !== "final" || length !== 1) return sampleOnset(rows, rand, length, accept);
        const counts = previous
          ? (prevId !== undefined
            ? (finalOnsetConditional[prevId] ? finalOnsetContexts[prevId]?.[codaLengthIndex(plans[i].codaLength)] : undefined)
            : (fitted.onsetByPrev[`final|${previous}`] === rows
              ? fittedStress?.finalOnsetsByContext.get(previous)?.[codaLengthIndex(plans[i].codaLength)]
              : undefined))
          : undefined;
        return sampleWeakFinal(rows, rand, length, accept, counts);
      }
      traceStage(t, "engineDraws", word, () => {
        const selectRand = input.streams("select_segments");
        const rootRepetition = rules.rootRepetition;
        const syllables: Syllable[] = new Array(plans.length);
        const rootFinalRimes = finalRimesFor(plans.length);
        for (let i = 0; i < plans.length; i++) {
          const plan = plans[i] as SyllableShapePlan;
          const pos = fittedPosition(i, plans.length);
          const prevPhone = i > 0 ? lastPhoneSound(syllables[i - 1]!) : undefined;
          const onset = drawOnset(i, prevPhone, selectRand, phones => acceptsAfter(syllables[i - 1], phones));
          const ending: RootEnding | undefined = planned && i > 0 && i === plans.length - 2
            ? drawEnding?.(plans, [levelLetter(planned, i), levelLetter(planned, i + 1)], onset, selectRand)
            : undefined;
          if (ending) {
            const { last } = ending;
            syllables[i] = { onset, nucleus: [...ending.nucleus], coda: [...ending.coda] };
            syllables[i + 1] = { onset: [...last.onset], nucleus: [...last.nucleus], coda: [...last.coda] };
            if (!repeats(syllables, plans.length)) {
              t?.recordStructural({
                event: "rootEnding", syllableIndex: i,
                ending: [ending.nucleus, ending.coda, last.onset, last.nucleus, last.coda]
                  .map(phones => phones.map(phone => phone.sound).join(" ")).join("/"),
              });
              break;
            }
          }
          const repeated = tripleNucleusPenalty({
            syllables, syllableCount: plans.length, currSyllableIndex: i, rootRepetition,
          });
          const finalRimes = pos === "final" ? rootFinalRimes : undefined;
          const previousVowel = i > 0 && !onset.length && !syllables[i - 1].coda.length ? prevPhone : undefined;
          const nucleus = sampleNucleus(
            pos, onset, selectRand, repeated, planned?.nucleusWeights[i], plan.codaLength, finalRimes, previousVowel,
          );
          if (nucleus.length === 0) {
            throw new Error("joint-rime-onset: empty nucleus");
          }
          const stressLetter: FittedStressLetter | undefined = plans.length === 1
            ? "P"
            : planned
              ? levelLetter(planned, i)
              : undefined;
          const rimeSlot = (finalRimes ? 16 * lengthIds[finalRimes.length] : 0)
            + posIds[pos] * 4 + (stressLetter ? stressIds[stressLetter] : 0);
          let table = rimeTables[rimeSlot];
          if (!table) {
            table = prepareRimes(rules, finalRimes ? { ...config, model: finalRimes.model } : config, pos, stressLetter);
            rimeTables[rimeSlot] = table;
          }
          const coda = table.draw(onset, nucleus, plan.codaLength, selectRand);
          syllables[i] = { onset, nucleus, coda };
        }
        word.syllables = syllables;
      });

      traceStage(t, "generateSyllables", word, () => {
        const selectRand = input.streams("select_segments");
        const syllables = word.syllables;
        for (let i = 1; i < syllables.length; i++) {
          adjustBoundaryThenAlignOnset(
            rules,
            syllables[i - 1]!,
            syllables[i]!,
            input,
            i,
            (previous, accept) => drawOnset(i, previous, selectRand, accept),
            i === plans.length - 1,
            phones => acceptsAfter(syllables[i - 1], phones),
          );
        }
        if (syllables.length > 1) {
          repairVowelHiatus(
            bridges,
            rules,
            syllables,
            input.targets.edges.vowelPairs ?? [],
            input.streams("repair_vowel_hiatus"),
            t,
          );
        }
        word.syllables = syllables;
      });

      finishLexicalRoot(word, plans, input, rules, JOINT_RIME_ONSET_ENGINE_ID, planned);
      alternateOnsets?.(word.syllables, t);
      return word.syllables;
    },
  };
}

