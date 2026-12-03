import { describe, expect, it } from "vitest";
import { BaseSpelling, type SpellingPhone } from "./base-spelling.js";
import { createMedialClosureQuota } from "./medial-closure-quota.js";

function spelled(...choices: [string, string][]): BaseSpelling {
  const phones = choices.map(([sound], id): SpellingPhone => ({
    id, soundAtSpelling: sound, part: "root", syllableIndex: 0, segment: "coda", segmentIndex: id,
  }));
  const base = new BaseSpelling(phones, false);
  choices.forEach(([, form], id) => base.appendChoice(id, form, form));
  return base;
}

const quota = createMedialClosureQuota((sound, form) => sound === "k" && form === "ck", [
  { phoneme: "tʃ", to: "tch" }, { phoneme: "dʒ", to: "dg" }, { phoneme: "tʃ", to: "tthh" },
]);

describe("sound-owned medial closure quota", () => {
  it("counts each whole spelling and each pair of doubled consonants within one phone", () => {
    expect(quota(spelled(["k", "ck"], ["tʃ", "tch"], ["dʒ", "dg"], ["n", "nn"]))).toBe(4);
    expect(quota(spelled(["s", "ck"], ["d", "dg"], ["æ", "aa"]))).toBe(0);
    expect(quota(spelled(["s", "c"], ["k", "k"], ["t", "t"], ["tʃ", "ch"], ["d", "d"],
      ["g", "g"], ["s", "s"], ["s", "s"]))).toBe(0);
  });

  it("counts hard-letter expansions from their sole source phone", () => {
    const base = spelled(["k", "c"], ["s", "c"]);
    base.edit("word", 1, 1, "ck", "hardLetter:test");
    base.edit("word", 0, 1, "ck", "hardLetter:hard-c");
    expect(quota(base)).toBe(1);
  });

  it("projects a replacement without mutating the live ledger", () => {
    const base = spelled(["tʃ", "ch"]);
    const unit = base.current().units[0];
    expect(quota(base, { start: 0, unit, to: "tthh" })).toBe(2);
    expect(quota(base)).toBe(0);
  });

  it.each([
    { sound: "n", from: "n", after: "nn" },
    { sound: "k", from: "c", after: "ck" },
    { sound: "z", from: "s", after: "zz" },
  ])("charges a suffix's root-final $from → $after in addition to the medial closure", ({ sound, from, after }) => {
    const base = spelled(["k", "k"], ["æ", "a"], [sound, from]);
    const edit = { start: 0, unit: base.current().units[0], to: "ck" };
    expect(quota(base, edit)).toBe(1);
    expect(quota(base, edit, "cka" + after)).toBe(2);
  });

  it("retains distinct owners through a suffix's silent-e deletion", () => {
    const base = spelled(["s", "c"], ["k", "k"], ["i", "e"]);
    expect(quota(base, undefined, "ck")).toBe(0);
  });

  it("declines a projection whose changed letters have several possible owners", () => {
    expect(quota(spelled(["æ", "a"], ["d", "d"], ["g", "g"]), undefined, "azz")).toBe(Infinity);
  });
});
