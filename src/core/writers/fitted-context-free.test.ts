/**
 * The context-free fitted writer (#604 W4 control): it runs through the
 * public generator under its own config, keeps the seam's contract, and draws
 * letter groups at the table's rates. English's default writer stays `legacy`;
 * `golden-output.test.ts` keeps its output byte-identical.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import type { Phoneme, Syllable } from "../../types.js";
import { createSeededRng } from "../../utils/random.js";
import "./builtin.js";
import { FITTED_CONTEXT_FREE_WRITER_ID } from "./fitted-context-free.js";
import { loadFittedWriterTable } from "./fitted-writer-data.js";
import { fittedContextFreeConfigFromLanguage } from "./language-adapters.js";
import { createWriterFromLanguage, DEFAULT_WRITER_ID, writeRoot } from "./registry.js";

/** The control's config: English with this writer, and no pipeline stage that respells what it wrote. */
const doubling = { ...englishConfig.doubling! };
delete doubling.medialOnset;
const controlConfig: LanguageConfig = {
  ...englishConfig, writer: FITTED_CONTEXT_FREE_WRITER_ID, gapSpellings: [], doubling,
};
const control = createGenerator(controlConfig);
const writer = createWriterFromLanguage(controlConfig);
const table = loadFittedWriterTable();

const phonemes = new Map(englishConfig.phonemes.map((phoneme) => [phoneme.sound, phoneme]));
const phoneme = (sound: string): Phoneme => {
  const found = phonemes.get(sound);
  if (!found) throw new Error(`No English phoneme /${sound}/`);
  return found;
};
const syllable = (onset: string[], nucleus: string, coda: string[]): Syllable =>
  ({ onset: onset.map(phoneme), nucleus: [phoneme(nucleus)], coda: coda.map(phoneme), stress: "ˈ" });

/** The letters each phone of `root` got, over `draws` seeds. */
function unitLetters(root: Syllable[], draws: number): string[][] {
  return Array.from({ length: draws }, (_, seed) =>
    writeRoot(writer, { syllables: root, rand: createSeededRng(seed) }).spelling.current().units.map((unit) => unit.selected));
}

/** Expect `letters`' observed share among `observed` within five standard errors of `expected`. */
function expectShare(observed: string[], letters: string, expected: number) {
  const share = observed.filter((form) => form === letters).length / observed.length;
  const tolerance = 5 * Math.sqrt(expected * (1 - expected) / observed.length);
  expect(Math.abs(share - expected), `share of "${letters}": ${share} against ${expected}`).toBeLessThanOrEqual(tolerance);
}

describe("fitted context-free writer (#604 W4)", () => {
  it("is registered but never the default", () => {
    expect(englishConfig.writer).toBe(DEFAULT_WRITER_ID);
    expect(DEFAULT_WRITER_ID).not.toBe(FITTED_CONTEXT_FREE_WRITER_ID);
    expect(control.generateWord({ seed: 604_401, trace: true }).trace?.writer).toBe(FITTED_CONTEXT_FREE_WRITER_ID);
  });

  it("gives the same words for the same seed", () => {
    const again = createGenerator(controlConfig);
    for (let seed = 0; seed < 50; seed++) {
      expect(again.generateWord({ seed, trace: true }), `seed ${seed}`).toEqual(control.generateWord({ seed, trace: true }));
    }
  });

  it("keeps its letters, base spelling and traced output in step", () => {
    for (let seed = 0; seed < 300; seed++) {
      const traced = control.generateWord({ seed, trace: true });
      expect(control.generateWord({ seed }).written, `seed ${seed}`).toEqual(traced.written);
      const bare = control.generateWord({ seed, trace: true, morphology: false });
      expect(bare.trace?.baseSpelling?.surface, `bare seed ${seed}`).toBe(bare.written.clean);
    }
  });

  it("spells one unit per sound, in order, without changing its input", () => {
    for (let seed = 0; seed < 300; seed++) {
      const root = control.generateWord({ seed, morphology: false }).lexical!.root;
      const before = structuredClone(root);
      const { written, spelling } = writeRoot(writer, { syllables: root, rand: createSeededRng(seed) });
      expect(root).toEqual(before);
      const { phones, units } = spelling.current();
      const sounds = root.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound));
      expect(phones.map((phone) => phone.soundAtSpelling)).toEqual(sounds);
      expect(units.map((unit) => unit.choiceId)).toEqual(phones.map((phone) => phone.id));
      expect(units.map((unit) => unit.selected).join("")).toBe(written.clean);
      expect(written.hyphenated.split("&shy;")).toHaveLength(root.length);
      expect(written.hyphenated.replaceAll("&shy;", "")).toBe(written.clean);
    }
  });

  it("draws one-sound letter groups at the table's rates", () => {
    const draws = 4000;
    for (const [root, index, sound] of [
      [[syllable([], "ɪ", ["k"])], 1, "k"],
      [[syllable([], "ɪ", ["s"])], 1, "s"],
      [[syllable([], "i:", [])], 0, "i:"],
      [[syllable([], "ə", [])], 0, "ə"],
    ] as const) {
      const counts = Object.entries(table.sounds[sound]);
      const total = counts.reduce((sum, [, count]) => sum + count, 0);
      const observed = unitLetters([...root], draws).map((units) => units[index]);
      for (const [letters, count] of counts.slice(0, 3)) expectShare(observed, letters, count / total);
    }
  });

  it("spells a two-sound sequence with one pair at the table's rate", () => {
    const { split, joint } = table.sequences["k s"];
    const jointTotal = Object.values(joint).reduce((sum, count) => sum + count, 0);
    // /ɪ k s/: the second unit is empty exactly when one pair spells /k s/.
    const observed = unitLetters([syllable([], "ɪ", ["k", "s"])], 4000).map((units) => units[2] === "" ? "joint" : "split");
    expectShare(observed, "joint", jointTotal / (jointTotal + split));
  });

  it("spells a sound the table lacks with the inventory's most frequent spelling", () => {
    const { fallback } = fittedContextFreeConfigFromLanguage(englishConfig);
    expect(Object.keys(fallback).filter((sound) => table.sounds[sound])).toEqual([]);
    expect(fallback["ɜ"]).toBe("e");
    // The writer does not check slots, so each sound can stand alone.
    for (const { sound } of englishConfig.phonemes) {
      const { written } = writeRoot(writer, { syllables: [syllable([], sound, [])], rand: createSeededRng(1) });
      expect(written.clean, `/${sound}/`).not.toBe("");
    }
  });
});
