import assert from "node:assert/strict";
import { describe, expect, it } from "vitest";
import { createGenerator } from "../index.js";
import type { LanguageConfig, MedialClosureSpelling } from "../config/language.js";
import { findExample, searchSeeds } from "../test-support/find-example.js";
import { withPhonemeWeights } from "../test-support/phoneme-weights.js";
import { handSetSecondary, ruleStress } from "../test-support/rule-stress.js";
import { stageCount, withStageDraws } from "../test-support/stage-stream-probe.js";
import type { Word } from "../types.js";
import { scoreLetterLength } from "./length-semantics.js";
import { measureSpellingBudgets } from "./spelling-budget.js";
import { verifyBaseSpellingEvidence } from "./spelling-evidence.js";
import { generateWord, legacyEnglishConfig, legacyGenerator } from "../test-support/legacy-english.js";

const options = { syllableCount: 2, morphology: false } as const;
const rule = "medialClosureSpelling";
const doubling = legacyEnglishConfig.doubling!;
const medialOnset = doubling.medialOnset!;
const closure = medialOnset.closureSpellings!;
const ordinaryOnsets = { ...medialOnset };
delete ordinaryOnsets.closureSpellings;
const withoutClosureSpellings = (config: LanguageConfig) => createGenerator({ ...config, doubling: { ...doubling, medialOnset: ordinaryOnsets } });
const control = withoutClosureSpellings(legacyEnglishConfig);

// Levers for witnesses that default English roots seldom give. The legacy-weighted
// engine reads phoneme weights, so weighting a sound up makes its root shape common.
const legacyWeighted: LanguageConfig = { ...legacyEnglishConfig, rootEngine: "legacy-weighted" };
// /dʒ/ written g or j before an e that /ɛ/ owns.
const dʒBeforeE = withPhonemeWeights(legacyWeighted, phoneme => phoneme.sound === "dʒ" ? { ...phoneme, onset: phoneme.onset! * 20 }
  : phoneme.sound === "ɛ" ? { ...phoneme, nucleus: phoneme.nucleus! * 10 } : phoneme);
// /k/ before an /æ/ written a.
const kBeforeA = withPhonemeWeights(legacyWeighted, phoneme => phoneme.sound === "k" ? { ...phoneme, onset: phoneme.onset! * 100 }
  : phoneme.sound === "æ" ? { ...phoneme, nucleus: phoneme.nucleus! * 30 } : phoneme);
// Final primary stress and no secondary stress leave a two-syllable root's first vowel unstressed.
const finalStressed: LanguageConfig = { ...legacyEnglishConfig, pronunciation: { ...legacyEnglishConfig.pronunciation,
  stress: ruleStress({ type: "fixed", fixedPosition: 1 }, { secondary: { ...handSetSecondary, enabled: false } }) } };

function closureSelection(word: Word, sound: string) {
  return word.trace?.graphemeSelections.find(choice =>
    choice.phoneme === sound && choice.position === "onset" && choice.letterRespelled?.rule === rule);
}

// Both quota witnesses place the target before a. Offer it every time to isolate the quota.
function quotaFixture(sound: string, maxPerWord: number, extraForms: MedialClosureSpelling[] = [], base = legacyEnglishConfig) {
  const form = closure.forms.find(entry => entry.phoneme === sound)!;
  const forms = [{ ...form, beforeVowelLetters: ["a"], probabilityByVowelLetters: { a: 100 } }, ...extraForms];
  return createGenerator({ ...base, doubling: {
    ...doubling, maxPerWord, medialOnset: { ...medialOnset, closureSpellings: { ...closure, forms } },
  } });
}

