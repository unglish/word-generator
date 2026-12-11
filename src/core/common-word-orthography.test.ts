import { describe, expect, it } from "vitest";

import { buildGraphemeMaps } from "../elements/graphemes/index.js";
import { createWrittenFormGenerator } from "./write.js";
import { createGapSpellingApplicator } from "./gap-spelling.js";
import { TraceCollector } from "./trace.js";
import type { Grapheme, MorphologyTemplate, Phoneme, Syllable, WordGenerationContext } from "../types.js";
import { legacyEnglishConfig } from "../test-support/legacy-english.js";

function clonePhoneme(sound: string): Phoneme {
  const phoneme = legacyEnglishConfig.phonemes.find((entry) => entry.sound === sound);
  if (!phoneme) {
    throw new Error(`Missing phoneme "${sound}" in legacyEnglishConfig`);
  }
  return { ...phoneme };
}

function cloneGrapheme(
  phoneme: string,
  form: string,
  predicate?: (entry: Grapheme) => boolean,
): Grapheme {
  const grapheme = legacyEnglishConfig.graphemes.find((entry) =>
    entry.phoneme === phoneme
    && entry.form === form
    && (predicate ? predicate(entry) : true)
  );
  if (!grapheme) {
    throw new Error(`Missing grapheme ${phoneme}>${form} in legacyEnglishConfig`);
  }
  return {
    ...grapheme,
    condition: grapheme.condition ? JSON.parse(JSON.stringify(grapheme.condition)) : undefined,
  };
}

/** Every entry for a spelling that the inventory splits by context (bare s). */
function cloneGraphemes(phoneme: string, form: string): Grapheme[] {
  return legacyEnglishConfig.graphemes
    .filter((entry) => entry.phoneme === phoneme && entry.form === form)
    .map((entry) => cloneGrapheme(phoneme, form, (candidate) => candidate === entry));
}

function makeSyllable(onset: string[], nucleus: string[], coda: string[]): Syllable {
  return {
    onset: onset.map(clonePhoneme),
    nucleus: nucleus.map(clonePhoneme),
    coda: coda.map(clonePhoneme),
  };
}

function makeScopedConfig(graphemes: Grapheme[]) {
  return {
    ...legacyEnglishConfig,
    graphemes,
    graphemeMaps: buildGraphemeMaps(graphemes).graphemeMaps,
  };
}

function writeWord(
  graphemes: Grapheme[],
  syllables: Syllable[],
  rand = () => 0,
  plannedMorphologyTemplate: MorphologyTemplate = "bare",
) {
  const config = makeScopedConfig(graphemes);
  const trace = new TraceCollector();
  const applyGapSpellings = createGapSpellingApplicator(config);
  const context: WordGenerationContext = {
    rand,
    trace,
    syllableCount: syllables.length,
    currSyllableIndex: 0,
    word: {
      syllables,
      pronunciation: "",
      written: { clean: "", hyphenated: "" },
    },
  };
  const baseSpelling = createWrittenFormGenerator(config)(context);
  if (plannedMorphologyTemplate === "bare") {
    applyGapSpellings(context, baseSpelling);
  }
  return {
    word: context.word,
    trace,
  };
}

function hasRepair(trace: TraceCollector, rule: string) {
  return trace.repairs.some((entry) => entry.rule === rule);
}

