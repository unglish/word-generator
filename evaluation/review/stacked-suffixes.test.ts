import { expect, it } from "vitest";
import { syllabify } from "../corpus/roots.js";
import { basesOf, countStackedSuffixes } from "../corpus/stacked-suffixes.js";
import { unsplitRoot as root } from "./corpus-fixtures.js";

const FREQUENCIES = { ed: 4000, er: 1200, ful: 100, ity: 140, ize: 80, ly: 770, s: 9000, tion: 14 };

it.each([
  ["beauties", "s", "beauty"], ["witnesses", "s", "witness"], ["idolized", "ed", "idolize"], ["likelier", "er", "likely"],
  ["travelled", "ed", "travel"], ["viability", "ity", "viable"], ["fully", "ly", "full"], ["ably", "ly", "able"],
])("finds the word that %s adds -%s to", (word, suffix, base) => {
  expect(basesOf(word, suffix)).toContain(base);
});

it("does not take -s off a word in -ss", () => {
  expect(basesOf("carelessness", "s")).toEqual([]);
});

it("counts left-out words by both suffixes and by the root's length", () => {
  const roots = syllabify([
    root("paint", "P EY1 N T", "painter"), root("farm", "F AA1 R M", "farmer"), root("garden", "G AA1 R D AH0 N", "gardener"),
    root("lap", "L AE1 P", "laps"), root("we", "W IY1", "weed"), root("na", "N EY1", "nation"), root("hope", "HH OW1 P", "hopeful"),
  ]);
  const words = ["painters", "farmers", "gardeners",
    // Already counted, not a suffix on a suffix, or too few to trust.
    "painter", "lapsed", "weeds", "nations", "hopefully", "paints"];
  expect(countStackedSuffixes(words, roots, FREQUENCIES)).toEqual({ pairs: { er: { s: 3 } }, rootSyllables: { 1: 2, 2: 1 } });
});
