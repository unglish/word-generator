import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import {
  FITTED_CLASS_BACKOFF_ALPHA,
  pickNucleusRows,
  SPARSE_CONTEXT_MIN,
} from "./fitted-common.js";
import { createClusterSampler } from "./fitted-sampling.js";
import { phonemes } from "../../elements/phonemes.js";
import {
  loadFittedEngineTables,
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
  it("fitted seed 1726: plural after root /g/ realizes word-final /gz/", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ONSET_ENGINE_ID,
    });
    const word = generateWord({
      seed: 1726,
      morphology: true,
      trace: true,
    });
    expect(word.written.clean).toBe("spigs");
    expect(word.pronunciation).toBe("spɪgz");
    expect(word.trace?.morphology?.suffix).toBe("s");
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    expect(draws[0]?.coda).toEqual(["g"]);
    expect(word.lexical?.root[0]?.coda.map((p) => p.sound)).toEqual(["g"]);
    expect(word.syllables[0]?.coda.map((p) => p.sound)).toEqual(["g", "z"]);
  });
});

describe("fitted cluster sampling respects accept on every returned cluster", () => {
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
    expect(pSchwa).toBeGreaterThan(0.11);
    expect(pSchwa).toBeLessThan(0.12);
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
    expect(word.written.clean).toBe("frapyas");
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
