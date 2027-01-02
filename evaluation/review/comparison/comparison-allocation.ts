import { digest, compareStrings } from "../snapshot-data.js";
import { RUBRIC } from "../protocol.js";
import { CONDITIONS, validateComparison } from "./comparison-freeze.js";
import type {
  ComparisonItem, ComparisonPlan, Condition, PlannedSession, ReviewerPacket, WrittenComparison,
} from "./comparison-model.js";

/** One place in a participant's plan, with the items that could fill it, best first. */
interface Slot { condition: Condition; stratum: string; candidates: ComparisonItem[] }

const range = (length: number) => Array.from({ length }, (_, index) => index);

/** Neighbouring participants see the two conditions of each pair in opposite orders. Less used items come first. */
function slotsFor({ registration, items }: WrittenComparison, participantIndex: number, uses: Map<string, number>): Slot[] {
  const participant = registration.participant_slots[participantIndex];
  return registration.strata.flatMap(({ id: stratum }, stratumIndex) => range(registration.pairs_per_stratum).flatMap(pair => {
    const reversed = (participantIndex + stratumIndex + pair) % 2 === 1;
    return (reversed ? [...CONDITIONS].reverse() : CONDITIONS).map(condition => ({
      condition,
      stratum,
      candidates: items.filter(item => item.condition === condition && item.stratum === stratum)
        .map(item => ({
          item, uses: uses.get(item.id) ?? 0, tie: digest([registration.assignment_seed, participant, stratum, pair, item.id]),
        }))
        .sort((a, b) => a.uses - b.uses || compareStrings(a.tie, b.tie))
        .map(({ item }) => item),
    }));
  }));
}

/**
 * Gives every slot its own spelling. A later slot may move an earlier one to another spelling: taking the first
 * free one can use up a condition when the same spelling belongs to several pools.
 */
function matchSpellings(slots: Slot[]): ComparisonItem[] {
  const holder = new Map<string, number>();
  const choices: ComparisonItem[] = [];
  function assign(index: number, visited: Set<string>): boolean {
    return slots[index].candidates.some(item => {
      if (visited.has(item.spelling)) return false;
      visited.add(item.spelling);
      const previous = holder.get(item.spelling);
      if (previous !== undefined && !assign(previous, visited)) return false;
      holder.set(item.spelling, index);
      choices[index] = item;
      return true;
    });
  }
  slots.forEach(({ condition, stratum }, index) => {
    if (!assign(index, new Set()))
      throw new Error(`Insufficient distinct spellings for balanced allocation at ${condition}/${stratum}; no fallback allocation.`);
  });
  return choices;
}

export function allocateComparison(comparison: WrittenComparison): ComparisonPlan {
  validateComparison(comparison);
  const { strata, pairs_per_stratum, participant_slots, session_length } = comparison.registration;
  if (2 * strata.length * pairs_per_stratum > new Set(comparison.items.map(item => item.spelling)).size)
    throw new Error("Insufficient distinct spellings for the registered participant quota.");
  const uses = new Map<string, number>();
  const sessions = participant_slots.flatMap((participant_slot, index): PlannedSession[] => {
    const ids = matchSpellings(slotsFor(comparison, index, uses)).map(item => item.id);
    for (const id of ids) uses.set(id, (uses.get(id) ?? 0) + 1);
    return range(Math.ceil(ids.length / session_length)).map(ordinal => ({
      id: digest([comparison.digest, participant_slot, ordinal]),
      participant_slot,
      ordinal,
      item_ids: ids.slice(ordinal * session_length, (ordinal + 1) * session_length),
    }));
  });
  const content = { comparison_digest: comparison.digest, sessions };
  return { ...content, digest: digest(content) };
}

export function validatePlan(comparison: WrittenComparison, plan: ComparisonPlan): void {
  if (digest(plan) !== digest(allocateComparison(comparison))) throw new Error("Comparison allocation changed.");
}

/** What a reviewer may see of a session: the rubric, opaque IDs and spellings. Check the plan first with `validatePlan`. */
export function packetFor({ items }: WrittenComparison, { sessions }: ComparisonPlan, session_id: string): ReviewerPacket {
  const session = sessions.find(({ id }) => id === session_id);
  if (!session) throw new Error("Unknown comparison session.");
  const spellings = new Map(items.map(item => [item.id, item.spelling]));
  return {
    session_id,
    assignment: {
      rubric: RUBRIC,
      items: session.item_ids.map((id, position) => ({ position, sample_id: id, spelling: spellings.get(id) ?? "" })),
    },
  };
}
