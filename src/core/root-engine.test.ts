import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig, generateWord, generateWords } from "../index.js";
import { DEFAULT_ROOT_ENGINE_ID } from "../config/builtin-ids.js";
import { listRootEngines } from "./engines/registry.js";
import spellingThresholds from "../config/ngram-thresholds.json";
import phonemeThresholds from "../config/phoneme-thresholds.json";
import "../test-support/stub-engines.js";
import { MORA_ENGINE_GAPS } from "../test-support/stub-engines.js";

describe("root engine swap (S2)", () => {
  it("uses joint-rime-onset in the public generators", () => {
    const options = { seed: 555_001, morphology: false, trace: true };
    const word = generateWord(options);
    expect(word.trace?.engine).toBe("joint-rime-onset");
    expect(word.trace?.engine).toBe(phonemeThresholds.rootEngine);
    expect(word.trace?.engine).toBe(spellingThresholds.rootEngine);
    expect(createGenerator(englishConfig).generateWord(options)).toEqual(word);
    const batch = generateWords(3, options);
    expect(batch[0]).toEqual(word);
    expect(batch.map(item => item.trace?.engine)).toEqual(Array(3).fill("joint-rime-onset"));
  });

  it("uses joint-rime-onset for a language config that omits an engine", () => {
    expect(listRootEngines()).toContain(DEFAULT_ROOT_ENGINE_ID);
    const config = { ...englishConfig };
    delete config.rootEngine;
    const word = createGenerator(config).generateWord({ seed: 555_001, trace: true });
    expect(word.trace?.engine).toBe("joint-rime-onset");
  });

  it.each(["independent", "vowel-neighbor", "joint-rime"])("points callers of %s to the replay archive", id => {
    expect(() => createGenerator({ ...englishConfig, rootEngine: id })).toThrow(
      new RegExp(`Unknown root engine "${id}"\\. Registered: .*joint-rime-onset.*archive/issue-555-engine-bakeoff`),
    );
  });

  it("lists registered engines without suggesting the archive for a typo", () => {
    expect(() => createGenerator({ ...englishConfig, rootEngine: "typo" })).toThrow(
      new Error(`Unknown root engine "typo". Registered: ${listRootEngines().join(", ")}.`),
    );
  });

  it("lists the mora stub's G6 gaps when invoked", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: "mora",
    });
    expect(() => generateWord({ seed: 555_003, morphology: false })).toThrow(
      MORA_ENGINE_GAPS[0],
    );
  });
});
