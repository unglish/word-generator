import assert from "node:assert/strict";
import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng } from "../index.js";
import type { Word } from "../types.js";
import type { GraphemeTrace } from "./trace.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";
import { findExample, searchSeeds } from "../test-support/find-example.js";
import { boostGraphemeForms } from "../test-support/grapheme-weights.js";
import { stageCount, withoutStage, withStageDraws } from "../test-support/stage-stream-probe.js";
import { generateWord, legacyEnglishConfig, legacyGenerator } from "../test-support/legacy-english.js";

const rule = "medialOnsetDoubling";

function englishDoubling() {
  assert.ok(legacyEnglishConfig.doubling);
  return legacyEnglishConfig.doubling;
}

function medialOnsetPolicy() {
  const policy = englishDoubling().medialOnset;
  assert.ok(policy);
  return policy;
}

function withoutMedialOnsetConfig() {
  const doubling = { ...englishDoubling() };
  delete doubling.medialOnset;
  return { ...legacyEnglishConfig, doubling };
}

function hasEdit(word: Word, editRule: string): boolean {
  return word.trace?.baseSpelling?.edits.some(edit => edit.rule === editRule) ?? false;
}

function isOrdinaryMedialDouble(selection: GraphemeTrace): boolean {
  return selection.letterRespelled?.rule === rule;
}

function isHardCRepair(word: Word): boolean {
  return word.trace?.baseSpelling?.edits.some(edit =>
    edit.rule === "hardLetter:hard-c" && edit.before === "c" && edit.after === "ck") ?? false;
}

