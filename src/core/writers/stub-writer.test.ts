/**
 * The writer seam (#604 W1): second writers, registered only here, run end to
 * end through the public generator with no change to core code. The one-letter
 * stub shows the plumbing with a spelling no later stage edits. The plain stub
 * writes real letters, so the pipeline's later spelling stages edit its output.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../../index.js";
import { legacyEnglishConfig } from "../../config/english.js";
import type { Syllable } from "../../types.js";
import { BaseSpelling, type SpellingPhone } from "../base-spelling.js";
import { findExample } from "../../test-support/find-example.js";
import { DEFAULT_WRITER_ID, listWriters, registerWriter } from "./registry.js";

const STUB_WRITER_ID = "stub-one-letter";
const PLAIN_WRITER_ID = "stub-plain";
const MISMATCH_WRITER_ID = "stub-mismatch";
const SEGMENTS = ["onset", "nucleus", "coda"] as const;
/** Trace rules of the spelling stages that run after any writer. */
const LATER_STAGE_RULE = /^(gapSpelling|medialOnsetDoubling|medialClosureSpelling)/;

/** One fixed letter per phone. Neither letter is one the medial doubler can double. */
function stubLetter(segment: SpellingPhone["segment"]): string {
  return segment === "nucleus" ? "o" : "x";
}

/** The stub's spelling of each syllable. */
function stubParts(syllables: readonly Syllable[]): string[] {
  return syllables.map((syllable) =>
    SEGMENTS.map((segment) => stubLetter(segment).repeat(syllable[segment].length)).join(""));
}

/**
 * Phones in the order the pipeline's later stages expect: syllable by
 * syllable, onset then nucleus then coda, with ids equal to their position.
 */
function spellingPhones(syllables: readonly Syllable[]): SpellingPhone[] {
  const phones: SpellingPhone[] = [];
  syllables.forEach((syllable, syllableIndex) => {
    for (const segment of SEGMENTS) {
      syllable[segment].forEach((phoneme, segmentIndex) => {
        phones.push({
          id: phones.length, part: "root", syllableIndex, segment, segmentIndex, soundAtSpelling: phoneme.sound,
        });
      });
    }
  });
  return phones;
}

/**
 * A writer that spells each phone with `formOf`. `letters` may change the
 * letters it returns, to break the seam's contract.
 */
function registerStub(
  id: string,
  formOf: (phone: SpellingPhone) => string,
  letters: (clean: string) => string = (clean) => clean,
): void {
  registerWriter({
    id,
    configFromLanguage: () => undefined,
    create: () => ({
      id,
      write: ({ syllables, trace }) => {
        const spelling = new BaseSpelling(spellingPhones(syllables), !!trace);
        const parts = syllables.map(() => "");
        for (const phone of spelling.current().phones) {
          const form = formOf(phone);
          spelling.appendChoice(phone.id, form, form);
          parts[phone.syllableIndex] += form;
        }
        return { written: { clean: letters(parts.join("")), hyphenated: parts.join("&shy;") }, spelling };
      },
    }),
  });
}

/** Each sound's most frequent English spelling. */
const plainForms = new Map<string, { form: string; frequency: number }>();
for (const { phoneme, form, frequency } of englishConfig.graphemes) {
  if (form && (plainForms.get(phoneme)?.frequency ?? -1) < frequency) plainForms.set(phoneme, { form, frequency });
}

registerStub(STUB_WRITER_ID, (phone) => stubLetter(phone.segment));
registerStub(PLAIN_WRITER_ID, (phone) => {
  const plain = plainForms.get(phone.soundAtSpelling);
  if (!plain) throw new Error(`No English spelling for /${phone.soundAtSpelling}/`);
  return plain.form;
});

registerStub(MISMATCH_WRITER_ID, (phone) => stubLetter(phone.segment), (clean) => clean.toUpperCase());

