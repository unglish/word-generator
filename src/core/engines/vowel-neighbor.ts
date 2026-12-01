/**
 * Cross-boundary vowel-neighbor engine (#555 E3).
 *
 * Draws the nucleus from position marginals, then samples the following sound
 * from E2 split-independent **vowelNext** tables (`vowelNextByVowel` /
 * `vowelNextByVowelClass`; stress-collapsed). Does **not** use
 * `previousVowel`, `interlude`, or dictionary syllable `rimeByPos`.
 *
 * Open syllables: the neighbour is reserved across the boundary —
 * consonants become the next onset lead; vowels become the next nucleus when
 * the shape plan permits an empty onset. Shape/hiatus changes emit
 * `vowelNeighborReservation`. Closed syllables place a consonant neighbour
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

type NeighborReservation =
  | { kind: "onset"; sound: string }
  | { kind: "nucleus"; sound: string };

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
): { nucleus: Phoneme[]; coda: Phoneme[]; reserved: NeighborReservation | undefined } {
  const nucAccept = nucleusAccept(rules, onset);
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
      if (next === "#") return { nucleus, coda: [], reserved: undefined };
      if (isVowelSound(next, nucleusPool)) {
        return { nucleus, coda: [], reserved: { kind: "nucleus", sound: next } };
      }
      return { nucleus, coda: [], reserved: { kind: "onset", sound: next } };
    }
    if (next === "#" || isVowelSound(next, nucleusPool)) continue;
    const coda = resolveCluster(next, codaPool);
    if (!coda || !acceptCoda(coda)) continue;
    if (codaLength > 1) {
      const rest = drawCluster(
        fitted.codaByPos[pos === "init" ? "medial" : pos] ?? fitted.codaByPos.medial,
        codaPool,
        rand,
        codaLength,
        (phones) => phones[0]?.sound === next && acceptCoda(phones),
      );
      if (rest.length === codaLength) return { nucleus, coda: rest, reserved: undefined };
    }
    return { nucleus, coda, reserved: undefined };
  }

  const coda = drawCluster(
    fitted.codaByPos[pos === "init" ? "medial" : pos] ?? fitted.codaByPos.medial,
    codaPool,
    rand,
    codaLength,
    acceptCoda,
  );
  return { nucleus, coda, reserved: undefined };
}

/**
 * English has no productive onset clusters headed by an affricate (/dʒ/, /tʃ/).
 * Fitted onset rows can still propose them when a reserved lead is extended to
 * the shape-plan length; those clusters then fail grapheme selection
 * (`no-positional-candidates`). Keep the reserved lead as a singleton.
 */
function onsetLengthForLead(lead: string, length: number | undefined): number | undefined {
  if (lead === "dʒ" || lead === "tʃ") return 1;
  return length;
}