describe("medial closure spelling after root selection", () => {
  it.each([
    { sound: "k", from: "c", to: "ck", config: legacyEnglishConfig, firstSeed: 38_000, limit: 45_000 },
    { sound: "k", from: "k", to: "ck", config: legacyEnglishConfig, firstSeed: 0, limit: 4_000 },
    { sound: "tʃ", from: "ch", to: "tch", config: legacyEnglishConfig, firstSeed: 0, limit: 6_000 },
    { sound: "dʒ", from: "g", to: "dg", config: dʒBeforeE, firstSeed: 0, limit: 12_000 },
    { sound: "dʒ", from: "j", to: "dg", config: dʒBeforeE, firstSeed: 0, limit: 4_000 },
  ])("respells medial /$sound/ from $from to $to and preserves the adjacent vowel", ({ sound, from, to, config, firstSeed, limit }) => {
    const english = createGenerator(config);
    const example = findExample(candidate => closureSelection(candidate, sound)?.selected === from,
      { generator: english, property: `a medial /${sound}/ respelled from ${from}`, options, firstSeed, limit });
    const word = example.word;
    const before = withoutClosureSpellings(config).generateWord(example.options);
    const choice = closureSelection(word, sound)!;
    assert.ok(word.trace?.orthography && word.trace.baseSpelling && before.trace?.baseSpelling);
    const base = word.trace.baseSpelling;
    const edit = base.edits.find(entry => entry.rule === rule);
    const unit = base.units.find(entry => entry.choiceId === choice.index);
    assert.ok(edit && unit);

    expect(word.lexical).toEqual(before.lexical);
    expect(word.pronunciation).toBe(before.pronunciation);
    expect(word.trace.selection).toEqual(before.trace.selection);
    expect(choice.syllableIndex).toBe(1);
    expect(choice.letterRespelled?.form).toBe(to);
    expect(edit.before).toBe(choice.selected);
    expect(edit.after).toBe(to);
    expect(edit.input.map(cell => cell.origin)).toEqual([...choice.selected].map((_, offset) =>
      ({ kind: "selection", unitId: unit.id, offset })));
    expect(word.written.clean).toBe(before.written.clean.slice(0, edit.start) + to +
      before.written.clean.slice(edit.start + edit.before.length));
    expect(word.written.hyphenated.replaceAll("&shy;", "")).toBe(word.written.clean);
    expect(word.written.hyphenated.split("&shy;")[1]).toMatch(new RegExp(`^${to}`));
    expect(english.generateWord({ ...example.options, trace: false }).written).toEqual(word.written);
    expect(verifyBaseSpellingEvidence(base, config).version).toBe(2);

    const owners = word.trace.orthography.chars.slice(edit.start, edit.start + to.length);
    expect(owners.map(owner => owner.char).join("")).toBe(to);
    expect(owners.map(owner => owner.graphemeSelectionIndex)).toEqual(Array(to.length).fill(choice.index));
    expect(word.trace.orthography.graphemeUnits.find(entry => entry.graphemeSelectionIndex === choice.index))
      .toMatchObject({ start: edit.start, end: edit.start + to.length - 1 });
    const nextCell = base.cells[edit.start + to.length];
    expect(nextCell).toEqual(before.trace.baseSpelling.cells[edit.start + edit.before.length]);
    expect(word.trace.orthography.chars[edit.start + to.length].graphemeSelectionIndex).toBe(choice.index + 1);
    if (sound === "dʒ") expect(nextCell.text).toBe("e");
  });

  it.each([
    { sound: "k", from: "k", to: "ck", base: legacyEnglishConfig, firstSeed: 44, limit: 3_000 },
    { sound: "tʃ", from: "ch", to: "tch", base: legacyEnglishConfig, firstSeed: 2_145, limit: 3_000 },
    { sound: "dʒ", from: "j", to: "dg", base: dʒBeforeE, firstSeed: 0, limit: 5_000 },
  ])("an empty realization list disables the inherited English $from → $to closure", ({ sound, from, to, base, firstSeed, limit }) => {
    const english = findExample(word => closureSelection(word, sound)?.selected === from,
      { generator: createGenerator(base), property: `a medial ${from} expanded to ${to}`, options, firstSeed, limit });
    const choice = closureSelection(english.word, sound)!;
    const disabled = { ...doubling, realizations: [] };
    const inherited = createGenerator({ ...base, doubling: disabled });
    const withoutClosure = createGenerator({ ...base, doubling: { ...disabled, medialOnset: ordinaryOnsets } });
    const after = withStageDraws(() => inherited.generateWord(english.options));
    const before = withStageDraws(() => withoutClosure.generateWord(english.options));

    expect(choice.letterRespelled?.form).toBe(to);
    expect(after.value.trace!.graphemeSelections[choice.index]).toMatchObject({ phoneme: sound, selected: from, emitted: from });
    expect(after.value.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(after).toEqual(before);
  });

  it("honors neverDouble for an inherited k → ck realization", () => {
    const english = findExample(word => closureSelection(word, "k")?.selected === "k",
      { generator: legacyGenerator, property: "a medial k expanded to ck", options, firstSeed: 44, limit: 4_000 });
    const choice = closureSelection(english.word, "k")!;
    const restricted = createGenerator({ ...legacyEnglishConfig, doubling: {
      ...doubling, neverDouble: [...doubling.neverDouble, "k"],
    } }).generateWord(english.options);
    const retained = restricted.trace!.graphemeSelections[choice.index];
    expect(retained).toMatchObject({ phoneme: "k", selected: "k", emitted: "k" });
    expect(retained.letterRespelled).toBeUndefined();
    expect(restricted.pronunciation).toBe(english.word.pronunciation);
  });

  it("a failed selection-time roll for ck consumes the slot's only roll", () => {
    const before = findExample(word => word.trace!.graphemeSelections.some(choice =>
      choice.position === "onset" && choice.syllableIndex === 1 && choice.phoneme === "k" &&
      choice.doubling?.reason === "roll-failed"), {
      generator: control, property: "a medial k whose selection-time roll failed", firstSeed: 1_901, limit: 15_000,
      options: { morphology: false },
    });
    const choice = before.word.trace!.graphemeSelections.find(entry =>
      entry.position === "onset" && entry.syllableIndex === 1 && entry.phoneme === "k")!;
    expect(choice.doubling).toMatchObject({ attempted: true, reason: "roll-failed" });
    const beforeDraws = withStageDraws(() => control.generateWord(before.options)).draws;
    const after = withStageDraws(() => generateWord(before.options));
    expect(after.value.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(after.value.written).toEqual(before.word.written);
    expect(after.draws).toEqual(beforeDraws);
    expect(generateWord({ ...before.options, trace: false }).written).toEqual(before.word.written);
  });

  it("keeps the ordinary medial roll when a custom closure targets the same onset", () => {
    const generator = createGenerator({ ...legacyEnglishConfig, doubling: { ...doubling, medialOnset: {
      ...medialOnset, closureSpellings: { nucleusSpellings: medialOnset.nucleusSpellings, forms: [
        { phoneme: "m", from: ["m"], to: "mm", probability: { two: 100, three: 100, longer: 100 } },
      ] },
    } } });
    // The custom closure would write mm, so a single m shows that the ordinary roll decided the slot.
    const { input, before } = searchSeeds({ property: "a medial m left single by its only ordinary roll", limit: 8_000 }, seed => {
      const input = { ...options, seed, trace: true };
      const before = withStageDraws(() => control.generateWord(input));
      const medial = before.value.trace!.graphemeSelections.some(choice =>
        choice.position === "onset" && choice.syllableIndex === 1 && choice.phoneme === "m");
      return medial && stageCount(before.draws, "finalize_root_spelling") === 1 && !before.value.written.clean.includes("mm")
        ? { input, before } : undefined;
    });
    const after = withStageDraws(() => generator.generateWord(input));

    expect(after.value.written).toEqual(before.value.written);
    expect(after.draws).toEqual(before.draws);
    expect(generator.generateWord({ ...input, trace: false }).written).toEqual(before.value.written);
  });

  it.each([0, 100])("a spelling across two phone owners leaves the quota available with an s → st rule at %i%%", chance => {
    const { word: before, options: input } = findExample(word => {
      const owners = word.trace!.orthography!.chars.slice(-2);
      return !!closureSelection(word, "k") && owners.map(owner => owner.char).join("") === "st" &&
        owners[0].unitId !== owners[1].unitId;
    }, { generator: quotaFixture("k", 1), property: "a medial ck in a word ending in st from two owners", options,
      firstSeed: 25_000, limit: 60_000 });
    const profile = quotaFixture("k", 1, [
      { phoneme: "s", from: ["s"], to: "st", probability: { two: chance, three: chance, longer: chance } },
    ]);
    const changed = profile.generateWord(input);
    expect(closureSelection(changed, "k")?.letterRespelled?.form).toBe("ck");
    expect(changed).toEqual(before);
  });

  it("charges both written pairs when a custom closure spells one phone with two doubles", () => {
    const policy = { ...medialOnset, consonants: [], closureSpellings: { ...closure, forms: [
      { phoneme: "tʃ", from: ["ch"], to: "tthh", probability: { two: 100, three: 100, longer: 100 } },
    ] } };
    const profile = (maxPerWord: number) => createGenerator({
      ...legacyEnglishConfig,
      syllableStructure: { ...legacyEnglishConfig.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined },
      writtenFormConstraints: undefined,
      doubling: { ...doubling, medialOnset: policy, maxPerWord },
    });
    const expanded = findExample(word => !!closureSelection(word, "tʃ"),
      { generator: profile(2), options, property: "an intact ch expanded into two doubled pairs", firstSeed: 820, limit: 2_000 });
    const edit = expanded.word.trace!.baseSpelling!.edits.find(entry => entry.rule === rule)!;
    const single = profile(1).generateWord(expanded.options);
    expect(edit).toMatchObject({ before: "ch", after: "tthh" });
    expect(single.written.clean).toBe(expanded.word.written.clean.slice(0, edit.start) + "ch" +
      expanded.word.written.clean.slice(edit.start + edit.after.length));
    expect(closureSelection(single, "tʃ")).toBeUndefined();
    expect(single.pronunciation).toBe(expanded.word.pronunciation);
  });

  it("supports a closure spelling in a profile with no ordinary doubling realizations", () => {
    const profile = createGenerator({ ...legacyEnglishConfig, doubling: {
      ...doubling, realizations: [], medialOnset: {
        ...medialOnset, consonants: [],
        closureSpellings: { nucleusSpellings: { "æ": "a", "ɪ": "i" }, forms: [
          { phoneme: "tʃ", from: ["ch"], to: "tch", probability: { two: 100, three: 100, longer: 100 } },
        ] },
      },
    } });
    const { word } = findExample(candidate => !!closureSelection(candidate, "tʃ"), {
      generator: profile, property: "a ch expanded using only the profile's closure policy", options, limit: 8_000,
    });
    expect(closureSelection(word, "tʃ")).toMatchObject({ selected: "ch", letterRespelled: { form: "tch" } });
    expect(word.written.clean).toContain("tch");
  });

  it("rejects two closure spellings for the same sound and source grapheme", () => {
    const conflicting = { ...closure, forms: [...closure.forms, { ...closure.forms[0], to: "kk" }] };
    expect(() => createGenerator({ ...legacyEnglishConfig, doubling: {
      ...doubling, medialOnset: { ...medialOnset, closureSpellings: conflicting },
    } })).toThrow(/duplicate/i);
  });

  it.each([
    { problem: "missing nucleusSpellings", value: { forms: closure.forms } },
    { problem: "a string instead of a list of source graphemes", value: {
      ...closure, forms: [{ phoneme: "tʃ", from: "ch", to: "tch", probability: { two: 75, three: 75, longer: 75 } }],
    } },
    { problem: "a consonant in the following vowel run", value: {
      ...closure, forms: [{ ...closure.forms[0], beforeVowelLetters: ["er"] }],
    } },
    { problem: "a follower probability outside the percentage range", value: {
      ...closure, forms: [{ ...closure.forms[0], probabilityByVowelLetters: { a: 101 } }],
    } },
    { problem: "a probability for an excluded follower", value: {
      ...closure, forms: [{ ...closure.forms[0], beforeVowelLetters: ["e"], probabilityByVowelLetters: { a: 15 } }],
    } },
    { problem: "an empty list of final tense vowel spellings", value: {
      ...closure, forms: [{ ...closure.forms[0], allowBeforeTenseFinal: { phoneme: "i:", spellings: [] } }],
    } },
    { problem: "a string instead of a following-consonant flag", value: {
      ...closure, forms: [{ ...closure.forms[0], requireFollowingConsonant: "true" }],
    } },
  ])("rejects a closure configuration with $problem at generator creation", ({ value }) => {
    const fromJson = value as unknown as typeof closure;
    expect(() => createGenerator({ ...legacyEnglishConfig, doubling: {
      ...doubling, medialOnset: { ...medialOnset, closureSpellings: fromJson },
    } })).toThrow(/closure|nucleusSpellings/i);
  });

  it("retains the closure in the assembled root and preserves the selected suffix", () => {
    const example = findExample(candidate =>
      candidate.trace?.morphology?.template === "suffixed" && !!closureSelection(candidate, "k"), { generator: legacyGenerator,
      property: "a suffixed root with a medial ck respelling", options: { ...options, morphology: true }, limit: 8_000,
    });
    const before = control.generateWord(example.options);
    const parts = example.word.trace?.morphology?.realization?.emittedParts;
    const oldParts = before.trace?.morphology?.realization?.emittedParts;
    const edit = example.word.trace?.baseSpelling?.edits.find(entry => entry.rule === rule);
    assert.ok(edit && parts && oldParts);
    const oldRoot = oldParts.find(part => part.role === "root")!.text;
    expect(parts).toEqual([
      { role: "root", text: oldRoot.slice(0, edit.start) + "ck" + oldRoot.slice(edit.start + edit.before.length) },
      oldParts.find(part => part.role === "suffix"),
    ]);
    expect(example.word.written.clean).toBe(parts.map(part => part.text).join(""));
    expect(example.word.written.hyphenated.replaceAll("&shy;", "")).toBe(example.word.written.clean);
    expect(example.word.trace?.selection).toEqual(before.trace?.selection);
    expect(example.word.lexical).toEqual(before.lexical);
    expect(example.word.pronunciation).toBe(before.pronunciation);
  });

  it("reserves the doubling introduced by attaching a vowel suffix", () => {
    const { word: expanded, options: input } = findExample(word => {
      const surface = word.trace!.baseSpelling!.surface;
      const root = word.trace!.morphology?.realization?.emittedParts?.find(part => part.role === "root")?.text;
      return !!closureSelection(word, "k") && root === surface + surface.at(-1);
    }, { generator: quotaFixture("k", 2, [], kBeforeA), options: { morphology: true },
      property: "a medial ck in a root whose vowel suffix doubles its final consonant", limit: 15_000 });
    const normal = quotaFixture("k", 1, [], kBeforeA).generateWord(input);
    const parts = expanded.trace!.morphology!.realization!.emittedParts!;
    const beforeParts = normal.trace!.morphology!.realization!.emittedParts!;
    const edit = expanded.trace!.baseSpelling!.edits.find(entry => entry.rule === rule)!;
    const beforeRoot = beforeParts.find(part => part.role === "root")!.text;
    const choice = closureSelection(expanded, "k")!;
    const editEnd = edit.start + edit.before.length;

    const surface = normal.trace!.baseSpelling!.surface;
    expect(beforeRoot).toBe(surface + surface.at(-1));
    expect(normal.trace!.graphemeSelections[choice.index]).toMatchObject({ phoneme: "k", selected: edit.before, emitted: edit.before });
    expect(normal.trace!.graphemeSelections[choice.index].letterRespelled).toBeUndefined();
    expect(beforeRoot.slice(edit.start, editEnd)).toBe(edit.before);
    expect(parts.find(part => part.role === "root")!.text).toBe(beforeRoot.slice(0, edit.start) + "ck" + beforeRoot.slice(editEnd));
    expect(parts.filter(part => part.role !== "root")).toEqual(beforeParts.filter(part => part.role !== "root"));
    expect(normal.trace!.selection).toEqual(expanded.trace!.selection);
    expect(normal.pronunciation).toBe(expanded.pronunciation);
  });

  it("keeps an existing ck for /k/ and leaves its original selection evidence intact", () => {
    const before = findExample(candidate => candidate.trace!.graphemeSelections.some(choice =>
      choice.syllableIndex === 1 && choice.position === "onset" && choice.phoneme === "k" && choice.emitted === "ck"),
    { generator: control, property: "a medial /k/ already emitted as ck", options, limit: 2_000 });
    const after = generateWord(before.options);
    expect(after.written).toEqual(before.word.written);
    expect(after.trace?.graphemeSelections).toEqual(before.word.trace?.graphemeSelections);
    expect(after.trace?.baseSpelling?.edits).toEqual(before.word.trace?.baseSpelling?.edits);
  });

  it.each([
    { kind: "unstressed", base: finalStressed, limit: 12_000 }, { kind: "long", base: legacyEnglishConfig, limit: 5_000 },
  ])("preserves the original medial spelling when the preceding vowel is $kind", ({ kind, base, limit }) => {
    const short = closure.nucleusSpellings;
    const ordinary = withoutClosureSpellings(base);
    const always = createGenerator({ ...base, doubling: { ...doubling, medialOnset: {
      ...medialOnset, closureSpellings: { ...closure, forms: closure.forms.filter(form => form.phoneme === "tʃ")
        .map(form => ({ ...form, probability: { two: 100, three: 100, longer: 100 } })) },
    } } });
    const before = findExample(candidate => {
      const root = candidate.lexical!.root;
      const left = root[0];
      const onset = candidate.trace!.graphemeSelections.find(choice => choice.position === "onset" && choice.syllableIndex === 1);
      const length = candidate.written.clean.length;
      const targets = legacyEnglishConfig.syllableStructure.letterLengthTargets;
      if (left.coda.length || root[1].onset.length !== 1 || root[1].nucleus[0].tense || left.nucleus[0].reduced ||
          onset?.phoneme !== "tʃ" || onset.emitted !== "ch" ||
          scoreLetterLength(length, root.length, targets) !== scoreLetterLength(length + 1, root.length, targets)) return false;
      const vowelForm = candidate.trace!.graphemeSelections[onset.index - 1].emitted;
      return vowelForm.length === 1 && (kind === "unstressed"
        ? left.stress === undefined && short[left.nucleus[0].sound] === vowelForm
        : !!left.stress && left.nucleus[0].tense === true && !short[left.nucleus[0].sound]);
    }, { property: `medial ch after a single written ${kind} vowel`, options, generator: ordinary, limit });
    const after = withStageDraws(() => always.generateWord(before.options));
    const baseline = withStageDraws(() => ordinary.generateWord(before.options));
    expect(after).toEqual(baseline);
  });

  it("keeps the selected spelling of /dʒ/ before an i vowel spelling", () => {
    const beforeI = createGenerator({ ...legacyEnglishConfig, doubling: { ...doubling, medialOnset: {
      ...medialOnset,
      closureSpellings: { ...closure, forms: closure.forms.map(form =>
        form.phoneme === "dʒ" ? { ...form, beforeVowelLetters: ["i"] } : form) },
    } } });
    const example = findExample(candidate => !!closureSelection(candidate, "dʒ"), {
      generator: beforeI, property: "a medial dg if the profile requests it before i", options, limit: 12_000,
    });
    const index = closureSelection(example.word, "dʒ")!.index;
    const english = generateWord(example.options);
    const before = control.generateWord(example.options);
    expect(english.trace!.graphemeSelections[index + 1].selected).toMatch(/^i/);
    expect(english.written).toEqual(before.written);
    expect(english.written.clean).not.toBe(example.word.written.clean);
  });

  it("retains ch when tch would exceed the raw consonant-letter budget", () => {
    const limitedConstraints = {
      ...legacyEnglishConfig.writtenFormConstraints, maxConsonantLetters: 2,
    };
    const limited = createGenerator({ ...legacyEnglishConfig, writtenFormConstraints: limitedConstraints });
    const { before, after } = searchSeeds({ property: "a tch candidate with an otherwise unchanged two-letter budget", limit: 8_000 },
      seed => {
        const request = { ...options, seed, trace: true };
        const ordinary = generateWord(request);
        if (!closureSelection(ordinary, "tʃ")) return undefined;
        const before = control.generateWord(request);
        if (measureSpellingBudgets(before.written.clean, limitedConstraints).exceeded.length) return undefined;
        const after = limited.generateWord(request);
        if (JSON.stringify(before.trace?.selection) !== JSON.stringify(after.trace?.selection)) return undefined;
        return { before, after };
      });
    expect(after.written).toEqual(before.written);
    expect(after.pronunciation).toBe(before.pronunciation);
  });
});
