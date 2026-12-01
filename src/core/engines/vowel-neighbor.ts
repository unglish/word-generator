/**
 * Cross-boundary vowel-neighbor engine (#555 E3).
 *
 * Draws the nucleus jointly with its following sound from E2 vowelNext
 * tables (stress-collapsed). When the shape plan asks for an open syllable,
 * that following sound is reserved as the next onset's leading phone — the
 * intended across-boundary dependency. Closed syllables place the neighbour
 * in the coda. Opt-in via `rootEngine: "vowel-neighbor"`.
 *
 * Distinct from `joint-rime`, which learns dictionary syllable onset/rime
 * pairs and may pair a vowel with an empty coda before drawing the next
 * sound separately.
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
  pickOnsetRows,
  pickVowelNextRows,
  resolveCluster,
} from "./fitted-common.js";

export const VOWEL_NEIGHBOR_ENGINE_ID = "vowel-neighbor";

function isVowelSound(sound: string, nucleusPool: readonly Phoneme[]): boolean {
  return nucleusPool.some((p) => p.sound === sound);
}

function pickNucleusThenNeighbor(
  fitted: ReturnType<typeof loadFittedEngineTables>,
  pos: ReturnType<typeof fittedPosition>,
  onset: readonly Phoneme[],
  nucleusPool: readonly Phoneme[],
  codaPool: readonly Phoneme[],
  rand: RNG,
  codaLength: number,
  rules: VarietyRules,
): { nucleus: Phoneme[]; coda: Phoneme[]; reservedNext: string | undefined } {
  const nucAccept = nucleusAccept(rules, onset);
  // Sample a nucleus from position marginals, then the neighbour from vowelNext|V.
  const nucleus = drawCluster(
    fitted.nucleusByPos[pos === "init" ? "medial" : pos] ?? fitted.nucleusByPos.medial,
    nucleusPool,
    rand,
    1,
    nucAccept,
  );
  if (!nucleus[0]) throw new Error("vowel-neighbor: empty nucleus");
  const vowel = nucleus[0].sound;
  const neighborRows = pickVowelNextRows(fitted, pos, vowel);
  const acceptCoda = codaAccept(rules, onset, nucleus);

  for (let attempt = 0; attempt < 16; attempt++) {
    if (!neighborRows.length) break;
    const next = drawOutcome(neighborRows, rand);
    if (codaLength === 0) {
      // Open syllable: neighbour is across the boundary (next onset or `#`).
      if (next === "#") return { nucleus, coda: [], reservedNext: undefined };
      if (isVowelSound(next, nucleusPool)) {
        // Hiatus path: empty next onset, next nucleus unconstrained here.
        return { nucleus, coda: [], reservedNext: undefined };
      }
      return { nucleus, coda: [], reservedNext: next };
    }
    // Closed syllable: neighbour starts the coda (or `#` means empty — retry).
    if (next === "#" || isVowelSound(next, nucleusPool)) continue;
    const coda = resolveCluster(next, codaPool);
    if (!coda || !acceptCoda(coda)) continue;
    if (codaLength > 1) {
      // Pad remaining coda slots from position coda marginals when possible.
      const rest = drawCluster(
        fitted.codaByPos[pos === "init" ? "medial" : pos] ?? fitted.codaByPos.medial,
        codaPool,
        rand,
        codaLength,
        (phones) => phones[0]?.sound === next && acceptCoda(phones),
      );
      if (rest.length === codaLength) return { nucleus, coda: rest, reservedNext: undefined };
    }
    return { nucleus, coda, reservedNext: undefined };
  }

  // Fallback: independent coda draw for the planned length.
  const coda = drawCluster(
    fitted.codaByPos[pos === "init" ? "medial" : pos] ?? fitted.codaByPos.medial,
    codaPool,
    rand,
    codaLength,
    acceptCoda,
  );
  return { nucleus, coda, reservedNext: undefined };
}

function onsetStartingWith(
  rows: readonly FittedWeightedOutcome[],
  pool: readonly Phoneme[],
  rand: RNG,
  length: number | undefined,
  lead: string,
): Phoneme[] {
  const preferred = rows.filter((row) => {
    if (row.outcome === "") return false;
    return row.outcome.split(" ")[0] === lead;
  });
  const source = preferred.length ? preferred : rows;
  for (let attempt = 0; attempt < 16; attempt++) {
    const phones = drawCluster(source, pool, rand, length);
    if (phones[0]?.sound === lead) return phones;
  }
  const leadPhone = pool.find((p) => p.sound === lead);
  if (!leadPhone) return drawCluster(rows, pool, rand, length);
  if (length === 0) return [];
  if (length === 1 || length === undefined) return [leadPhone];
  const rest = drawCluster(rows, pool, rand, length);
  return [leadPhone, ...rest.filter((p) => p.sound !== lead).slice(0, Math.max(length - 1, 0))];
}

export function createVowelNeighborEngine(rules: VarietyRules): RootEngine {
  const fitted = loadFittedEngineTables();
  return {
    id: VOWEL_NEIGHBOR_ENGINE_ID,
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

      traceStage(t, "engineDraws", word, () => {
        const selectRand = input.streams("select_segments");
        const syllables: Syllable[] = new Array(plans.length);
        let reservedNext: string | undefined;
        for (let i = 0; i < plans.length; i++) {
          const plan = plans[i] as SyllableShapePlan;
          const pos = fittedPosition(i, plans.length);
          let onset: Phoneme[];
          if (reservedNext !== undefined) {
            onset = onsetStartingWith(
              pickOnsetRows(fitted, pos, lastPhoneSound(syllables[i - 1]!)),
              onsetPool,
              selectRand,
              plan.onsetLength,
              reservedNext,
            );
            reservedNext = undefined;
          } else {
            const prevPhone = i > 0 ? lastPhoneSound(syllables[i - 1]!) : undefined;
            onset = drawCluster(
              pickOnsetRows(fitted, pos, prevPhone),
              onsetPool,
              selectRand,
              plan.onsetLength,
            );
          }
          const drawn = pickNucleusThenNeighbor(
            fitted,
            pos,
            onset,
            nucleusPool,
            codaPool,
            selectRand,
            plan.codaLength,
            rules,
          );
          syllables[i] = { onset, nucleus: drawn.nucleus, coda: drawn.coda };
          reservedNext = drawn.reservedNext;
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

      return finishLexicalRoot(word, plans, input, rules, VOWEL_NEIGHBOR_ENGINE_ID);
    },
  };
}

registerRootEngine(VOWEL_NEIGHBOR_ENGINE_ID, createVowelNeighborEngine);
