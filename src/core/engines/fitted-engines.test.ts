import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { loadFittedStressTable } from "../fitted-stress-data.js";
import { rootRules } from "../root-engine.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import { jointRimeOnsetConfigFromLanguage, rootPhonologyFromLanguage } from "./language-adapters.js";
import {
  backoffPositionWeight,
  buildMonoClosureTargets,
  buildStressMarginalProbabilities,
  createNucleusSampler,
  FITTED_CLASS_BACKOFF_ALPHA,
  materializeClassBackoffWeights,
  naturalClass,
  pickNucleusRows,
  pickNucleusRowsStress,
  prepareRimes,
  reweightStressNucleusRows,
  SPARSE_CONTEXT_MIN,
} from "./fitted-common.js";
import { createClusterSampler } from "./fitted-sampling.js";
import { phonemes } from "../../elements/phonemes.js";
import {
  FITTED_ENGINE_TABLES_VERSION,
  loadFittedEngineTables,
  type FittedEngineTables,
  type FittedPos,
  type FittedStressLetter,
  type FittedWeightedOutcome,
} from "./fitted-data.js";
import { histogram } from "../../../evaluation/corpus/joint.js";
import {
  estimateClassBackoff,
  outcomeProbability,
} from "../../../evaluation/corpus/fit-estimate.js";

const englishClasses = new Map(phonemes.map(phone => [phone.sound, phone]));

/** Max abs error between runtime X4 and independent fit-estimate.ts. */
const X4_MAX_ABS_ERROR = 1e-12;

function normalize(rows: readonly FittedWeightedOutcome[]): Map<string, number> {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  const map = new Map<string, number>();
  if (!(total > 0)) return map;
  for (const row of rows) map.set(row.outcome, row.weight / total);
  return map;
}

function totalVariation(left: Map<string, number>, right: Map<string, number>): number {
  const keys = new Set([...left.keys(), ...right.keys()]);
  let tv = 0;
  for (const key of keys) tv += Math.abs((left.get(key) ?? 0) - (right.get(key) ?? 0));
  return tv / 2;
}

function maxAbsError(left: Map<string, number>, right: Map<string, number>): number {
  const keys = new Set([...left.keys(), ...right.keys()]);
  let max = 0;
  for (const key of keys) {
    max = Math.max(max, Math.abs((left.get(key) ?? 0) - (right.get(key) ?? 0)));
  }
  return max;
}

/** Build a Histogram from shipped nucleusByOnset weights for fit-estimate.ts. */
function nucleusOnsetHistogram() {
  const tables = loadFittedEngineTables();
  const table = histogram();
  for (const [context, rows] of Object.entries(tables.nucleusByOnset)) {
    for (const row of rows) {
      const key = `${context} ${row.outcome}`;
      table.counts[key] = (table.counts[key] ?? 0) + row.weight;
      table.total += row.weight;
    }
  }
  return table;
}

function offlineFitEstimateDistribution(context: string): Map<string, number> {
  const model = estimateClassBackoff(
    nucleusOnsetHistogram(),
    "nucleusOnset",
    FITTED_CLASS_BACKOFF_ALPHA,
  );
  const map = new Map<string, number>();
  for (const outcome of model.vocabulary) {
    const p = outcomeProbability(model, "nucleusOnset", context, outcome);
    if (p > 0) map.set(outcome, p);
  }
  return map;
}

function stressOnsetHistogram(tables: FittedEngineTables, pos: FittedPos, stress: FittedStressLetter) {
  const table = histogram();
  const prefix = `${pos}:${stress}|`;
  for (const [context, rows] of Object.entries(tables.nucleusByOnsetStress)) {
    if (!context.startsWith(prefix)) continue;
    const renamed = `${pos}|${context.slice(prefix.length)}`;
    for (const row of rows) {
      const key = `${renamed} ${row.outcome}`;
      table.counts[key] = (table.counts[key] ?? 0) + row.weight;
      table.total += row.weight;
    }
  }
  return table;
}

function offlineStressFitDistribution(
  tables: FittedEngineTables,
  pos: FittedPos,
  stress: FittedStressLetter,
  onsetLast: string,
): Map<string, number> {
  const model = estimateClassBackoff(
    stressOnsetHistogram(tables, pos, stress),
    "nucleusOnset",
    FITTED_CLASS_BACKOFF_ALPHA,
  );
  const map = new Map<string, number>();
  const context = `${pos}|${onsetLast}`;
  for (const outcome of model.vocabulary) {
    const p = outcomeProbability(model, "nucleusOnset", context, outcome);
    if (p > 0) map.set(outcome, p);
  }
  return map;
}

