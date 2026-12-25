import { describe, expect, it } from "vitest";
import { applyBoundaryTransformsDetailed } from "../core/morphology/attach.js";
import { expandAffixes, type AffixFamily, type FamilyAffix } from "./affix-families.js";

const spelling = {
  "drop-e": { rule: { name: "drop-e", match: /e$/, replace: "" }, affixes: /^[aeiou]/ },
  "y-to-i": { rule: { name: "y-to-i", match: /y$/, replace: "i" }, affixes: /^[^i]/ },
  "add-k": { rule: { name: "add-k", match: /c$/, replace: "ck" } },
};
const sounds = { "soften-k": { name: "soften-k", replaceSound: "s" } };
const families = {
  native: { stressEffect: "none", spelling: ["add-k", "y-to-i", "drop-e"] },
  latin: { stressEffect: "attract-preceding", hostCondition: [{ coda: {} }], spelling: ["drop-e"] },
} satisfies Record<string, AffixFamily<keyof typeof spelling>>;
const rules = { spelling, sounds, families };

type TestAffix = FamilyAffix<keyof typeof families, keyof typeof spelling, keyof typeof sounds>;
const suffix = (written: string, settings: Partial<TestAffix> = {}): TestAffix =>
  ({ type: "suffix", family: "native", written, phonemes: [], syllableCount: 0, frequency: 1, ...settings });
const expand = (affix: TestAffix) => expandAffixes(rules, [affix])[0];
const spellingNames = (affix: TestAffix) => expand(affix).boundaryTransforms?.map((rule) => rule.name);

describe("expandAffixes", () => {
  it("gives an affix its family's settings and no family-only fields", () => {
    expect(expand(suffix("al", { family: "latin", sounds: ["soften-k"] }))).toEqual({
      type: "suffix", written: "al", phonemes: [], syllableCount: 0, frequency: 1,
      stressEffect: "attract-preceding", hostCondition: [{ coda: {} }],
      boundaryTransforms: [spelling["drop-e"].rule], morphophonemicRules: [sounds["soften-k"]],
    });
  });

  it("keeps an affix's own setting, even an empty one", () => {
    const own = expand(suffix("ize", { family: "latin", stressEffect: "none", hostCondition: undefined }));
    expect(own).toMatchObject({ stressEffect: "none", hostCondition: undefined });
  });

  it("applies family spelling rules in the shared order, only where the affix's spelling fits", () => {
    expect(spellingNames(suffix("ed"))).toEqual(["drop-e", "y-to-i", "add-k"]);
    expect(spellingNames(suffix("ing"))).toEqual(["drop-e", "add-k"]);
    expect(spellingNames(suffix("ness"))).toEqual(["y-to-i", "add-k"]);
  });

  it("lets an affix drop family spelling rules or name its own", () => {
    expect(spellingNames(suffix("able", { withoutSpelling: ["add-k"] }))).toEqual(["drop-e", "y-to-i"]);
    expect(spellingNames(suffix("s", { spelling: ["add-k", "drop-e"] }))).toEqual(["drop-e", "add-k"]);
    expect(expand(suffix("s", { spelling: [] }))).not.toHaveProperty("boundaryTransforms");
  });

  it("changes every affix of a family through one added rule, as a dialect would", () => {
    const doubled = { rule: { name: "double-l", match: /([aeiou])l$/, replace: "$1ll" }, affixes: /^[aeiou]/ };
    const british = {
      ...rules,
      spelling: { ...spelling, "double-l": doubled },
      families: { ...families, native: { ...families.native, spelling: [...families.native.spelling, "double-l" as const] } },
    };
    const join = (root: string, affix: TestAffix) =>
      applyBoundaryTransformsDetailed(root, expandAffixes(british, [affix])[0].boundaryTransforms ?? []).written + affix.written;
    expect(["ing", "ed", "er"].map((written) => join("travel", suffix(written)))).toEqual(["travelling", "travelled", "traveller"]);
    expect(join("final", suffix("ist", { family: "latin" }))).toBe("finalist");
  });
});
