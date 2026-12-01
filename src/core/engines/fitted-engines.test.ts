import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { listRootEngines } from "./registry.js";
import { INDEPENDENT_ENGINE_ID } from "./independent.js";
import { VOWEL_NEIGHBOR_ENGINE_ID } from "./vowel-neighbor.js";
import { JOINT_RIME_ENGINE_ID } from "./joint-rime.js";
import { JOINT_RIME_ONSET_ENGINE_ID } from "./joint-rime-onset.js";
import {
  drawCluster,
  FITTED_CLASS_BACKOFF_ALPHA,
  pickNucleusRows,
  SPARSE_CONTEXT_MIN,
} from "./fitted-common.js";
import {
  loadFittedEngineTables,
  type FittedWeightedOutcome,
} from "./fitted-data.js";
import { histogram } from "../../../evaluation/corpus/joint.js";
import {
  estimateClassBackoff,
  outcomeProbability,
} from "../../../evaluation/corpus/fit-estimate.js";
import "../../test-support/stub-engines.js";

const FITTED_ENGINES = [
  INDEPENDENT_ENGINE_ID,
  VOWEL_NEIGHBOR_ENGINE_ID,
  JOINT_RIME_ENGINE_ID,
  JOINT_RIME_ONSET_ENGINE_ID,
].filter((id) => listRootEngines().includes(id));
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

describe("fitted E3 engines", () => {
  it("registers fitted engines without changing the default", () => {
    const registered = listRootEngines();
    for (const id of FITTED_ENGINES) expect(registered).toContain(id);
    const { generateWord } = createGenerator(englishConfig);
    expect(generateWord({ seed: 555_100, morphology: false, trace: true }).trace?.engine)
      .toBe("legacy-weighted");
  });

  for (const engine of FITTED_ENGINES) {
    it(`runs ${engine} through the public generator API deterministically`, () => {
      const { generateWord } = createGenerator({ ...englishConfig, rootEngine: engine });
      const a = generateWord({ seed: 555_200, morphology: false, trace: true });
      const b = generateWord({ seed: 555_200, morphology: false, trace: true });
      expect(a.trace?.engine).toBe(engine);
      expect(a.written.clean).toBe(b.written.clean);
      expect(a.pronunciation).toBe(b.pronunciation);
      expect(a.syllables.length).toBeGreaterThan(0);
      expect(a.written.clean.length).toBeGreaterThan(0);
    });
  }
});

