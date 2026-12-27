import { describe, expect, it } from "vitest";
import { isConsonantLetter, isVowelChar } from "./letters.js";

describe("contextual letter classification", () => {
  it.each(["fly", "quickly", "y", "FLY"])("counts terminal y in %s as a vowel", word => {
    const index = word.length - 1;
    expect(isVowelChar(word[index], index, word)).toBe(true);
    expect(isConsonantLetter(word[index], index, word)).toBe(false);
  });

  it.each(["yet", "yawn", "YET", "beyond"])("keeps y before a vowel consonantal in %s", word => {
    const index = word.toLowerCase().indexOf("y");
    expect(isVowelChar(word[index], index, word)).toBe(false);
    expect(isConsonantLetter(word[index], index, word)).toBe(true);
  });

  it.each(["gym", "myth"])("keeps medial vocalic y in %s", word => {
    const index = word.indexOf("y");
    expect(isVowelChar(word[index], index, word)).toBe(true);
  });

  it.each(["wet", "cow", "WET"])("keeps w consonantal in %s", word => {
    const index = word.toLowerCase().indexOf("w");
    expect(isVowelChar(word[index], index, word)).toBe(false);
    expect(isConsonantLetter(word[index], index, word)).toBe(true);
  });
});
