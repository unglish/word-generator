import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, validateConfig, type LanguageConfig } from "../../index.js";
import { cvLanguage } from "../../test-support/cv-language.js";
import { stageCount, withStageDraws } from "../../test-support/stage-stream-probe.js";
import { buildRuntime, createWordSearch } from "../generate.js";

const options = { seed: 42, syllableCount: 3, trace: true };
const mapping = { k: "k", a: "a", u: "u", m: "m" };

describe("spelling without a dictionary", () => {
  it("maps lexical sounds before aspiration, with no random spelling draws", () => {
    const config = cvLanguage();
    config.pronunciation.aspiration = {
      enabled: true, targets: [{ segment: "onset", sounds: ["k"] }],
      rules: [{ id: "initial", when: { wordInitial: true }, probability: 100 }], fallbackProbability: 0,
    };
    const generator = createGenerator(config);
    const { value: word, draws } = withStageDraws(() => generator.generateWord(options));
    expect(word.pronunciation).toBe("ˈkʰa.mu.ma");
    expect(word.written).toEqual({ clean: "kamuma", hyphenated: "ka&shy;mu&shy;ma" });
    expect(word.trace?.writer).toBe("direct");
    expect(word.trace?.baseSpelling?.surface).toBe("kamuma");
    expect(word.trace?.graphemeSelections.map(g => g.selected)).toEqual([...word.written.clean]);
    expect(stageCount(draws, "spell")).toBe(0);
    expect(generator.generateWord({ ...options, trace: false }).written).toEqual(word.written);
  });

  it("keeps a private copy of each mapping, including inherited and multi-letter spellings", () => {
    const forms: Record<string, string> = Object.assign(Object.create({ k: "kh" }), { m: "μ", a: "a", u: "oo" });
    const config = cvLanguage();
    config.spelling = { writer: "direct", mapping: forms };
    const generator = createGenerator(config);
    forms.m = "x";
    expect(createGenerator(config).generateWord(options).written.clean).toBe("khaxooxa");
    expect(generator.generateWord(options).written.clean).toBe("khaμooμa");
  });

  it("rejects missing and empty mappings before generation", () => {
    for (const forms of [{ ...mapping, m: "" }, { ...mapping, m: " " }, { a: "a", k: "k", u: "u" }]) {
      const config: LanguageConfig = { ...cvLanguage(), spelling: { writer: "direct", mapping: forms } };
      expect(() => validateConfig(config)).toThrow(/mapping.*m/);
      expect(() => createGenerator(config)).toThrow(/mapping.*m/);
    }
  });

  it("distinguishes omitted spelling from an incomplete configuration", () => {
    for (const spelling of [null, {}, { writer: "direct" }, { mapping }, { writer: "none", mapping }]) {
      expect(() => validateConfig({ ...cvLanguage(), spelling } as LanguageConfig)).toThrow(/spelling|fittedSpellings/);
    }
  });

  it("can omit spelling, including on an affixed word", () => {
    const config = cvLanguage();
    delete config.spelling;
    config.morphology = {
      enabled: true, prefixes: [], templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 },
      suffixes: [{
        type: "suffix", written: "ignore", phonemes: ["k", "u"], syllableCount: 1, frequency: 1,
        syllables: [{ onset: ["k"], nucleus: ["u"], coda: [] }], stressEffect: "attract-preceding",
      }],
    };
    const word = createGenerator(config).generateWord(options);
    expect(word.written).toEqual({ clean: "", hyphenated: "" });
    expect(word.trace?.writer).toBe("none");
    expect(word.trace?.baseSpelling).toBeUndefined();
    expect(word.trace?.graphemeSelections).toEqual([]);
    expect(word.trace?.stages.map(stage => stage.name)).not.toContain("generateWrittenForm");
    expect(word.trace?.morphology?.suffix).toBe("ignore");
    expect(word.lexical!.syllables.at(-2)?.stress).toBe("ˈ");
    expect(createGenerator({ ...config, spelling: { writer: "none" } }).generateWord(options)).toEqual(word);

    config.spelling = { writer: "direct", mapping };
    const direct = createGenerator(config).generateWord(options);
    expect(direct.pronunciation).toBe(word.pronunciation);
    expect(direct.lexical).toEqual(word.lexical);
    expect(direct.written.clean).toBe("kamumaku");
    expect(direct.trace?.selection?.selected.letters).toBe(6);
    expect(direct.trace?.baseSpelling?.surface).toBe("kamuma");
    expect(word.trace?.selection?.selected.letters).toBe(0);
    expect(direct.trace?.graphemeSelections.map(g => g.emitted).join("")).toBe("kamumaku");
    expect(createWordSearch(buildRuntime(config), ["kamumaku"], options)()).toBe("kamumaku");
  });

  it("ignores fitted tables in either mode and maps every lexical sound through suffixes", () => {
    const forms = Object.fromEntries(englishConfig.phonology.phonemes.map(p => [p.sound, "[" + p.sound + "]"]));
    const direct = createGenerator({
      ...englishConfig,
      spelling: { writer: "direct", mapping: forms, get fittedSpellings(): never { throw new Error("read fitted spelling"); } },
    });
    const none = createGenerator({
      ...englishConfig,
      spelling: { writer: "none", get fittedSpellings(): never { throw new Error("read fitted spelling"); } },
    });
    const words = direct.generateWords(200, { seed: 42, trace: true });
    const spoken = none.generateWords(200, { seed: 42 });
    expect(words.some(w => w.trace?.morphology?.secondSuffix)).toBe(true);
    expect(words.map(w => w.written.clean)).toEqual(words.map(w => w.lexical!.syllables.flatMap(s =>
      [...s.onset, ...s.nucleus, ...s.coda].map(p => forms[p.sound])).join("")));
    expect(words.map(w => w.pronunciation)).toEqual(spoken.map(w => w.pronunciation));
    expect(spoken.every(w => w.written.clean === "" && w.written.hyphenated === "")).toBe(true);
  });
});