describe("fitted engines share variety final-coda legality", () => {
  const mono = {
    morphology: false,
    syllableCount: 1,
    mode: "lexicon" as const,
    trace: true,
  };

  it("rejects stock English /gz/ on fitted engines including joint-rime-onset 2510/13083", () => {
    const cases = [
      { engine: INDEPENDENT_ENGINE_ID, seed: 19120 },
      { engine: VOWEL_NEIGHBOR_ENGINE_ID, seed: 115 },
      { engine: JOINT_RIME_ONSET_ENGINE_ID, seed: 2510 },
      { engine: JOINT_RIME_ONSET_ENGINE_ID, seed: 13083 },
    ] as const;
    for (const { engine, seed } of cases) {
      const { generateWord } = createGenerator({ ...englishConfig, rootEngine: engine });
      const word = generateWord({ ...mono, seed });
      expect(word.trace?.engine).toBe(engine);
      expect(word.syllables[0]?.coda.map((p) => p.sound).join(",")).not.toBe("g,z");
      expect(word.pronunciation.endsWith("gz")).toBe(false);
    }
  });

  it("honours an explicit /ns/ ban across all four fitted engines", () => {
    const config = {
      ...englishConfig,
      bannedWordFinalCodas: [
        ...(englishConfig.bannedWordFinalCodas ?? []),
        ["n", "s"],
      ],
    };
    const cases = [
      { engine: INDEPENDENT_ENGINE_ID, seed: 7, before: ["n", "s"] },
      { engine: VOWEL_NEIGHBOR_ENGINE_ID, seed: 89, before: ["n", "s"] },
      { engine: JOINT_RIME_ENGINE_ID, seed: 81, before: ["n", "s"] },
      { engine: JOINT_RIME_ONSET_ENGINE_ID, seed: 67, before: ["n", "s"] },
    ] as const;
    for (const { engine, seed, before } of cases) {
      const banned = createGenerator({ ...config, rootEngine: engine }).generateWord({
        ...mono,
        seed,
      });
      expect(banned.syllables[0]?.coda.map((p) => p.sound)).not.toEqual([...before]);
      expect(banned.pronunciation.endsWith("ns")).toBe(false);
    }
    // Legacy already refused /ns/ for these seeds under the custom ban.
    const legacy = createGenerator(config).generateWord({ ...mono, seed: 67 });
    expect(legacy.syllables[0]?.coda.map((p) => p.sound)).not.toEqual(["n", "s"]);
  });

  it("keeps default legacy-weighted outputs unchanged for spot seeds", () => {
    for (const seed of [1, 42, 99, 2510, 13083]) {
      const a = createGenerator(englishConfig).generateWord({
        seed,
        morphology: false,
        mode: "lexicon",
      });
      const b = createGenerator({
        ...englishConfig,
        rootEngine: "legacy-weighted",
      }).generateWord({ seed, morphology: false, mode: "lexicon" });
      expect(a.written.clean).toBe(b.written.clean);
      expect(a.pronunciation).toBe(b.pronunciation);
      expect(a.trace?.engine ?? "legacy-weighted").toBe("legacy-weighted");
    }
  });

  it("rejects /str/ when onset /st/ is hard-banned (seed 21)", () => {
    const config = {
      ...englishConfig,
      clusterWeights: {
        ...englishConfig.clusterWeights,
        onset: { "s,t": 0 },
      },
    };
    for (const engine of FITTED_ENGINES) {
      const { generateWord } = createGenerator({ ...config, rootEngine: engine });
      const word = generateWord({ ...mono, seed: 21 });
      const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
      expect(onset.join(","), `${engine} onset`).not.toBe("s,t,r");
      expect(onset.slice(0, 2).join(","), `${engine} prefix`).not.toBe("s,t");
    }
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
    for (const engine of FITTED_ENGINES) {
      const { generateWord } = createGenerator({ ...config, rootEngine: engine });
      let sawStr = false;
      for (let seed = 1; seed <= 500 && !sawStr; seed++) {
        const word = generateWord({ ...mono, seed });
        const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
        expect(onset.join(",")).not.toBe("t,r");
        if (onset.join(",") === "s,t,r") sawStr = true;
      }
      expect(sawStr, `${engine} never drew allowed /str/`).toBe(true);
    }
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
    for (const engine of FITTED_ENGINES) {
      const { generateWord } = createGenerator({ ...config, rootEngine: engine });
      const word = generateWord({ ...mono, seed: 21 });
      const onset = word.syllables[0]?.onset.map((p) => p.sound) ?? [];
      expect(onset.join(","), `${engine}`).not.toBe("j");
      expect(bannedOnsets).not.toContain(onset.join(","));
      expect(word.written.clean.length).toBeGreaterThan(0);
    }
  });
});

describe("fitted morphology vs bare-root coda bans", () => {
  it("independent seed 756: plural after root /g/ realizes word-final /gz/", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: INDEPENDENT_ENGINE_ID,
    });
    const word = generateWord({
      seed: 756,
      morphology: true,
      mode: "lexicon",
      trace: true,
    });
    expect(word.written.clean).toBe("kergs");
    expect(word.pronunciation).toBe("kʰɚgz");
    expect(word.trace?.morphology?.suffix).toBe("s");
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    expect(draws[0]?.coda).toEqual(["g"]);
    expect(word.lexical?.root[0]?.coda.map((p) => p.sound)).toEqual(["g"]);
    expect(word.syllables[0]?.coda.map((p) => p.sound)).toEqual(["g", "z"]);
  });
});