describe("fitted English engine honours variety cluster constraints", () => {
  const mono = {
    morphology: false,
    syllableCount: 1,
    trace: true,
  };

  it.each([2510, 13083])("rejects bare final /gz/ at seed %i", (seed) => {
    const word = createGenerator(englishConfig).generateWord({ ...mono, seed });
    expect(word.syllables[0]?.coda.map(p => p.sound)).not.toEqual(["g", "z"]);
    expect(word.pronunciation.endsWith("gz")).toBe(false);
  });

  it("honours an explicit /ns/ ban", () => {
    const config = {
      ...englishConfig,
      bannedWordFinalCodas: [
        ...(englishConfig.bannedWordFinalCodas ?? []),
        ["n", "s"],
      ],
    };
    const options = { ...mono, seed: 67 };
    const before = createGenerator(englishConfig).generateWord(options);
    expect(before.syllables[0]?.coda.map(p => p.sound)).toEqual(["n", "s"]);
    const banned = createGenerator(config).generateWord(options);
    expect(banned.syllables[0]?.coda.map(p => p.sound)).not.toEqual(["n", "s"]);
    expect(banned.pronunciation.endsWith("ns")).toBe(false);
    // Legacy already refused /ns/ for these seeds under the custom ban.
    const legacy = createGenerator({ ...config, rootEngine: "legacy-weighted" }).generateWord({ ...mono, seed: 67 });
    expect(legacy.syllables[0]?.coda.map((p) => p.sound)).not.toEqual(["n", "s"]);
  });

  it("rejects /str/ when onset /st/ is hard-banned (seed 21)", () => {
    const config = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "s,t": 0 },
      },
    };
    const { generateWord } = createGenerator(config);
    const word = generateWord({ ...mono, seed: 21 });
    const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
    expect(onset.join(",")).not.toBe("s,t,r");
    expect(onset.slice(0, 2).join(",")).not.toBe("s,t");
  });

  it("keeps /str/ when only /tr/ is banned and /str/ is positively weighted", () => {
    const config = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: {
          ...(englishConfig.clusterWeights?.onset ?? {}),
          "t,r": 0,
          "s,t,r": 50,
        },
      },
    };
    // Public spot: seed 21 under stock English draws /str/ on fitted engines;
    // with /tr/ banned but /str/ allowed, /str/ must remain legal.
    const { generateWord } = createGenerator(config);
    let sawStr = false;
    for (let seed = 1; seed <= 500 && !sawStr; seed++) {
      const word = generateWord({ ...mono, seed });
      const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
      expect(onset.join(",")).not.toBe("t,r");
      if (onset.join(",") === "s,t,r") sawStr = true;
    }
    expect(sawStr).toBe(true);
  });

  it("falls back legally when all length-3 onsets and /j/ are banned (seed 21)", () => {
    const bannedOnsets = [
      "s,t,r",
      "s,k,r",
      "s,k,w",
      "s,p,r",
      "s,p,l",
      "s,p,j",
      "s,k,j",
      "s,k,l",
      "j",
    ];
    const config = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: {
          ...(englishConfig.clusterWeights?.onset ?? {}),
          ...Object.fromEntries(bannedOnsets.map((key) => [key, 0])),
        },
      },
    };
    const { generateWord } = createGenerator(config);
    const word = generateWord({ ...mono, seed: 21 });
    const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
    expect(onset.join(",")).not.toBe("j");
    expect(bannedOnsets).not.toContain(onset.join(","));
    expect(word.written.clean.length).toBeGreaterThan(0);
  });
});

describe("fitted morphology vs bare-root coda bans", () => {
  it("fitted seed 374: plural after root /g/ realizes word-final /gz/", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ONSET_ENGINE_ID,
    });
    const word = generateWord({
      seed: 374,
      morphology: true,
      trace: true,
    });
    expect(word.written.clean).toBe("blugs");
    expect(word.pronunciation).toBe("blʌgz");
    expect(word.trace?.morphology?.suffix).toBe("s");
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    expect(draws[0]?.coda).toEqual(["g"]);
    expect(word.lexical?.root[0]?.coda.map((p) => p.sound)).toEqual(["g"]);
    expect(word.syllables[0]?.coda.map((p) => p.sound)).toEqual(["g", "z"]);
  });
});

