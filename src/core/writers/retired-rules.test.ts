/**
 * W5 of #604: every rule of the `legacy` speller is retired, ported, kept or
 * open, by name, for the pair trigram writer. The table and what each status
 * means are in `evaluation/corpus/writer-rule-inventory.ts`.
 *
 * These tests hold the table to the config and the trace: every rule the
 * config names has an entry, each entry carries the evidence its status
 * needs, the measures it names exist in the report's registry, and no retired
 * or ported rule runs for the trigram. No test reads a rate. How far each measure sits from the dictionary
 * is the report's job (`npm run report:writer-rules`, a guide for review
 * packets, not a gate).
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import { configRuleNames, ENTRIES, type Entry, type Status } from "../../../evaluation/corpus/writer-rule-inventory.js";
import { groupsRebuildLetters, rootFromWord, writerRuleMeasures } from "../../../evaluation/corpus/writer-rules.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "./fitted-pair-trigram.js";


/** Consecutive seeds no other test reads; the report's sample starts at the same seed. */
const FIRST_SEED = 7_604_000;
const SAMPLE_WORDS = 4_000;

/** English's config names the trigram, with no stage that respells what it wrote. */
const generator = createGenerator(englishConfig);
const words = Array.from({ length: SAMPLE_WORDS }, (_, k) => {
  const seed = FIRST_SEED + k;
  return { seed, word: generator.generateWord({ seed, trace: true }) };
});

/** Rules only a fitted writer reads. They were never `legacy`'s, so the table does not list them. */
const FITTED_ONLY = ["letterContext:soft-g", "letterContext:soft-g-zh", "letterContext:hard-ch", "writtenFormConstraints.oneLetterWords"];

const named = new Set(ENTRIES.flatMap((entry) => [entry.id, ...(entry.covers ?? [])]));
/** Entries for rules the trigram must not run: every status but kept. */
const legacyOnly = ENTRIES.filter((entry) => entry.status !== "kept");

/** Whether an entry carries what its status needs: measures to read, a reason there are none, or the test that covers it. */
function hasEvidence(entry: Entry): boolean {
  const measured = (entry.measures?.length ?? 0) > 0;
  const note = entry.note ?? "";
  const evidence: Record<Status, boolean> = {
    retired: measured !== /^no pattern/.test(note),
    open: measured && /^out on /.test(note),
    ported: !measured && /#61[234]/.test(note),
    kept: !measured && !!note,
  };
  return evidence[entry.status];
}

describe("retired legacy spelling rules (#604 W5)", () => {
  it("names every rule the English config holds, except those only a fitted writer reads", () => {
    const missing = [...new Set(configRuleNames(englishConfig))].filter((name) => !named.has(name));
    expect(missing).toEqual(FITTED_ONLY);
    expect(new Set(ENTRIES.map((entry) => entry.id)).size).toBe(ENTRIES.length);
  });

  it("gives every entry the evidence its status needs", () => {
    expect(ENTRIES.filter((entry) => !hasEvidence(entry)).map((entry) => entry.id)).toEqual([]);
  });

  it("names only measures the report's registry holds, and reads every spelling rule by its own pattern", () => {
    const registry = writerRuleMeasures(englishConfig).map((measure) => measure.id);
    expect(registry.filter((id, i) => registry.indexOf(id) !== i)).toEqual([]);
    const ids = new Set(registry);
    expect(ENTRIES.flatMap((entry) => entry.measures ?? []).filter((id) => !ids.has(id))).toEqual([]);
    const patterns = (englishConfig.spellingRules ?? []).map((rule) => `pattern:${rule.name}`);
    expect(patterns.filter((id) => !ENTRIES.some((entry) => entry.measures?.includes(id)))).toEqual([]);
  });

  it("spells the sample with the trigram and no legacy stage", () => {
    expect(words.filter(({ word }) => word.trace?.writer !== FITTED_PAIR_TRIGRAM_WRITER_ID).map(({ seed }) => seed)).toEqual([]);
    // The letter groups the report reads rebuild each root and give every sound letters.
    const roots = words.map(({ seed, word }) => rootFromWord(seed, word));
    expect(roots.filter((root) => !groupsRebuildLetters(root)).map((root) => root.label)).toEqual([]);
    expect(roots.filter((root) => root.groups.flatMap((group) => group.phones).length !== root.sounds.length)
      .map((root) => root.label)).toEqual([]);
    const legacySelections = words.flatMap(({ seed, word }) => word.trace!.graphemeSelections
      .filter((selection) => selection.doubling || selection.respelled || selection.letterRespelled).map(() => seed));
    expect(legacySelections).toEqual([]);
  });

  it("never runs a retired or ported legacy rule", () => {
    const traced = new Set(words.flatMap(({ word }) => [
      ...word.trace!.baseSpelling!.edits.map((edit) => edit.rule),
      ...word.trace!.repairs.map((repair) => repair.rule),
    ]));
    expect(legacyOnly.map((entry) => entry.id).filter((id) => traced.has(id))).toEqual([]);
  });
});