// Gap spellings replace an exact bare match whatever the writer wrote, so the
// one-letter stub's exact assertions run without them.
const stub = createGenerator({ ...englishConfig, writer: STUB_WRITER_ID, gapSpellings: [] });
// English has neither gap spellings nor the medial onset doubler (#604 W6);
// the plain stub takes them from the legacy config, so both stages run on it.
const plain = createGenerator({ ...legacyEnglishConfig, writer: PLAIN_WRITER_ID });
const mismatch = createGenerator({ ...englishConfig, writer: MISMATCH_WRITER_ID, gapSpellings: [] });

describe("writer seam (#604 W1)", () => {
  it("spells English with the pair trigram, and a config that names no writer with legacy", () => {
    expect(englishConfig.writer).toBe("fitted-pair-trigram");
    expect(generateWord({ seed: 604_001, trace: true }).trace?.writer).toBe("fitted-pair-trigram");
    expect(DEFAULT_WRITER_ID).toBe("legacy");
    const config = { ...legacyEnglishConfig };
    delete config.writer;
    const omitted = createGenerator(config).generateWord({ seed: 604_001, trace: true });
    expect(omitted).toEqual(createGenerator(legacyEnglishConfig).generateWord({ seed: 604_001, trace: true }));
  });

  it("rejects an unknown writer and lists the registered ones", () => {
    expect(listWriters()).toEqual(expect.arrayContaining(["legacy", STUB_WRITER_ID]));
    expect(() => createGenerator({ ...englishConfig, writer: "missing" })).toThrow(
      /Unknown writer "missing"\. Registered: .*legacy.*stub-one-letter/,
    );
  });

  it("rejects a writer whose letters and base spelling disagree", () => {
    for (const trace of [false, true]) {
      expect(() => mismatch.generateWord({ seed: 604_003, trace })).toThrow(
        /^Writer "stub-mismatch" returned "[OX]+", but its base spelling spells "[ox]+"\.$/,
      );
    }
  });

  it("spells a bare word with the stub writer, traced or not", () => {
    const options = { seed: 604_002, morphology: false };
    const traced = stub.generateWord({ ...options, trace: true });
    const root = traced.lexical!.root;
    expect(traced.trace?.writer).toBe(STUB_WRITER_ID);
    expect(traced.written.clean).toBe(stubParts(root).join(""));
    expect(traced.written.hyphenated).toBe(stubParts(root).join("&shy;"));
    expect(traced.trace?.baseSpelling?.surface).toBe(traced.written.clean);
    expect(stub.generateWord(options).written).toEqual(traced.written);
  });

  it("spells an affixed word's root with the stub writer, traced or not", () => {
    const { word, options } = findExample(
      (candidate) => candidate.trace?.morphology?.realization?.emittedParts
        .some((part) => part.role !== "root" && part.text !== "") ?? false,
      { property: "an affixed word from the stub writer", limit: 50, generator: stub },
    );
    const parts = word.trace!.morphology!.realization!.emittedParts;
    expect(word.trace?.writer).toBe(STUB_WRITER_ID);
    expect(parts.find((part) => part.role === "root")?.text).toBe(stubParts(word.lexical!.root).join(""));
    expect(word.written.clean).toBe(parts.map((part) => part.text).join(""));
    expect(stub.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it("lets the later spelling stages edit a second writer's real letters", () => {
    const { word, options } = findExample(
      (candidate) => candidate.trace?.repairs.some((repair) => LATER_STAGE_RULE.test(repair.rule)) ?? false,
      { property: "a plain-stub word that a later spelling stage edited", limit: 600, generator: plain },
    );
    expect(word.trace?.writer).toBe(PLAIN_WRITER_ID);
    expect(plain.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it("keeps the plain stub's traced, untraced and base spellings in step", () => {
    for (let seed = 0; seed < 300; seed++) {
      const traced = plain.generateWord({ seed, trace: true });
      expect(plain.generateWord({ seed }).written, `seed ${seed}`).toEqual(traced.written);
      const bare = plain.generateWord({ seed, trace: true, morphology: false });
      expect(bare.trace?.baseSpelling?.surface, `bare seed ${seed}`).toBe(bare.written.clean);
    }
  });
});