function onsetStartingWith(
  rows: readonly FittedWeightedOutcome[],
  pool: readonly Phoneme[],
  rand: RNG,
  length: number | undefined,
  lead: string,
): Phoneme[] {
  const targetLength = onsetLengthForLead(lead, length);
  const preferred = rows.filter((row) => {
    if (row.outcome === "") return false;
    const phones = row.outcome.split(" ");
    if (phones[0] !== lead) return false;
    if (targetLength === 1) return phones.length === 1;
    return true;
  });
  const source = preferred.length ? preferred : rows;
  for (let attempt = 0; attempt < 16; attempt++) {
    const phones = drawCluster(source, pool, rand, targetLength);
    if (phones[0]?.sound !== lead) continue;
    if (targetLength === 1 && phones.length !== 1) continue;
    return phones;
  }
  const leadPhone = pool.find((p) => p.sound === lead);
  if (!leadPhone) return drawCluster(rows, pool, rand, targetLength);
  if (targetLength === 0) return [];
  if (targetLength === 1 || targetLength === undefined) return [leadPhone];
  const rest = drawCluster(rows, pool, rand, targetLength);
  return [leadPhone, ...rest.filter((p) => p.sound !== lead).slice(0, Math.max(targetLength - 1, 0))];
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
      /** Syllable indices that received a carried nucleus (for hiatus replace tracing). */
      const carriedNucleusAt = new Set<number>();

      traceStage(t, "engineDraws", word, () => {
        const selectRand = input.streams("select_segments");
        const syllables: Syllable[] = new Array(plans.length);
        let reserved: NeighborReservation | undefined;
        for (let i = 0; i < plans.length; i++) {
          const plan = plans[i] as SyllableShapePlan;
          const pos = fittedPosition(i, plans.length);
          let onset: Phoneme[];
          let nucleusOverride: Phoneme[] | undefined;

          if (reserved?.kind === "onset") {
            const reservedOnset = reserved.sound;
            if (plan.onsetLength === 0) {
              // Plan asked for an empty onset — do not insert a consonant lead.
              onset = [];
              t?.recordStructural({
                event: "vowelNeighborReservation",
                syllableIndex: i,
                kind: "onset",
                sound: reservedOnset,
                reason: "dropped-shape-onset",
              });
            } else {
              onset = onsetStartingWith(
                pickOnsetRows(fitted, pos, i > 0 ? lastPhoneSound(syllables[i - 1]!) : undefined),
                onsetPool,
                selectRand,
                plan.onsetLength,
                reservedOnset,
              );
              const leadUsed = onset[0]?.sound === reservedOnset;
              t?.recordStructural({
                event: "vowelNeighborReservation",
                syllableIndex: i,
                kind: "onset",
                sound: reservedOnset,
                reason: leadUsed ? "applied" : "dropped-onset-lead",
              });
            }
            reserved = undefined;
          } else if (reserved?.kind === "nucleus") {
            const reservedNucleus = reserved.sound;
            if (plan.onsetLength === 0) {
              onset = [];
              const phone = nucleusPool.find((p) => p.sound === reservedNucleus);
              if (phone && nucleusAccept(rules, onset)([phone])) {
                nucleusOverride = [phone];
                carriedNucleusAt.add(i);
                t?.recordStructural({
                  event: "vowelNeighborReservation",
                  syllableIndex: i,
                  kind: "nucleus",
                  sound: reservedNucleus,
                  reason: "applied",
                });
              } else {
                t?.recordStructural({
                  event: "vowelNeighborReservation",
                  syllableIndex: i,
                  kind: "nucleus",
                  sound: reservedNucleus,
                  reason: "dropped-shape-onset",
                });
              }
            } else {
              t?.recordStructural({
                event: "vowelNeighborReservation",
                syllableIndex: i,
                kind: "nucleus",
                sound: reservedNucleus,
                reason: "dropped-shape-onset",
              });
              const prevPhone = i > 0 ? lastPhoneSound(syllables[i - 1]!) : undefined;
              onset = drawCluster(
                pickOnsetRows(fitted, pos, prevPhone),
                onsetPool,
                selectRand,
                plan.onsetLength,
              );
            }
            reserved = undefined;
          } else {
            const prevPhone = i > 0 ? lastPhoneSound(syllables[i - 1]!) : undefined;
            onset = drawCluster(
              pickOnsetRows(fitted, pos, prevPhone),
              onsetPool,
              selectRand,
              plan.onsetLength,
            );
          }

          if (nucleusOverride) {
            syllables[i] = {
              onset,
              nucleus: nucleusOverride,
              coda: drawCluster(
                fitted.codaByPos[pos === "init" ? "medial" : pos] ?? fitted.codaByPos.medial,
                codaPool,
                selectRand,
                plan.codaLength,
                codaAccept(rules, onset, nucleusOverride),
              ),
            };
            // Still sample vowelNext from the carried nucleus for the *next* reservation.
            const follow = pickVowelNextRows(fitted, pos, nucleusOverride[0]!.sound);
            if (plan.codaLength === 0 && follow.length) {
              const next = drawOutcome(follow, selectRand);
              if (next !== "#") {
                reserved = isVowelSound(next, nucleusPool)
                  ? { kind: "nucleus", sound: next }
                  : { kind: "onset", sound: next };
              }
            }
          } else {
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
            reserved = drawn.reserved;
          }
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
          const before = syllables.map((s) => ({
            onset: s.onset.map((p) => p.sound).join(" "),
            nucleus: s.nucleus.map((p) => p.sound).join(" "),
          }));
          repairVowelHiatus(
            rules.tables.bridgePhonemeOptions,
            syllables,
            input.streams("repair_vowel_hiatus"),
            t,
          );
          for (const index of carriedNucleusAt) {
            const afterOnset = syllables[index]?.onset.map((p) => p.sound).join(" ") ?? "";
            const afterNucleus = syllables[index]?.nucleus.map((p) => p.sound).join(" ") ?? "";
            const prior = before[index];
            if (!prior) continue;
            if (afterOnset !== prior.onset || afterNucleus !== prior.nucleus) {
              t?.recordStructural({
                event: "vowelNeighborReservation",
                syllableIndex: index,
                kind: "nucleus",
                sound: prior.nucleus,
                reason: "replaced-hiatus-bridge",
              });
            }
          }
        }
        word.syllables = syllables;
      });

      return finishLexicalRoot(word, plans, input, rules, VOWEL_NEIGHBOR_ENGINE_ID);
    },
  };
}

registerRootEngine(VOWEL_NEIGHBOR_ENGINE_ID, createVowelNeighborEngine);
