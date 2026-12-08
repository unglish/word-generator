/**
 * The writer seam (#604 W1): a second writer, registered only here, runs end
 * to end through the public generator with no change to core code.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../../index.js";
import type { Syllable } from "../../types.js";
import { BaseSpelling, type SpellingPhone } from "../base-spelling.js";
import { findExample } from "../../test-support/find-example.js";
import { DEFAULT_WRITER_ID, listWriters, registerWriter } from "./registry.js";

const STUB_WRITER_ID = "stub-one-letter";
const SEGMENTS = ["onset", "nucleus", "coda"] as const;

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

registerWriter({
  id: STUB_WRITER_ID,
  configFromLanguage: () => undefined,
  create: () => ({
    id: STUB_WRITER_ID,
    write: (context) => {
      const { syllables, written } = context.word;
      const spelling = new BaseSpelling(spellingPhones(syllables), !!context.trace);
      for (const phone of spelling.current().phones) {
        const letter = stubLetter(phone.segment);
        spelling.appendChoice(phone.id, letter, letter);
      }
      const parts = stubParts(syllables);
      written.clean = parts.join("");
      written.hyphenated = parts.join("&shy;");
      if (context.trace) context.trace.baseSpelling = spelling.snapshot();
      return spelling;
    },
  }),
});

const stub = createGenerator({ ...englishConfig, writer: STUB_WRITER_ID });

describe("writer seam (#604 W1)", () => {
  it("spells English with the legacy writer by default", () => {
    expect(englishConfig.writer).toBe(DEFAULT_WRITER_ID);
    expect(generateWord({ seed: 604_001, trace: true }).trace?.writer).toBe("legacy");
    const config = { ...englishConfig };
    delete config.writer;
    const omitted = createGenerator(config).generateWord({ seed: 604_001, trace: true });
    expect(omitted).toEqual(generateWord({ seed: 604_001, trace: true }));
  });

  it("rejects an unknown writer and lists the registered ones", () => {
    expect(listWriters()).toEqual(expect.arrayContaining(["legacy", STUB_WRITER_ID]));
    expect(() => createGenerator({ ...englishConfig, writer: "missing" })).toThrow(
      /Unknown writer "missing"\. Registered: .*legacy.*stub-one-letter/,
    );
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
});