describe("root-internal consonant doubling (#517)", () => {
  it.each([
    { syllableCount: 2, limit: 500 },
    { syllableCount: 3, limit: 1_000 },
  ])(
    "doubles a one-phone medial onset after the stressed short vowel of a $syllableCount-syllable root",
    ({ syllableCount, limit }) => {
      const options = { syllableCount, morphology: false } as const;
      const isDoubled = (selection: GraphemeTrace) =>
        selection.position === "onset" && selection.syllableIndex === 1 && isOrdinaryMedialDouble(selection);
      const { seed, word } = findExample(candidate => candidate.trace!.graphemeSelections.some(isDoubled), { generator: legacyGenerator,
        property: `a doubled second-syllable onset in a ${syllableCount}-syllable root`, options, limit,
      });
      const legacy = createGenerator(withoutMedialOnsetConfig()).generateWord({ ...options, seed });
      const choice = word.trace!.graphemeSelections.find(isDoubled)!;
      const consonant = choice.phoneme;

      expect(word.pronunciation).toBe(legacy.pronunciation);
      expect(word.syllables[0].stress).toBe("ˈ");
      expect(word.syllables[0].nucleus).toHaveLength(1);
      expect(Object.keys(medialOnsetPolicy().nucleusSpellings)).toContain(word.syllables[0].nucleus[0].sound);
      expect(word.syllables[1].onset.map((phone) => phone.sound)).toEqual([consonant]);

      assert.ok(word.trace?.baseSpelling);
      const ledger = word.trace.baseSpelling;
      expect(choice).toMatchObject({
        selected: consonant,
        letterRespelled: { form: consonant.repeat(2), rule },
      });
      const unit = ledger.units.find((entry) => entry.choiceId === choice.index);
      assert.ok(unit);
      expect(unit.phoneIds).toEqual([choice.index]);
      const edit = ledger.edits.find(entry => entry.rule === rule);
      assert.ok(edit);
      expect(edit.input[0].origin).toMatchObject({ kind: "selection", unitId: unit.id });
      expect(edit.output.map(cell => cell.text)).toEqual([consonant, consonant]);
      expect(verifyBaseSpellingEvidence(ledger, legacyEnglishConfig).version).toBe(2);
      // The legacy spelling is the same word with the single onset letter.
      const written = word.written.clean;
      expect(legacy.written.clean).toBe(written.slice(0, edit.start) + written.slice(edit.start + 1));

      const untraced = generateWord({ ...options, seed });
      expect(untraced.written).toEqual(word.written);
      expect(untraced.pronunciation).toBe(word.pronunciation);
    },
  );

  it("keeps ordinary onset letters single in four-syllable roots", () => {
    const policy = medialOnsetPolicy();
    const longerRoots = createGenerator({
      ...legacyEnglishConfig,
      doubling: { ...englishDoubling(), medialOnset: { ...policy, probability: { ...policy.probability, longer: 100 } } },
    });
    const { seed, word: doubled } = findExample(candidate => candidate.trace!.graphemeSelections.some(isOrdinaryMedialDouble), {
      property: "a four-syllable root doubled when longer roots are enabled",
      generator: longerRoots, options: { syllableCount: 4, morphology: false }, limit: 200,
    });
    const options = { seed, syllableCount: 4, morphology: false } as const;
    const word = generateWord({ ...options, trace: true });
    const choice = doubled.trace!.graphemeSelections.find(isOrdinaryMedialDouble)!;

    expect(word.syllables).toHaveLength(4);
    expect(word.pronunciation).toBe(doubled.pronunciation);
    expect(word.trace!.graphemeSelections[choice.index].selected).toBe(choice.selected);
    expect(word.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
  });

  it("leaves the slot alone after a hard-letter repair spends the doubling limit", () => {
    // With a limit of two, the same root doubles the slot after the repair.
    const policy = medialOnsetPolicy();
    const doubling = { ...englishDoubling(), medialOnset: { ...policy, probability: { ...policy.probability, three: 100 } } };
    const config = boostGraphemeForms({ ...legacyEnglishConfig, doubling }, "k", ["c"], 50);
    const ordinaryLimit = createGenerator(config);
    const raisedLimit = createGenerator({ ...config, doubling: { ...doubling, maxPerWord: 2 } });
    const options = { syllableCount: 3, morphology: false, trace: true } as const;
    const { word, raised } = searchSeeds({
      property: "a hard-c repair before a medial onset doubled only under a raised limit", limit: 15_000,
    }, seed => {
      const raised = raisedLimit.generateWord({ ...options, seed });
      if (!hasEdit(raised, rule) || !isHardCRepair(raised)) return undefined;
      const word = ordinaryLimit.generateWord({ ...options, seed });
      return isHardCRepair(word) ? { word, raised } : undefined;
    });

    expect(englishDoubling().maxPerWord).toBe(1);
    expect(word.trace!.graphemeSelections.some(selection => selection.doubled)).toBe(false);
    expect(hasEdit(word, rule)).toBe(false);
    expect(word.pronunciation).toBe(raised.pronunciation);
    const edit = raised.trace!.baseSpelling!.edits.find(entry => entry.rule === rule)!;
    const written = raised.written.clean;
    expect(word.written.clean).toBe(written.slice(0, edit.start) + edit.before + written.slice(edit.start + edit.after.length));
  });

  it("keeps a medial onset single before a tense vowel", () => {
    // Doubling every eligible two-syllable root, the same root doubles its
    // onset when the guard is off.
    const policy = medialOnsetPolicy();
    const always = (suppressBeforeTense: boolean) => createGenerator({
      ...legacyEnglishConfig,
      doubling: { ...englishDoubling(), suppressBeforeTense, medialOnset: { ...policy, probability: { ...policy.probability, two: 100 } } },
    });
    const guarded = always(true), unguarded = always(false);
    const options = { syllableCount: 2, morphology: false, trace: true } as const;
    const { word, doubled } = searchSeeds({
      property: "a root doubled before a tense vowel only without the guard", limit: 2_000,
    }, seed => {
      const doubled = unguarded.generateWord({ ...options, seed });
      if (!hasEdit(doubled, rule) || doubled.syllables[1].nucleus[0]?.tense !== true) return undefined;
      const word = guarded.generateWord({ ...options, seed });
      return JSON.stringify(word.lexical) === JSON.stringify(doubled.lexical) ? { word, doubled } : undefined;
    });

    expect(englishDoubling().suppressBeforeTense).toBe(true);
    expect(hasEdit(word, rule)).toBe(false);
    const edit = doubled.trace!.baseSpelling!.edits.find(entry => entry.rule === rule)!;
    const written = doubled.written.clean;
    expect(word.written.clean).toBe(written.slice(0, edit.start) + edit.before + written.slice(edit.start + edit.after.length));
  });

  it("preserves lexical roots, selection and other stages' draws over a continuous stream", () => {
    const legacy = createGenerator(withoutMedialOnsetConfig());
    const oldRand = createSeededRng(20261124);
    const newRand = createSeededRng(20261124);
    const observed = new Set<string>();
    let changedSpellings = 0;
    let doublerDraws = 0;
    for (let i = 0; i < 1_000; i++) {
      const { value: before, draws: legacyDraws } = withStageDraws(() =>
        legacy.generateWord({ rand: oldRand, trace: true }));
      const { value: after, draws } = withStageDraws(() => generateWord({ rand: newRand, trace: true }));
      // The policy draws only from finalize_root_spelling, which the legacy config never reads.
      expect(stageCount(legacyDraws, "finalize_root_spelling"), `word ${i}`).toBe(0);
      expect(withoutStage(draws, "finalize_root_spelling"), `word ${i}`).toEqual(legacyDraws);
      if (stageCount(draws, "finalize_root_spelling") > 0) doublerDraws++;
      expect(after.lexical).toEqual(before.lexical);
      expect(after.pronunciation).toBe(before.pronunciation);
      expect(after.trace?.selection).toEqual(before.trace?.selection);
      if (after.written.clean !== before.written.clean) {
        changedSpellings++;
        const edits = after.trace!.baseSpelling!.edits.filter(edit =>
          edit.rule === rule || edit.rule === "medialClosureSpelling");
        expect(edits.length, `word ${i}`).toBeGreaterThan(0);
        for (const edit of edits) observed.add(edit.rule);
      }
    }
    expect(observed).toEqual(new Set([rule, "medialClosureSpelling"]));
    expect(doublerDraws).toBeGreaterThan(changedSpellings);
  });

  it("preserves the version 1 certificate context for custom configs without the new policy", () => {
    const config = withoutMedialOnsetConfig();
    const isUnstressedMedialOnset = (entry: { slot: { position: string; syllableIndex: number }; doubling: { stress?: string } }) =>
      entry.slot.position === "onset" && entry.slot.syllableIndex > 0 && entry.doubling.stress === undefined;
    const { word } = findExample(
      candidate => candidate.trace?.baseSpelling?.certificates?.[0]?.contexts.some(isUnstressedMedialOnset) ?? false,
      { property: "a certificate context for an unstressed medial onset", generator: createGenerator(config),
        limit: 8_000 },
    );
    assert.ok(word.trace?.baseSpelling?.certificates);
    const base = word.trace.baseSpelling;
    expect(verifyBaseSpellingEvidence(base, config)).toEqual({ version: 2, verifiedCertificates: base.certificates!.length });
    const onset = base.certificates![0].contexts.find(isUnstressedMedialOnset);
    assert.ok(onset);
    const serializedKeys = Object.entries(onset.doubling).flatMap(([key, value]) =>
      value === undefined ? [] : [key],
    );
    expect(serializedKeys).toEqual([
      "phoneme", "position", "prevPhoneme", "nextNucleus", "prevReduced", "isCluster",
      "isFirstInCoda", "isLastPhoneme", "isEndOfWord", "isMonosyllabic", "nextIsConsonant",
    ]);
  });
});