describe("drawCluster respects accept on every returned cluster", () => {
  it("never returns a cluster rejected by accept, including fallbacks", () => {
    const tables = loadFittedEngineTables();
    const rows = tables.onsetByPos.mono;
    const pool = Array.from(englishConfig.phonemeMaps.onset.values()).flat();
    // Reject every multi-phone cluster and /j/; only short non-j onsets pass.
    const accept = (phones: { sound: string }[]) => {
      if (phones.length === 0) return false;
      if (phones.some((p) => p.sound === "j")) return false;
      return phones.length === 1;
    };
    const rand = createSeededRng(21);
    for (let i = 0; i < 64; i++) {
      const phones = drawCluster(rows, pool, rand, 3, accept);
      expect(accept(phones)).toBe(true);
      expect(phones).toHaveLength(1);
      expect(phones[0]?.sound).not.toBe("j");
    }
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
    const runtime = normalize(pickNucleusRows(tables, "init", "ʒ", "onset-conditioned"));
    expect(maxAbsError(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect(totalVariation(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect([...runtime.keys()].some((outcome) => outcome !== "ɑ")).toBe(true);
  });

  it("matches fit-estimate.ts for unseen init|zzz (~11.23% schwa, not medial marginal)", () => {
    const tables = loadFittedEngineTables();
    expect(tables.nucleusByOnset["init|zzz"]).toBeUndefined();
    const offline = offlineFitEstimateDistribution("init|zzz");
    const runtime = normalize(pickNucleusRows(tables, "init", "zzz", "onset-conditioned"));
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
    const runtime = normalize(pickNucleusRows(tables, "init", "s", "onset-conditioned"));
    const raw = normalize(exact!);
    expect(maxAbsError(runtime, offline)).toBeLessThan(X4_MAX_ABS_ERROR);
    expect(totalVariation(offline, raw)).toBeLessThan(0.05);
  });
});

const emptyOnsetVnConfig = {
  ...englishConfig,
  rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
  hiatusPolicy: {
    ...englishConfig.hiatusPolicy!,
    planGuardProbability: 0,
  },
  generationWeights: {
    ...englishConfig.generationWeights,
    onsetLength: {
      ...englishConfig.generationWeights.onsetLength,
      followingNucleus: [[0, 100]],
      default: [[0, 100]],
    },
  },
} as const;

describe("vowel-neighbor reservation carry", () => {
  it("carries an open-syllable vowel neighbor into the next nucleus when the plan has empty onset", () => {
    const { generateWord } = createGenerator(emptyOnsetVnConfig);

    let applied:
      | { syllableIndex: number; sound: string; reason: string; kind: string }
      | undefined;
    for (let seed = 1; seed < 5_000 && !applied; seed++) {
      const word = generateWord({
        seed,
        morphology: false,
        trace: true,
        syllableCount: 2,
      });
      const hit = word.trace?.structural.find(
        (e) =>
          e.event === "vowelNeighborReservation" &&
          e.kind === "nucleus" &&
          e.reason === "applied",
      );
      if (hit && hit.event === "vowelNeighborReservation") {
        applied = hit;
        const drawn = word.trace?.stages?.find((s) => s.name === "engineDraws")?.after;
        const atDraw = drawn?.[hit.syllableIndex];
        expect(atDraw?.onset ?? null).toEqual([]);
        expect(atDraw?.nucleus ?? null).toEqual([hit.sound]);
      }
    }
    expect(applied).toBeDefined();
  });

  it("traces dropped-shape-onset for seed 5 under default English plans", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
    });
    const word = generateWord({
      seed: 5,
      morphology: false,
      trace: true,
      syllableCount: 2,
    });
    expect(word.written.clean).toBe("fivorn");
    const drop = word.trace?.structural.find(
      (e) =>
        e.event === "vowelNeighborReservation" &&
        e.kind === "nucleus" &&
        e.reason === "dropped-shape-onset",
    );
    expect(drop).toBeDefined();
    expect(drop && drop.event === "vowelNeighborReservation" ? drop.sound : undefined).toBe("ə");
  });

  it("seed 190: does not claim /ŋ/ applied when engineDraws onset is /str/", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
    });
    const word = generateWord({
      seed: 190,
      morphology: false,
      trace: true,
      syllableCount: 2,
      mode: "lexicon",
    });
    expect(word.written.clean).toBe("fastriss");
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    expect(draws[1]?.onset).toEqual(["s", "t", "r"]);
    const reservation = word.trace!.structural.find(
      (e) => e.event === "vowelNeighborReservation" && e.syllableIndex === 1,
    );
    expect(reservation).toMatchObject({
      event: "vowelNeighborReservation",
      kind: "onset",
      sound: "ŋ",
      reason: "dropped-onset-lead",
      plannedOnsetLength: 3,
      onsetLength: 3,
    });
  });

  it("seed 15801: drops /k/ reservation when planned length-3 onset exists without that lead", () => {
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
    });
    const word = generateWord({
      seed: 15801,
      morphology: false,
      trace: true,
      syllableCount: 2,
      mode: "lexicon",
    });
    expect(word.trace!.syllablePlans?.[1]?.onsetLength).toBe(3);
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    expect(draws[1]?.onset).toEqual(["s", "k", "r"]);
    const reservation = word.trace!.structural.find(
      (e) => e.event === "vowelNeighborReservation" && e.syllableIndex === 1,
    );
    expect(reservation).toMatchObject({
      event: "vowelNeighborReservation",
      kind: "onset",
      sound: "k",
      reason: "dropped-onset-lead",
      plannedOnsetLength: 3,
      onsetLength: 3,
    });
  });

  it("seed 1061: empty-onset plan drops consonant reservation (no inserted onset)", () => {
    const { generateWord } = createGenerator(emptyOnsetVnConfig);
    const word = generateWord({
      seed: 1061,
      morphology: false,
      trace: true,
      syllableCount: 2,
      mode: "lexicon",
    });
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    expect(word.trace!.syllablePlans?.[1]?.onsetLength).toBe(0);
    expect(draws[1]?.onset).toEqual([]);
    const reservation = word.trace!.structural.find(
      (e) =>
        e.event === "vowelNeighborReservation" &&
        e.kind === "onset" &&
        e.syllableIndex === 1,
    );
    expect(reservation).toMatchObject({
      sound: "f",
      reason: "dropped-shape-onset",
      plannedOnsetLength: 0,
      onsetLength: 0,
    });
  });

  it("seed 2431: carries /i:/ then records replaced-hiatus-bridge after public stages", () => {
    // Seed 1063 (“irhoin”) shifted once empty-onset plans stop applying consonant
    // reservations mid-retry; 2431 is the stable public-trace witness for the same path.
    const { generateWord } = createGenerator(emptyOnsetVnConfig);
    const word = generateWord({
      seed: 2431,
      morphology: false,
      trace: true,
      syllableCount: 2,
      mode: "lexicon",
    });
    expect(word.written.clean).toBe("urhear");
    const draws = word.trace!.stages!.find((s) => s.name === "engineDraws")!.after;
    const afterBoundary = word.trace!.stages!.find((s) => s.name === "generateSyllables")!.after;
    expect(draws[1]?.onset).toEqual([]);
    expect(draws[1]?.nucleus).toEqual(["i:"]);
    expect(afterBoundary[1]?.onset).toEqual(["h"]);
    expect(afterBoundary[1]?.nucleus).toEqual(["i:"]);
    const events = word.trace!.structural.filter(
      (e) => e.event === "vowelNeighborReservation" && e.syllableIndex === 1,
    );
    expect(events).toEqual([
      {
        event: "vowelNeighborReservation",
        syllableIndex: 1,
        kind: "nucleus",
        sound: "i:",
        reason: "applied",
      },
      {
        event: "vowelNeighborReservation",
        syllableIndex: 1,
        kind: "nucleus",
        sound: "i:",
        reason: "replaced-hiatus-bridge",
      },
    ]);
  });
});

describe("D3 onset neighbour after adjustBoundary", () => {
  it("emits onsetNeighborRedraw when trimming changes the previous phone", () => {
    if (!listRootEngines().includes(JOINT_RIME_ENGINE_ID)) return;
    const { generateWord } = createGenerator({
      ...englishConfig,
      rootEngine: JOINT_RIME_ENGINE_ID,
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
  it("scores prefixed seed 96 against the root span, not the prefix", () => {
    const { generateWord } = createGenerator(englishConfig);
    const word = generateWord({ seed: 96, morphology: true, trace: true, mode: "lexicon" });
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
  it("engineDraws keeps /pt/ before sspBoundaryDrop shortens generateSyllables to /p/", () => {
    const { generateWord } = createGenerator(englishConfig);
    const word = generateWord({ seed: 17, morphology: true, trace: true, mode: "lexicon" });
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
      rootEngine: VOWEL_NEIGHBOR_ENGINE_ID,
    });
    const rand = createSeededRng(69212153);
    expect(() => {
      for (let i = 0; i < 500; i++) {
        generateWord({ mode: "lexicon", morphology: true, rand, trace: true });
      }
    }).not.toThrow();
  });
});