describe("common-word orthography coverage", () => {
  it("supports gap spellings for bare-final-e function words", () => {
    const cases = [
      { word: "be", onset: "b", rule: "gapSpelling:be" },
      { word: "he", onset: "h", rule: "gapSpelling:he" },
      { word: "me", onset: "m", rule: "gapSpelling:me" },
      { word: "we", onset: "w", rule: "gapSpelling:we" },
    ] as const;

    for (const { word, onset, rule } of cases) {
      const result = writeWord(
        [
          cloneGrapheme(onset, onset),
          cloneGrapheme("i:", "ea"),
        ],
        [makeSyllable([onset], ["i:"], [])],
      );

      expect(result.word.written.clean).toBe(word);
      expect(hasRepair(result.trace, rule)).toBe(true);
    }
  });

  it("supports gap spellings for would/could spellings", () => {
    const would = writeWord(
      [
        cloneGrapheme("w", "w"),
        cloneGrapheme("ʊ", "u"),
        cloneGrapheme("d", "d"),
      ],
      [makeSyllable(["w"], ["ʊ"], ["d"])],
    );
    const could = writeWord(
      [
        cloneGrapheme("k", "c", entry => !entry.condition?.leftGraphemeContext),
        cloneGrapheme("ʊ", "u"),
        cloneGrapheme("d", "d"),
      ],
      [makeSyllable(["k"], ["ʊ"], ["d"])],
    );

    expect(would.word.written.clean).toBe("would");
    expect(could.word.written.clean).toBe("could");
    expect(hasRepair(would.trace, "gapSpelling:would")).toBe(true);
    expect(hasRepair(could.trace, "gapSpelling:could")).toBe(true);
  });

  it("supports gap spellings for wh common words without broad /w/ -> wh weighting", () => {
    const which = writeWord(
      [
        cloneGrapheme("w", "w"),
        cloneGrapheme("ɪ", "i"),
        cloneGrapheme("tʃ", "ch"),
      ],
      [makeSyllable(["w"], ["ɪ"], ["tʃ"])],
    );
    const when = writeWord(
      [
        cloneGrapheme("w", "w"),
        cloneGrapheme("ɛ", "e"),
        cloneGrapheme("n", "n"),
      ],
      [makeSyllable(["w"], ["ɛ"], ["n"])],
    );
    const what = writeWord(
      [
        cloneGrapheme("w", "w"),
        cloneGrapheme("ɑ", "a"),
        cloneGrapheme("t", "t"),
      ],
      [makeSyllable(["w"], ["ɑ"], ["t"])],
    );

    expect(which.word.written.clean).toBe("which");
    expect(when.word.written.clean).toBe("when");
    expect(what.word.written.clean).toBe("what");
    expect(hasRepair(which.trace, "gapSpelling:which")).toBe(true);
    expect(hasRepair(when.trace, "gapSpelling:when")).toBe(true);
    expect(hasRepair(what.trace, "gapSpelling:what")).toBe(true);
  });

  it("supports who via a gap spelling", () => {
    const result = writeWord(
      [
        cloneGrapheme("h", "h"),
        cloneGrapheme("u", "u"),
        cloneGrapheme("u", "oo"),
      ],
      [makeSyllable(["h"], ["u"], [])],
    );

    expect(result.word.written.clean).toBe("who");
    expect(result.trace.graphemeSelections.some((entry) => entry.phoneme === "h" && entry.selected === "h")).toBe(true);
    expect(hasRepair(result.trace, "gapSpelling:who")).toBe(true);
  });

  it("supports the new rhotic spellings for their/first classes", () => {
    const their = writeWord(
      [
        cloneGrapheme("ð", "th"),
        cloneGrapheme("ɚ", "eir"),
        cloneGrapheme("ɚ", "er"),
      ],
      [makeSyllable(["ð"], ["ɚ"], [])],
    );
    const first = writeWord(
      [
        cloneGrapheme("f", "f"),
        cloneGrapheme("ɚ", "ir"),
        cloneGrapheme("ɚ", "er"),
        ...cloneGraphemes("s", "s"),
        cloneGrapheme("t", "t"),
      ],
      [makeSyllable(["f"], ["ɚ"], ["s", "t"])],
    );

    expect(their.word.written.clean).toBe("their");
    expect(first.word.written.clean).toBe("first");
    expect(their.trace.graphemeSelections.some((entry) => entry.phoneme === "ɚ" && entry.selected === "eir")).toBe(true);
    expect(first.trace.graphemeSelections.some((entry) => entry.phoneme === "ɚ" && entry.selected === "ir")).toBe(true);
  });

  it("keeps eir limited to open final syllables", () => {
    const third = writeWord(
      [
        cloneGrapheme("ð", "th"),
        cloneGrapheme("ɚ", "eir"),
        cloneGrapheme("ɚ", "er"),
        cloneGrapheme("d", "d"),
      ],
      [makeSyllable(["ð"], ["ɚ"], ["d"])],
    );
    const thirst = writeWord(
      [
        cloneGrapheme("ð", "th"),
        cloneGrapheme("ɚ", "eir"),
        cloneGrapheme("ɚ", "er"),
        ...cloneGraphemes("s", "s"),
        cloneGrapheme("t", "t"),
      ],
      [makeSyllable(["ð"], ["ɚ"], ["s", "t"])],
    );

    expect(third.word.written.clean).not.toBe("theird");
    expect(thirst.word.written.clean).not.toBe("theirst");
    expect(third.trace.graphemeSelections.some((entry) => entry.phoneme === "ɚ" && entry.selected === "eir")).toBe(false);
    expect(thirst.trace.graphemeSelections.some((entry) => entry.phoneme === "ɚ" && entry.selected === "eir")).toBe(false);
  });

  it("supports gap spellings for short common-word spellings", () => {
    const to = writeWord(
      [
        cloneGrapheme("t", "t"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["t"], ["u"], [])],
    );
    const two = writeWord(
      [
        cloneGrapheme("t", "t"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["t"], ["u"], [])],
      () => 0.99,
    );
    const doWord = writeWord(
      [
        cloneGrapheme("d", "d"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["d"], ["u"], [])],
    );
    const you = writeWord(
      [
        cloneGrapheme("j", "y"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["j"], ["u"], [])],
    );
    const any = writeWord(
      [
        cloneGrapheme("ɛ", "e"),
        cloneGrapheme("n", "n"),
        cloneGrapheme("i:", "ea"),
      ],
      [
        makeSyllable([], ["ɛ"], []),
        makeSyllable(["n"], ["i:"], []),
      ],
    );
    const people = writeWord(
      [
        cloneGrapheme("p", "p"),
        cloneGrapheme("i:", "e"),
        cloneGrapheme("ə", "a"),
        cloneGrapheme("l", "l"),
      ],
      [
        makeSyllable(["p"], ["i:"], []),
        makeSyllable(["p"], ["ə"], ["l"]),
      ],
    );

    expect(to.word.written.clean).toBe("to");
    expect(two.word.written.clean).toBe("two");
    expect(doWord.word.written.clean).toBe("do");
    expect(you.word.written.clean).toBe("you");
    expect(any.word.written.clean).toBe("any");
    expect(people.word.written.clean).toBe("people");
    expect(any.word.written.hyphenated).toBe("a&shy;ny");
    expect(people.word.written.hyphenated).toBe("peo&shy;ple");
    expect(hasRepair(to.trace, "gapSpelling:to")).toBe(true);
    expect(hasRepair(two.trace, "gapSpelling:two")).toBe(true);
    expect(hasRepair(doWord.trace, "gapSpelling:do")).toBe(true);
    expect(hasRepair(you.trace, "gapSpelling:you")).toBe(true);
    expect(hasRepair(any.trace, "gapSpelling:any")).toBe(true);
    expect(hasRepair(people.trace, "gapSpelling:people")).toBe(true);
    expect(to.trace.repairs.find((entry) => entry.rule === "gapSpelling:to")?.detail).toBe("targetLayer:grapheme");
    expect(people.trace.repairs.find((entry) => entry.rule === "gapSpelling:people")?.detail).toBe("targetLayer:spellingRule");
  });

  it("does not leak gap spellings into broader phoneme classes", () => {
    const send = writeWord(
      [
        ...cloneGraphemes("s", "s"),
        cloneGrapheme("ɛ", "e"),
        cloneGrapheme("n", "n"),
        cloneGrapheme("d", "d"),
      ],
      [makeSyllable(["s"], ["ɛ"], ["n", "d"])],
    );
    const stu = writeWord(
      [
        ...cloneGraphemes("s", "s"),
        cloneGrapheme("t", "t"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["s", "t"], ["u"], [])],
    );
    const nyu = writeWord(
      [
        cloneGrapheme("n", "n"),
        cloneGrapheme("j", "y"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["n", "j"], ["u"], [])],
    );

    expect(send.word.written.clean).toBe("send");
    expect(stu.word.written.clean).toBe("stu");
    expect(nyu.word.written.clean).toBe("nyu");
  });

  it("skips bare-word gap spellings when morphology will affix the root", () => {
    const result = writeWord(
      [
        cloneGrapheme("j", "y"),
        cloneGrapheme("u", "u"),
      ],
      [makeSyllable(["j"], ["u"], [])],
      () => 0,
      "prefixed",
    );

    expect(result.word.written.clean).toBe("yu");
    expect(hasRepair(result.trace, "gapSpelling:you")).toBe(false);
  });
});
