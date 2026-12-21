import { expect, it } from "vitest";
import { collectInflections, fitInflections, inflectionOf, scoreInflections } from "../corpus/inflection-reference.js";
import { mapCmuTokens } from "../corpus/variety-adapter.js";

it("distinguishes linked inflections from bare, prefixed and derivational endings", () => {
  expect(["sing", "resing", "singing", "sings"].map(word => inflectionOf("sing", word)))
    .toEqual([undefined, undefined, "ing", "s"]);
  expect(["carried", "uncarried", "carries"].map(word => inflectionOf("carry", word))).toEqual(["ed", "ed", "s"]);
  expect(inflectionOf("kind", "kindness")).toBeUndefined();
  expect(inflectionOf("home", "homeless")).toBeUndefined();
  expect(inflectionOf("do", "redoes")).toBe("s");
});

it("counts one vote per surface while keeping a stem's forms in one fold", () => {
  const { observations: rows, rimes } = collectInflections([{
    source: { line: 1, spelling: "stir", label: "stir" },
    phones: mapCmuTokens(["S", "T", "ER1"]),
    surfaces: ["stir", "restir", "stirring", "stirred", "stirs", "stirrer"].map((spelling, line) => ({ spelling, line, stem: "stir" })),
    splits: { "audited-min3": { status: "supplied", syllables: [{ onset: [0, 1], nucleus: [2], coda: [] }] } },
  }]);
  expect(rimes.get("rime M ɚ")).toEqual({
    final: "final M ɚ", total: 4, syllables: new Map([["syllable M s t ɚ", 4]]),
  });
  expect(rows.map(row => row.ending)).toEqual(["ing", "ed", "s"]);
  expect(new Set(rows.map(row => row.fold)).size).toBe(1);
  expect(rows[0].contexts).toContain("syllable M s t ɚ");
});

it("distinguishes primary and secondary final stress on the same sounds in the corpus", () => {
  const { observations } = collectInflections(["EY1", "EY2", "EY0"].map((vowel, line) => ({
    source: { line, spelling: "rotate", label: "rotate" },
    phones: mapCmuTokens(["R", "OW1", "T", vowel, "T"]),
    surfaces: [{ line, spelling: "rotates", stem: "rotate" }],
    splits: { "audited-min3": { status: "supplied", syllables: [
      { onset: [0], nucleus: [1], coda: [] }, { onset: [2], nucleus: [3], coda: [4] },
    ] } },
  })));
  expect(observations.map(row => row.contexts.at(-1))).toEqual([
    "syllable P t eɪ t", "syllable S t eɪ t", "syllable U t eɪ t",
  ]);
});

it("scores unseen pronunciations with only the training folds and backs off sparse contexts", () => {
  const rows = Array.from({ length: 5 }, (_, fold) => ({
    fold, ending: fold === 0 ? "ed" as const : "s" as const, contexts: ["length 2", `stress ${fold}`],
  }));
  rows.push({ fold: 1, ending: "ed", contexts: ["length 2", "stress 1"] });
  expect(fitInflections(rows).counts).toEqual({ "length 2": [2, 4] });
  // Holding out fold zero leaves one target in five. No narrower context is supported.
  const scores = scoreInflections(rows);
  expect(scores[0].n).toBe(1);
  expect(scores[0].global).toBeCloseTo(-Math.log2(1 / 5));
  expect(scores[0].syllable).toBeCloseTo(scores[0].global);
  expect(scores[0]).toMatchObject({ sOnlyN: 0, sOnlyBase: null, sOnlyLimited: null });
  expect(scores.map(row => row.n)).toEqual([1, 2, 1, 1, 1]);
});

it("includes a held-out exception when the training pronunciations supplied only -s", () => {
  const rows = Array.from({ length: 5 }, (_, fold) => ({
    fold, ending: fold === 0 ? "ing" as const : "s" as const, contexts: ["rime U ɪ ŋ"],
  }));
  rows.push({ fold: 1, ending: "ing", contexts: ["rime S eɪ t"] });
  const [exception, mixed] = scoreInflections(rows);
  // The training prior is 1/5. Four -s observations give an odds multiplier of 8/12.
  const p = (32 / 5) / 36;
  const limited = p * (8 / 12);
  expect(exception.sOnlyN).toBe(1);
  expect(exception.sOnlyBase).toBeCloseTo(-Math.log2(p));
  expect(exception.sOnlyLimited).toBeCloseTo(-Math.log2(limited / (limited + 1 - p)));
  expect(mixed.sOnlyN).toBe(0);
});
