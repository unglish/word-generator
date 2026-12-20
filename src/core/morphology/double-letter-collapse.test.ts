import { describe, expect, it } from "vitest";

import { englishConfig, generateWord } from "../../index.js";
import type { Word } from "../../types.js";
import { findExample } from "../../test-support/find-example.js";
import { applyBoundaryTransforms } from "./attach.js";

// Issue #474: a root-final double consonant plus a suffix starting with it
// wrote three letters (melillly = ll + ly). English: full + ly → fully.

const CONSONANT_TRIPLE = /([^aeiou])\1\1/;

function suffixTransforms(written: string) {
  const suffix = englishConfig.morphology!.suffixes.find((s) => s.written === written);
  return suffix!.boundaryTransforms!;
}

/** Root spelled before morphology, and the planned suffix's spelling. */
function rootAndSuffix(word: Word): { base: string; suffix: string } | undefined {
  const base = word.trace!.baseSpelling?.surface;
  const suffix = word.trace!.morphology?.realization?.suffix?.resolved.written;
  return base && suffix ? { base, suffix } : undefined;
}

describe("double consonant before a same-letter suffix (#474)", () => {
  it("collapses the root's double into the suffix", () => {
    expect(applyBoundaryTransforms("full", suffixTransforms("ly"))).toBe("ful");
    expect(applyBoundaryTransforms("staff", suffixTransforms("ful"))).toBe("staf");
    expect(applyBoundaryTransforms("press", suffixTransforms("sion"))).toBe("pres");
    // A single final letter and a different suffix letter are untouched.
    expect(applyBoundaryTransforms("cool", suffixTransforms("ly"))).toBe("cool");
    expect(applyBoundaryTransforms("full", suffixTransforms("ness"))).toBe("full");
  });

  it("writes two letters, not three, in a generated word", () => {
    const { word, options } = findExample((w) => {
      const parts = rootAndSuffix(w);
      return !!parts && !/[aeiou]/.test(parts.suffix[0]) && parts.base.endsWith(parts.suffix[0].repeat(2));
    }, { property: "a root double consonant before a same-letter suffix", limit: 20_000 });
    const { base, suffix } = rootAndSuffix(word)!;
    expect(word.written.clean, base).not.toMatch(CONSONANT_TRIPLE);
    expect(word.written.clean, base).toContain(`${base.slice(0, -1)}${suffix}`);
    expect(generateWord({ ...options, trace: false }).written.clean).toBe(word.written.clean);
  });
});