describe("fitted cluster sampling respects accept on every returned cluster", () => {
  it("blends each context with 32 stress-weighted observations using the original roll", () => {
    const rows = [{ outcome: "s", weight: 2 }, { outcome: "n", weight: 1 }, { outcome: "s t", weight: 1 }];
    const sample = createClusterSampler(phonemes, new Map([["n", 2]]));
    const nasal = new Map([["n", 32], ["k", 500]]);
    const picks = (counts?: ReadonlyMap<string, number>) => {
      let draws = 0;
      const result = Array.from({ length: 4 }, (_, i) =>
        sample(rows, () => { draws++; return (i + 0.5) / 4; }, 1, undefined, counts)[0].sound);
      expect(draws).toBe(4);
      return result;
    };
    expect(picks()).toEqual(["s", "s", "n", "n"]);
    expect(picks(nasal)).toEqual(["s", "n", "n", "n"]);
    expect(picks(new Map([["s", 32]]))).toEqual(["s", "s", "s", "n"]);
    expect(picks(new Map([["k", 500]]))).toEqual(picks());
    expect(picks(nasal)).toEqual(["s", "n", "n", "n"]);
    expect(sample(rows, () => 0.5, 2, undefined, nasal).map(p => p.sound)).toEqual(["s", "t"]);
  });

  it("reweights only planned singletons and moves just the rolls needed for the new distribution", () => {
    const rows = [
      { outcome: "h", weight: 4 }, { outcome: "w", weight: 2 },
      { outcome: "t", weight: 1 }, { outcome: "n", weight: 1 },
      { outcome: "s t", weight: 1 },
    ];
    const sample = createClusterSampler(phonemes, new Map([["h", 0.5], ["w", 1], ["t", 6], ["n", 6]]));
    // Normalized to eight equal intervals, h and w give up three and one to t and n.
    let draws = 0;
    const picks = Array.from({ length: 8 }, (_, i) =>
      sample(rows, () => { draws++; return (i + 0.5) / 8; }, 1)[0].sound);
    expect(picks).toEqual(["h", "t", "t", "n", "w", "n", "t", "n"]);
    expect(draws).toBe(8);
    expect(sample(rows, () => 0.25, 2).map(p => p.sound)).toEqual(["s", "t"]);
    expect(sample(rows, () => 0.25).map(p => p.sound)).toEqual(["h"]);
    // Reject the first roll 16 times. The fallback must still try w before t.
    expect(sample(rows, () => 0, 1, phones => phones[0].sound !== "h")[0].sound).toBe("w");
  });

  it("never returns a cluster rejected by accept, including fallbacks", () => {
    const tables = loadFittedEngineTables();
    const rows = tables.onsetByPos.mono;
    const pool = Array.from(englishConfig.phonemeMaps.onset.values()).flat();
    const sample = createClusterSampler(pool);
    // Reject every multi-phone cluster and /j/; only short non-j onsets pass.
    const accept = (phones: readonly { sound: string }[]) => {
      if (phones.length === 0) return false;
      if (phones.some((p) => p.sound === "j")) return false;
      return phones.length === 1;
    };
    const source = createSeededRng(21);
    let draws = 0;
    const rand = () => {
      draws++;
      return source();
    };
    for (let i = 0; i < 64; i++) {
      const phones = sample(rows, rand, 3, accept);
      expect(accept(phones)).toBe(true);
      expect(phones).toHaveLength(1);
      expect(phones[0]?.sound).not.toBe("j");
    }
    expect(draws).toBe(64 * 16);
  });

  it("keeps unresolved outcomes in the draw and detaches the returned cluster", () => {
    const phone = phonemes[0];
    const sample = createClusterSampler([phone]);
    const rows = [{ outcome: phone.sound, weight: 1 }, { outcome: "unknown", weight: 1 }];
    let draws = 0;
    const rand = () => {
      draws++;
      return 0.5;
    };
    const first = sample(rows, rand, 1);
    expect(first).toEqual([phone]);
    expect(draws).toBe(16);
    first.pop();
    expect(sample(rows, rand, 1)).toEqual([phone]);
    expect(draws).toBe(32);
  });
});

