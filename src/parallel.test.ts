import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { runInNewContext } from "node:vm";
import { afterAll, describe, expect, it, onTestFinished, vi } from "vitest";
import { createGenerator, englishConfig, generateWords, type LanguageConfig } from "./index.js";
import { cvLanguage } from "./test-support/cv-language.js";
import { createSeededRng } from "./utils/random.js";
import {
  closeWordPool,
  createWordPool,
  generateCompactWordsParallel,
  generateWordsParallel,
  generateWordStringsParallel,
} from "./parallel.js";

const execFileAsync = promisify(execFile);

describe("deterministic parallel batch generation", () => {
  const pool = createWordPool({ workers: 4 });

  afterAll(async () => {
    await pool.close();
    await closeWordPool();
  });

  it("matches synchronous generateWords exactly (morphology on and off)", { timeout: 30_000 }, async () => {
    for (const morphology of [true, false]) {
      const expected = generateWords(2_000, { seed: 42, morphology });
      const actual = await pool.generateWords(2_000, { seed: 42, morphology });
      expect(actual).toEqual(expected);
    }
  });

  it("matches synchronous generateWords with forced syllable counts, tracing, and custom RNG", { timeout: 30_000 }, async () => {
    for (const syllableCount of [1, 2, 3]) {
      const expected = generateWords(600, { seed: 100 + syllableCount, syllableCount, morphology: false });
      const actual = await pool.generateWords(600, { seed: 100 + syllableCount, syllableCount, morphology: false });
      expect(actual).toEqual(expected);
    }
    const tracedExpected = generateWords(600, { seed: 77, trace: true });
    const tracedActual = await pool.generateWords(600, { seed: 77, trace: true });
    expect(tracedActual).toEqual(tracedExpected);

    const customExpected = generateWords(600, { rand: createSeededRng(1234) });
    const customActual = await pool.generateWords(600, { rand: createSeededRng(1234) });
    expect(customActual).toEqual(customExpected);
  });

  it.each(["direct", "none"] as const)("preserves %s spelling in workers and compact batches", { timeout: 30_000 }, async writer => {
    const config = cvLanguage();
    const forms = { k: "kh", a: "a", m: "μ", u: "oo" };
    if (writer === "direct") {
      config.spelling = { writer, mapping: new Proxy({}, { get: (_, key) => Reflect.get(forms, key) }) };
    } else {
      delete config.spelling;
    }
    const workers = createWordPool({ workers: 2, config });
    onTestFinished(() => workers.close());
    const options = { seed: 42, trace: true };
    const expected = createGenerator(config).generateWords(500, options);
    forms.m = "x";
    expect(expected[0].trace?.writer).toBe(writer);
    expect(await workers.generateWords(500, options)).toEqual(expected);
    expect(await workers.generateStrings(500, options)).toEqual(expected.map(w => w.written.clean));
    expect(await workers.generateCompact(500, options)).toEqual(expected.map(w => ({ ...w.written, pronunciation: w.pronunciation })));
  });

  it("matches compact and string batch formats field-for-field", { timeout: 30_000 }, async () => {
    const expected = generateWords(1_200, { seed: 55 });
    const compact = await pool.generateCompact(1_200, { seed: 55 });
    const strings = await pool.generateStrings(1_200, { seed: 55 });
    expect(compact).toEqual(expected.map((w) => ({
      clean: w.written.clean,
      hyphenated: w.written.hyphenated,
      pronunciation: w.pronunciation,
    })));
    expect(strings).toEqual(expected.map((w) => w.written.clean));
  });

  it("handles count 0, count 1, invalid counts, and convenience helpers", { timeout: 30_000 }, async () => {
    expect(await pool.generateWords(0, { seed: 42 })).toEqual([]);
    expect(await pool.generateCompact(0, { seed: 42 })).toEqual([]);
    expect(await pool.generateStrings(0, { seed: 42 })).toEqual([]);
    expect(await pool.generateWords(1, { seed: 42 })).toEqual(generateWords(1, { seed: 42 }));
    await expect(pool.generateWords(-1, { seed: 42 })).rejects.toThrow("count must be a non-negative integer.");
    await expect(pool.generateWords(1.5, { seed: 42 })).rejects.toThrow("count must be a non-negative integer.");
    await expect(pool.generateWords(1000.5, { seed: 42 })).rejects.toThrow("count must be a non-negative integer.");
    expect(() => createWordPool({ workers: 0 })).toThrow("workers must be a positive integer.");

    expect(await generateWordsParallel(600, { seed: 9 })).toEqual(generateWords(600, { seed: 9 }));
    expect(await generateCompactWordsParallel(600, { seed: 9 })).toEqual(
      generateWords(600, { seed: 9 }).map((w) => ({
        clean: w.written.clean,
        hyphenated: w.written.hyphenated,
        pronunciation: w.pronunciation,
      })),
    );
    expect(await generateWordStringsParallel(600, { seed: 9 })).toEqual(
      generateWords(600, { seed: 9 }).map((w) => w.written.clean),
    );
  });

  it("preserves stress getters and bans when a batch starts the workers", { timeout: 30_000 }, async () => {
    const banned = ["æ"];
    class Stress {
      get rule() { return "last" as const; }
      get nucleus() { return { stressedNucleusBan: banned }; }
    }
    const config: LanguageConfig = {
      ...englishConfig, root: { ...englishConfig.root, engine: "phonotactics" },
      phonology: { ...englishConfig.phonology, stress: new Stress() },
    };
    const options = { seed: 14, syllableCount: 2, morphology: false };
    const expected = createGenerator(config).generateWords(500, options);
    const custom = createWordPool({ workers: 2, config });
    banned.length = 0;
    try {
      expect(await custom.generateWords(1, options)).toEqual(expected.slice(0, 1));
      expect(await custom.generateWords(500, options)).toEqual(expected);
    } finally {
      await custom.close();
    }
  });

  it("generates the words of the config it was given, whatever happens to that config later", { timeout: 30_000 }, async () => {
    const config: LanguageConfig = {
      ...englishConfig,
      morphology: { ...englishConfig.morphology!, templateWeights: { bare: 0, suffixed: 1, prefixed: 0, both: 0 } },
    };
    const expected = createGenerator(config).generateWords(1_200, { seed: 8 });
    const suffixed = createWordPool({ workers: 2, config });
    config.morphology = undefined;
    try {
      expect(await suffixed.generateWords(1_200, { seed: 8 })).toEqual(expected);
      expect(await suffixed.generateWords(100, { seed: 8 })).toEqual(expected.slice(0, 100));
    } finally {
      await suffixed.close();
    }
  });

  it("makes the same words as generateWords after an edit to englishConfig, with only the pool loaded", { timeout: 30_000 }, async () => {
    vi.resetModules();
    onTestFinished(() => { vi.resetModules(); }); // Later test files must not load the edited config.
    const { createWordPool } = await import("./parallel.js");
    const { englishConfig } = await import("./config/english.js");
    englishConfig.morphology = undefined;
    const unconfigured = createWordPool({ workers: 2 });
    try {
      for (const count of [100, 600]) {
        expect(await unconfigured.generateWords(count, { seed: 9 })).toEqual(generateWords(count, { seed: 9 }));
      }
    } finally {
      await unconfigured.close();
    }
  });

  it("draws a small batch from the caller's stream before returning", async () => {
    const [rand, sameRand] = [createSeededRng(1234), createSeededRng(1234)];
    const batch = createWordPool().generateWords(20, { rand });
    const next = rand();
    expect(await batch).toEqual(generateWords(20, { rand: sameRand }));
    expect(next).toBe(sameRand());
  });

  it("rejects a pattern that worker threads would change", () => {
    class Ending extends RegExp {}
    const [suffix, ...suffixes] = englishConfig.morphology!.suffixes;
    const poolWith = (match: RegExp) => () => createWordPool({ config: {
      ...englishConfig,
      morphology: {
        ...englishConfig.morphology!,
        suffixes: [{ ...suffix, boundaryTransforms: [{ name: "double-t", match, replace: "tt" }] }, ...suffixes],
      },
    } });
    const message = "morphology.suffixes.0.boundaryTransforms.0.match must be a plain RegExp";
    expect(poolWith(new Ending("t$"))).toThrow(message);
    expect(poolWith(Object.assign(/t$/, { exec: () => null }))).toThrow(message);
    expect(poolWith(/t$/)).not.toThrow();
    expect(poolWith(runInNewContext("/t$/"))).not.toThrow();
  });

  it("rejects a config that cannot make words before any batch", () => {
    const poolWith = (change: Partial<LanguageConfig>) => () => createWordPool({ config: { ...englishConfig, ...change } });
    expect(poolWith({ targets: { ...englishConfig.targets, phonemeLengthWeights: [] } })).toThrow("phonemeLengthWeights");
    expect(poolWith({ spelling: { ...englishConfig.spelling, writer: "missing" } })).toThrow("Unknown writer \"missing\"");
  });

  it("rejects calls after close", async () => {
    const tempPool = createWordPool({ workers: 2 });
    await tempPool.close();
    await expect(tempPool.generateWords(600, { seed: 1 })).rejects.toThrow("WordPool is closed.");
  });

  it("spawns workers safely under process flags, outside repo cwd, and with --no-experimental-detect-module", { timeout: 30_000 }, async () => {
    const root = resolve(import.meta.dirname, "..");
    const tsxLoader = pathToFileURL(resolve(root, "node_modules/tsx/dist/loader.mjs")).href;
    const parallelTs = pathToFileURL(resolve(root, "src/parallel.ts")).href;
    const indexTs = pathToFileURL(resolve(root, "src/index.ts")).href;
    const script = [
      "import assert from \"node:assert/strict\";",
      `import { generateWords } from ${JSON.stringify(indexTs)};`,
      `import { createWordPool } from ${JSON.stringify(parallelTs)};`,
      "const pool = createWordPool({ workers: 2 });",
      "try {",
      "  const expected = generateWords(600, { seed: 17 }).map((w) => w.written.clean);",
      "  const actual = await pool.generateStrings(600, { seed: 17 });",
      "  assert.deepEqual(actual, expected);",
      "} finally {",
      "  await pool.close();",
      "}",
    ].join("\n");
    const { stdout } = await execFileAsync(
      process.execPath,
      [
        "--max-old-space-size=4096",
        "--no-experimental-detect-module",
        "--import", tsxLoader,
        "--input-type=module",
        "-e", script,
      ],
      { cwd: tmpdir(), env: { ...process.env, TSX_DISABLE_CACHE: "1" } },
    );
    expect(stdout).toBe("");
  });

  it("normalizes truthy non-cloneable options without leaking pending state", { timeout: 30_000 }, async () => {
    const weirdOptions = { seed: 23, morphology: (() => {}) as unknown as boolean };
    const expected = generateWords(600, weirdOptions).map((w) => w.written.clean);
    const actual = await pool.generateStrings(600, weirdOptions);
    expect(actual).toEqual(expected);
  });
});
