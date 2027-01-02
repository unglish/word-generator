/** Finds where two traces of one draw part. This locates a difference without saying what caused it. */
import { isDeepStrictEqual } from "node:util";
import type { StageSnapshot, SyllableSnapshot, WordTrace } from "../../../src/core/trace.js";
import { renderPhone } from "../../../src/utils/pronunciation.js";

/** The first place where the recorded stages differ: another stage, or one syllable of the same stage. */
export type StageDifference =
  | { kind: "stage"; stage: number; before: string | null; after: string | null }
  | { kind: "syllable"; stage: string; snapshot: "before" | "after"; syllable: number; before: string | null; after: string | null };

/** A syllable's stress and sounds, with a dot between its parts: `ˈst.ɪ.ŋ`. */
function renderSyllable(syllable: SyllableSnapshot | undefined): string | null {
  if (!syllable) return null;
  const { stress = "", aspirated = [], reducedNuclei = [] } = syllable;
  const slots = (["onset", "nucleus", "coda"] as const).map(slot => syllable[slot].map((sound, index) => {
    const isAspirated = aspirated.some(mark => mark.segment === slot && mark.index === index);
    return renderPhone(sound, isAspirated) + (slot === "nucleus" && reducedNuclei.includes(index) ? "(reduced)" : "");
  }).join(""));
  return stress + slots.join(".");
}

export function firstStageDifference(before: readonly StageSnapshot[], after: readonly StageSnapshot[]): StageDifference | null {
  for (let stage = 0; stage < Math.max(before.length, after.length); stage++) {
    const left = before.at(stage), right = after.at(stage);
    if (!left || left.name !== right?.name) return { kind: "stage", stage, before: left?.name ?? null, after: right?.name ?? null };
    for (const snapshot of ["before", "after"] as const) {
      for (let syllable = 0; syllable < Math.max(left[snapshot].length, right[snapshot].length); syllable++) {
        const was = renderSyllable(left[snapshot][syllable]), is = renderSyllable(right[snapshot][syllable]);
        if (was !== is) return { kind: "syllable", stage: left.name, snapshot, syllable, before: was, after: is };
      }
    }
  }
  return null;
}

export function traceChanges(before: WordTrace, after: WordTrace) {
  const differ = (read: (trace: WordTrace) => unknown): boolean => !isDeepStrictEqual(read(before), read(after));
  const eventNames = new Set([...before.structural, ...after.structural].map(({ event }) => event));
  const sections = new Set([...Object.keys(before), ...Object.keys(after)]);
  return {
    firstStageDifference: firstStageDifference(before.stages, after.stages),
    /** The structural events that differ between the traces. */
    events: [...eventNames].filter(name => differ(trace => trace.structural.filter(({ event }) => event === name))).sort(),
    /** The parts of the trace that differ. Their order does not say which came first. */
    sections: [...sections].filter(section => differ(trace => Object.entries(trace).find(([key]) => key === section)?.[1])).sort(),
  };
}
export type TraceChanges = ReturnType<typeof traceChanges>;