describe("X4 sparse nucleus|onset backoff", () => {
  it("matches fit-estimate.ts for sparse init|/ʒ/ (full distribution)", () => {
    const tables = loadFittedEngineTables();
    const exact = tables.nucleusByOnset["init|ʒ"];
    expect(exact?.length).toBeGreaterThan(0);
    const exactTotal = exact!.reduce((sum, row) => sum + row.weight, 0);
    expect(exactTotal).toBeLessThan(SPARSE_CONTEXT_MIN);
    expect(exact!.every((row) => row.outcome === "ɑ")).toBe(true);

    const offline = offlineFitEstimateDistribution("init|ʒ");
    const runtime = normalize(pickNucleusRows(tables, "init", "ʒ", englishClasses));
    expect(maxAbsError(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect(totalVariation(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect([...runtime.keys()].some((outcome) => outcome !== "ɑ")).toBe(true);
  });

  it("matches fit-estimate.ts for unseen init|zzz (~11.23% schwa, not medial marginal)", () => {
    const tables = loadFittedEngineTables();
    expect(tables.nucleusByOnset["init|zzz"]).toBeUndefined();
    const offline = offlineFitEstimateDistribution("init|zzz");
    const runtime = normalize(pickNucleusRows(tables, "init", "zzz", englishClasses));
    expect(runtime.size).toBeGreaterThan(0);
    expect(maxAbsError(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    const pSchwa = runtime.get("ə") ?? 0;
    expect(pSchwa).toBeGreaterThan(0.09);
    expect(pSchwa).toBeLessThan(0.11);
    for (const p of runtime.values()) expect(Number.isFinite(p)).toBe(true);
  });

  it("matches fit-estimate.ts for well-observed init|/s/", () => {
    const tables = loadFittedEngineTables();
    const exact = tables.nucleusByOnset["init|s"];
    expect(exact?.length).toBeGreaterThan(0);
    const exactTotal = exact!.reduce((sum, row) => sum + row.weight, 0);
    expect(exactTotal).toBeGreaterThan(SPARSE_CONTEXT_MIN * 20);

    const offline = offlineFitEstimateDistribution("init|s");
    const runtime = normalize(pickNucleusRows(tables, "init", "s", englishClasses));
    const raw = normalize(exact!);
    expect(maxAbsError(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect(totalVariation(offline, raw)).toBeLessThan(0.05);
  });
});

describe("D3 onset neighbour after adjustBoundary", () => {
  it("emits onsetNeighborRedraw when trimming changes the previous phone", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ONSET_ENGINE_ID,
    });
    let found: {
      previousPhoneBefore: string;
      previousPhoneAfter: string;
      onsetBefore: string[];
      onsetAfter: string[];
    } | undefined;
    for (let seed = 555_000; seed < 560_000 && !found; seed++) {
      const word = generateWord({ seed, morphology: false, trace: true, syllableCount: 2 });
      const hit = word.trace?.structural.find((e) => e.event === "onsetNeighborRedraw");
      if (hit && hit.event === "onsetNeighborRedraw") found = hit;
    }
    expect(found).toBeDefined();
    expect(found!.previousPhoneBefore).not.toBe(found!.previousPhoneAfter);
    expect(found!.onsetBefore).toBeDefined();
    expect(found!.onsetAfter).toBeDefined();
  });
});

describe("rime survival root alignment (seed 96)", () => {
  it("scores prefixed legacy seed 96 against the root span, not the prefix", () => {
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    const word = generateWord({ seed: 96, morphology: true, trace: true });
    expect(word.written.clean.startsWith("pre")).toBe(true);
    expect(word.trace?.morphology?.prefix).toBe("pre");
    expect(word.lexical?.rootSyllableStart).toBeGreaterThan(0);

    const drawn =
      word.trace!.stages!.find((s) => s.name === "engineDraws")?.after ??
      word.trace!.stages!.find((s) => s.name === "generateSyllables")!.after;
    const start = word.lexical!.rootSyllableStart;
    const rootFinal = word.syllables.slice(start, start + drawn.length);
    expect(rootFinal.length).toBe(drawn.length);

    let naive = 0;
    let correct = 0;
    for (let i = 0; i < drawn.length; i++) {
      const before = `${drawn[i].nucleus.join(" ")}|${drawn[i].coda.join(" ")}`;
      const naiveAfter = `${word.syllables[i].nucleus.map((p) => p.sound).join(" ")}|${word.syllables[i].coda.map((p) => p.sound).join(" ")}`;
      const correctAfter = `${rootFinal[i].nucleus.map((p) => p.sound).join(" ")}|${rootFinal[i].coda.map((p) => p.sound).join(" ")}`;
      if (before === naiveAfter) naive++;
      if (before === correctAfter) correct++;
    }
    expect(naive).toBe(0);
    expect(correct).toBe(drawn.length);
  });
});

describe("pre-boundary survival snapshot (seed 17)", () => {
  it("legacy engineDraws keeps /pt/ before sspBoundaryDrop shortens generateSyllables to /p/", () => {
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
    const word = generateWord({ seed: 17, morphology: true, trace: true });
    expect(word.written.clean).toBe("fropus");
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    const generated = word.trace!.stages!.find((s) => s.name === "generateSyllables")!.after;
    expect(draws[0]?.coda).toEqual(["p", "t"]);
    expect(generated[0]?.coda).toEqual(["p"]);
    expect(word.trace!.structural.some(
      (e) => e.event === "sspBoundaryDrop" && e.dropped === "t",
    )).toBe(true);
  });
});

describe("D3 onset redraw rime legality", () => {
  it("keeps redrawn onsets compatible with the drawn rime on capture streams", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ONSET_ENGINE_ID,
    });
    const rand = createSeededRng(69212153);
    expect(() => {
      for (let i = 0; i < 500; i++) {
        generateWord({ morphology: true, rand, trace: true });
      }
    }).not.toThrow();
  });
});

describe("unstressed final schwa coda weights", () => {
  const { pronunciation } = englishConfig;
  const fitted = { ...pronunciation.stress.fitted!, finalSchwaCodas: { k: { n: 32, l: 500 }, l: { m: 32 } } };
  const rules = rootRules(jointRimeOnsetConfigFromLanguage(englishConfig), rootPhonologyFromLanguage({
    ...englishConfig, pronunciation: { ...pronunciation, stress: { ...pronunciation.stress, fitted } },
  }));
  const tables = loadFittedEngineTables();
  const rows = ["ə m", "ə n", "ə l", "ɪ m", "ɪ n"].map(outcome => ({ outcome, weight: 1 }));
  const model = {
    ...tables,
    rimeByPos: { ...tables.rimeByPos, final: rows },
    rimeByPosStress: { "final:U": rows, "final:S": rows, "medial:U": rows },
  };
  const config = { model, rootFinalCodas: { m: 1, n: 1 } };
  const phones = (...sounds: string[]) => sounds.map(sound => englishClasses.get(sound)!);

  it("mixes only legal observations with the base weights and keeps cluster draws separate", () => {
    const rimes = prepareRimes(rules, config, "final", "U");
    let draws = 0;
    const picks = (onset: string[], vowel = "ə") => Array.from({ length: 4 }, (_, i) =>
      rimes.draw(phones(...onset), phones(vowel), 1, () => { draws++; return (i + 0.5) / 4; })[0].sound);
    const base = ["m", "m", "n", "n"];
    expect(picks(["s", "k"])).toEqual(base);
    // /l/ is outside the audit. The 32 remaining observations give /n/ half the mass plus half its old share.
    expect(picks(["k"])).toEqual(["m", "n", "n", "n"]);
    expect(picks(["s", "k"])).toEqual(base);
    expect(picks(["b"])).toEqual(base);
    expect(picks(["k"], "ɪ")).toEqual(base);
    expect(draws).toBe(20);
  });

  it("leaves stressed, unplanned and nonfinal rimes alone", () => {
    for (const [pos, stress] of [["final", "S"], ["final", undefined], ["medial", "U"]] as const) {
      const rimes = prepareRimes(rules, config, pos, stress);
      expect(rimes.draw(phones("k"), phones("ə"), 1, () => 0.3)[0].sound).toBe("m");
    }
  });

  it("moves rolls only to a coda that gained probability after repetition penalties", () => {
    const audited = { model, rootFinalCodas: { m: 1, n: 1, l: 1 } };
    const sample = (stress?: "U") => {
      const rimes = prepareRimes(rules, audited, "final", stress);
      return Array.from({ length: 1000 }, (_, i) =>
        rimes.draw(phones("l"), phones("ə"), 1, () => (i + 0.5) / 1000)[0].sound);
    };
    const base = sample();
    const changed = sample("U").filter((sound, index) => sound !== base[index]);
    expect(new Set(base)).toEqual(new Set(["m", "n", "l"]));
    expect(new Set(changed)).toEqual(new Set(["m"]));
  });
});

describe("ST4 stress-keyed engine tables and #621 coda fallback", () => {
  it("ships e2-engine-tables-v2 with distinct monosyllable weights, zero mono schwa, and stress coverage", () => {
    const tables = loadFittedEngineTables();
    const stressTable = loadFittedStressTable();
    expect(tables.version).toBe(FITTED_ENGINE_TABLES_VERSION);
    expect(tables.source.weighting).toBe("distinct");
    expect(tables.source.monoExcludedUnstressed).toBeGreaterThan(0);
    expect(Object.keys(tables.rimeByPosStress).sort()).toEqual([
      "final:P", "final:S", "final:U",
      "init:P", "init:S", "init:U",
      "medial:P", "medial:S", "medial:U",
      "mono:P",
    ]);
    for (const rows of [tables.rimeByPos.mono, tables.rimeByPosStress["mono:P"]]) {
      expect(rows.some(row => row.outcome === "ə" || row.outcome.startsWith("ə "))).toBe(false);
    }

    const posMap = [
      ["initial", "init"],
      ["medial", "medial"],
      ["final", "final"],
    ] as const;
    for (const [stressPos, enginePos] of posMap) {
      for (const [vowel, counts] of Object.entries(stressTable.nuclei[stressPos])) {
        const totals = [0, 1, 2].map(level => (counts.open?.[level] ?? 0) + (counts.closed?.[level] ?? 0));
        for (const [level, letter] of (["P", "S", "U"] as const).entries()) {
          if (totals[level] === 0) continue;
          const prefix = `${enginePos}:${letter}|`;
          const hasVowel = Object.entries(tables.nucleusByOnsetStress)
            .filter(([key]) => key.startsWith(prefix))
            .some(([, rows]) => rows.some(row => row.outcome === vowel));
          expect(hasVowel, `${enginePos}:${letter} should include /${vowel}/`).toBe(true);
        }
      }
    }
  });

  it.each([
    ["init", "P", "s"],
    ["init", "U", "ʒ"],
    ["init", "U", "zzz"],
    ["medial", "U", "t"],
    ["final", "U", "k"],
    ["mono", "P", "ʃ"],
  ] as const)("matches fit-estimate.ts on stress-keyed %s:%s|%s within 1e-12", (pos, stress, onset) => {
    const tables = loadFittedEngineTables();
    const offline = offlineStressFitDistribution(tables, pos, stress, onset);
    const runtime = normalize(pickNucleusRowsStress(tables, pos, stress, onset, englishClasses));
    expect(offline.size).toBeGreaterThan(0);
    expect(maxAbsError(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect(totalVariation(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
  });

  it("prefers non-empty fitted codas for the same vowel before vowel-blind audit codas (#621)", () => {
    const tables = loadFittedEngineTables();
    const rules = rootRules(
      jointRimeOnsetConfigFromLanguage(englishConfig),
      rootPhonologyFromLanguage(englishConfig),
    );
    const toyTables: FittedEngineTables = {
      ...tables,
      rimeByPos: { ...tables.rimeByPos, final: [{ outcome: "æ t", weight: 10 }, { outcome: "ɛ", weight: 5 }] },
      rimeByPosStress: {
        ...tables.rimeByPosStress,
        "final:U": [{ outcome: "æ t", weight: 10 }, { outcome: "ɛ", weight: 5 }],
      },
    };
    const rimes = prepareRimes(rules, { model: toyTables, rootFinalCodas: { t: 10, "s,t": 100 } }, "final", "U");
    const rand = createSeededRng(1);
    const ae = englishClasses.get("æ")!;
    const eps = englishClasses.get("ɛ")!;
    expect(rimes.draw([], [ae], 2, rand).map(p => p.sound)).toEqual(["t"]);
    expect(rimes.draw([], [eps], 2, rand).map(p => p.sound)).toEqual(["s", "t"]);
  });

  it("emits zero unattested audit codas onto fitted final/mono vowels and zero repairStressedNuclei", () => {
    const tables = loadFittedEngineTables();
    const allowedByKey = new Map<string, Set<string>>();
    for (const [key, rows] of Object.entries(tables.rimeByPosStress)) {
      allowedByKey.set(key, new Set(rows.map(row => row.outcome)));
    }
    const { generateWord } = createGenerator(englishConfig);
    let checkedCodas = 0;
    let leakedAuditCodas = 0;
    let stressedNucleusRepairs = 0;
    for (let seed = 0; seed < 5_000; seed++) {
      for (const word of [
        generateWord({ seed, morphology: false, trace: true }),
        generateWord({ seed, morphology: true, trace: true }),
      ]) {
        stressedNucleusRepairs += word.trace!.repairs.filter(r => r.rule === "repairStressedNuclei").length;
      }
      const bare = generateWord({ seed, morphology: false, trace: true });
      const drawn = bare.trace!.stages.find(s => s.name === "engineDraws")!.after;
      const last = drawn.at(-1)!;
      if (last.coda.length > 0) {
        checkedCodas++;
        const pos = drawn.length === 1 ? "mono" : "final";
        const stress = bare.trace!.fittedStress?.pattern.at(-1) ?? "P";
        const outcome = `${last.nucleus[0]} ${last.coda.join(" ")}`;
        const keySet = allowedByKey.get(`${pos}:${stress}`);
        const posSet = new Set(tables.rimeByPos[pos].map(r => r.outcome));
        if (!keySet?.has(outcome) && !posSet.has(outcome)) leakedAuditCodas++;
      }
    }
    expect(checkedCodas).toBeGreaterThan(1_000);
    expect(leakedAuditCodas).toBe(0);
    expect(stressedNucleusRepairs).toBe(0);
  });

  it("matches the onset backoff-depth marginal in closure correction for both common and rare vowels", () => {
    const tables = loadFittedEngineTables();
    const medialUMarginal = new Map<string, number>();
    let medialUTotal = 0;
    for (const [key, rows] of Object.entries(tables.nucleusByOnsetStress)) {
      if (!key.startsWith("medial:U|")) continue;
      for (const row of rows) {
        medialUMarginal.set(row.outcome, (medialUMarginal.get(row.outcome) ?? 0) + row.weight);
        medialUTotal += row.weight;
      }
    }
    expect(medialUTotal).toBe(8811);
    expect(medialUMarginal.get("ɔɪ")).toBe(1);

    const marginalRows = [...medialUMarginal.entries()].map(([outcome, weight]) => ({ outcome, weight }));
    const marginals = buildStressMarginalProbabilities(marginalRows);
    const rules = rootRules(
      jointRimeOnsetConfigFromLanguage(englishConfig),
      rootPhonologyFromLanguage(englishConfig),
    );
    const supported = new Set(rules.tables.positionPhonemes.nucleus.map(p => p.sound));
    const targetProb = 0.02;
    const targets = new Map<string, number>([["ɔɪ", targetProb]]);

    // 1. Unseen onset (lambda = 1): backoff uses pure add-64, so reweighting lands on targetProb without ~59x blowup.
    const unseenRows = pickNucleusRowsStress(tables, "medial", "U", "zzz", englishClasses);
    const unseenReweighted = reweightStressNucleusRows(unseenRows, targets, marginals, 1, supported);
    const unseenOiWeight = unseenReweighted.find(r => r.outcome === "ɔɪ")!.weight;
    expect(Math.abs(unseenOiWeight - targetProb)).toBeLessThan(1e-12);
    expect(normalize(unseenReweighted).get("ɔɪ")!).toBeLessThan(0.05);

    // 2. Well-observed onset /t/: denominator blends raw and add-64 by exact/class backoff depth,
    // preserving /ə/ without add-64 down-shift while matching exact backoff depth on /ɔɪ/.
    const tExactTotal = tables.nucleusByOnsetStress["medial:U|t"].reduce((s, r) => s + r.weight, 0);
    const tClassTotal = tables.nucleusByOnsetClassStress[`medial:U|${naturalClass("t", englishClasses)}`]
      .reduce((s, r) => s + r.weight, 0);
    const tLambda = backoffPositionWeight(tExactTotal, tClassTotal);
    const seenPlain = pickNucleusRowsStress(tables, "medial", "U", "t", englishClasses);
    const seenTargets = new Map<string, number>([["ɔɪ", targetProb], ["ə", 0.5]]);
    const seenAdjusted = reweightStressNucleusRows(seenPlain, seenTargets, marginals, tLambda, supported);
    const oiDenom = (1 - tLambda) * marginals.rawByVowel.get("ɔɪ")! + tLambda * marginals.smoothedByVowel.get("ɔɪ")!;
    const schwaDenom = (1 - tLambda) * marginals.rawByVowel.get("ə")! + tLambda * marginals.smoothedByVowel.get("ə")!;
    expect(seenAdjusted.find(r => r.outcome === "ɔɪ")!.weight)
      .toBeCloseTo(seenPlain.find(r => r.outcome === "ɔɪ")!.weight * (targetProb / oiDenom), 12);
    expect(seenAdjusted.find(r => r.outcome === "ə")!.weight)
      .toBeCloseTo(seenPlain.find(r => r.outcome === "ə")!.weight * (0.5 / schwaDenom), 12);

    // 3. Exact identity: when exact and class rows match P_raw at (exactTotal=250, classTotal=1200),
    // reweighting lands EVERY vowel (common and singleton) on targetProb within 1e-12.
    const posRows = [
      { outcome: "ə", weight: 4863 },
      { outcome: "ɪ", weight: 1040 },
      { outcome: "ɔɪ", weight: 1 },
    ];
    const posTotal = 4863 + 1040 + 1;
    const exactRows = posRows.map(r => ({ outcome: r.outcome, weight: 250 * (r.weight / posTotal) }));
    const classRows = posRows.map(r => ({ outcome: r.outcome, weight: 1200 * (r.weight / posTotal) }));
    const syntheticPlain = materializeClassBackoffWeights(exactRows, classRows, posRows);
    const syntheticMarginals = buildStressMarginalProbabilities(posRows);
    const syntheticLambda = backoffPositionWeight(250, 1200);
    const syntheticTargets = new Map<string, number>([["ə", 0.45], ["ɪ", 0.35], ["ɔɪ", 0.2]]);
    const syntheticAdjusted = reweightStressNucleusRows(
      syntheticPlain,
      syntheticTargets,
      syntheticMarginals,
      syntheticLambda,
    );
    for (const [vowel, wanted] of syntheticTargets) {
      expect(syntheticAdjusted.find(r => r.outcome === vowel)!.weight).toBeCloseTo(wanted, 12);
    }

    // 4. mono:P closure reweighting matches the same backoff-depth marginal identity on unseen & seen onsets.
    const [openTargets, closedTargets] = buildMonoClosureTargets(tables.rimeByPosStress["mono:P"])!;
    const monoMarginals = buildStressMarginalProbabilities(
      pickNucleusRowsStress(tables, "mono", "P", "zzz", englishClasses).length
        ? Object.entries(tables.nucleusByOnsetStress)
          .filter(([k]) => k.startsWith("mono:P|"))
          .flatMap(([, rows]) => rows)
        : [],
    );
    expect(monoMarginals.rawByVowel.get("ɔɪ")).toBeCloseTo(34 / 3539, 12);
    const monoOpenWeight = reweightStressNucleusRows(
      pickNucleusRowsStress(tables, "mono", "P", "zzz", englishClasses),
      openTargets,
      monoMarginals,
      1,
    ).find(r => r.outcome === "ɔɪ")!.weight;
    expect(monoOpenWeight).toBeCloseTo(9 / 324, 12);

    const monoTExact = tables.nucleusByOnsetStress["mono:P|t"].reduce((s, r) => s + r.weight, 0);
    const monoTClass = tables.nucleusByOnsetClassStress[`mono:P|${naturalClass("t", englishClasses)}`]
      .reduce((s, r) => s + r.weight, 0);
    const monoTLambda = backoffPositionWeight(monoTExact, monoTClass);
    const monoTPlain = pickNucleusRowsStress(tables, "mono", "P", "t", englishClasses);
    const monoTClosed = reweightStressNucleusRows(monoTPlain, closedTargets, monoMarginals, monoTLambda);
    const monoOiDenom = (1 - monoTLambda) * monoMarginals.rawByVowel.get("ɔɪ")!
      + monoTLambda * monoMarginals.smoothedByVowel.get("ɔɪ")!;
    expect(monoTClosed.find(r => r.outcome === "ɔɪ")!.weight)
      .toBeCloseTo(monoTPlain.find(r => r.outcome === "ɔɪ")!.weight * ((25 / 3215) / monoOiDenom), 12);
  });

  it("introduces supported positive-probability override vowels absent from a stress bucket", () => {
    const tables = loadFittedEngineTables();
    const initUHasOi = Object.entries(tables.nucleusByOnsetStress)
      .filter(([key]) => key.startsWith("init:U|"))
      .some(([, rows]) => rows.some(r => r.outcome === "ɔɪ"));
    expect(initUHasOi).toBe(false);

    const rules = rootRules(
      jointRimeOnsetConfigFromLanguage(englishConfig),
      rootPhonologyFromLanguage(englishConfig),
    );
    const sampler = createNucleusSampler(tables, rules);
    const byNucleusProbability = new Map<string, number>(
      tables.nucleusByOnset["init|#"]?.map(r => [r.outcome, 0]) ?? [],
    );
    byNucleusProbability.set("ɔɪ", 0.9);
    byNucleusProbability.set("not-a-phoneme", 0.1);
    const overrideStress = {
      key: "init open U oi-override",
      level: "U" as const,
      byNucleus: new Map<string, number>([["ɔɪ", 1000]]),
      byNucleusProbability,
    };
    const rand = createSeededRng(42);
    for (let i = 0; i < 20; i++) {
      const drawn = sampler("init", [], rand, undefined, overrideStress);
      expect(drawn.map(p => p.sound)).toEqual(["ɔɪ"]);
    }
  });

  it("preserves onset conditioning when stress-keyed tables are empty or partially populated", () => {
    const tables = loadFittedEngineTables();
    const rules = rootRules(
      jointRimeOnsetConfigFromLanguage(englishConfig),
      rootPhonologyFromLanguage(englishConfig),
    );
    const emptyStressTables: FittedEngineTables = {
      ...tables,
      rimeByPosStress: {},
      nucleusByOnsetStress: {},
      nucleusByOnsetClassStress: {},
    };

    expect(pickNucleusRowsStress(emptyStressTables, "init", "P", "b", englishClasses))
      .toEqual(pickNucleusRows(tables, "init", "b", englishClasses));
    expect(pickNucleusRowsStress(emptyStressTables, "mono", "P", "ʃ", englishClasses))
      .toEqual(pickNucleusRows(tables, "mono", "ʃ", englishClasses));
    expect(pickNucleusRowsStress(emptyStressTables, "init", "P", "b", englishClasses))
      .not.toEqual(pickNucleusRowsStress(emptyStressTables, "init", "P", "ʃ", englishClasses));

    const emptySampler = createNucleusSampler(emptyStressTables, rules);
    const legacyStress = {
      key: "init closed P legacy",
      level: "P" as const,
      byNucleus: new Map<string, number>([["ɔɪ", 1e6]]),
      byNucleusProbability: new Map<string, number>([["ɔɪ", 1]]),
    };
    const rand1 = createSeededRng(7);
    for (let i = 0; i < 15; i++) {
      expect(emptySampler("init", [], rand1, undefined, legacyStress).map(p => p.sound)).toEqual(["ɔɪ"]);
    }

    const partialStressTables: FittedEngineTables = {
      ...tables,
      rimeByPosStress: Object.fromEntries(
        Object.entries(tables.rimeByPosStress).filter(([k]) => k === "init:P"),
      ),
      nucleusByOnsetStress: Object.fromEntries(
        Object.entries(tables.nucleusByOnsetStress).filter(([k]) => k.startsWith("init:P|")),
      ),
      nucleusByOnsetClassStress: Object.fromEntries(
        Object.entries(tables.nucleusByOnsetClassStress).filter(([k]) => k.startsWith("init:P|")),
      ),
    };
    expect(pickNucleusRowsStress(partialStressTables, "init", "S", "b", englishClasses))
      .toEqual(pickNucleusRowsStress(tables, "init", "P", "b", englishClasses));
    expect(pickNucleusRowsStress(partialStressTables, "init", "S", "b", englishClasses))
      .not.toEqual(pickNucleusRowsStress(partialStressTables, "init", "S", "ʃ", englishClasses));
    expect(pickNucleusRowsStress(partialStressTables, "init", "U", "b", englishClasses))
      .toEqual(pickNucleusRows(tables, "init", "b", englishClasses));
    expect(pickNucleusRowsStress(partialStressTables, "mono", "P", "ʃ", englishClasses))
      .toEqual(pickNucleusRows(tables, "mono", "ʃ", englishClasses));

    const partialSampler = createNucleusSampler(partialStressTables, rules);
    const legacyUnstressed = {
      key: "init open U legacy",
      level: "U" as const,
      byNucleus: new Map<string, number>([["ɪ", 1e6]]),
      byNucleusProbability: new Map<string, number>([["ɪ", 1]]),
    };
    const rand2 = createSeededRng(11);
    for (let i = 0; i < 15; i++) {
      expect(partialSampler("init", [], rand2, undefined, legacyUnstressed).map(p => p.sound)).toEqual(["ɪ"]);
    }
    expect(partialSampler("mono", [], createSeededRng(19), undefined, undefined, true)).toHaveLength(1);
  });
});
