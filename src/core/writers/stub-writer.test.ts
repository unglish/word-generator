import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord } from "../../index.js";
import type { Syllable } from "../../types.js";
import { BaseSpelling, type SpellingPhone } from "../base-spelling.js";
import { findExample } from "../../test-support/find-example.js";
import { listWriters, registerWriter } from "./registry.js";

const STUB_WRITER_ID = "stub-one-letter";
const MISMATCH_WRITER_ID = "stub-mismatch";
const SEGMENTS = ["onset", "nucleus", "coda"] as const;

function stubLetter(segment: SpellingPhone["segment"]): string {
  return segment === "nucleus" ? "o" : "x";
}

function stubParts(syllables: readonly Syllable[]): string[] {
  return syllables.map((syllable) =>
    SEGMENTS.map((segment) => stubLetter(segment).repeat(syllable[segment].length)).join(""));
}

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

/** What the generator last told a stub writer about the root's prefix. */
let lastPrefixed: boolean | undefined;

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
      write: ({ syllables, trace, prefixed }) => {
        lastPrefixed = prefixed;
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

registerStub(STUB_WRITER_ID, (phone) => stubLetter(phone.segment));
registerStub(MISMATCH_WRITER_ID, (phone) => stubLetter(phone.segment), (clean) => clean.toUpperCase());

const stub = createGenerator({ ...englishConfig, writer: STUB_WRITER_ID });
const mismatch = createGenerator({ ...englishConfig, writer: MISMATCH_WRITER_ID });

describe("writer seam", () => {
  it("spells English with the pair trigram writer", () => {
    expect(englishConfig.writer).toBe("fitted-pair-trigram");
    expect(generateWord({ seed: 604_401, trace: true }).trace?.writer).toBe("fitted-pair-trigram");
  });

  it("rejects an unknown writer and lists the registered ones", () => {
    expect(listWriters()).toEqual(expect.arrayContaining(["fitted-pair-trigram", STUB_WRITER_ID]));
    expect(() => createGenerator({ ...englishConfig, writer: "missing" })).toThrow(
      /Unknown writer "missing"\. Registered: .*fitted-pair-trigram.*stub-one-letter/,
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

  it("tells the writer whether a prefix stands before the root (#487)", () => {
    const told = Array.from({ length: 200 }, (_, seed) => {
      const { trace } = stub.generateWord({ seed, trace: true });
      return { prefixed: !!lastPrefixed, prefix: trace!.morphology?.prefix !== undefined };
    });
    expect(told.some(({ prefix }) => prefix)).toBe(true);
    expect(told.filter(({ prefixed, prefix }) => prefixed !== prefix)).toEqual([]);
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
