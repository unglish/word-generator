import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../index.js";
import "./engines/sound-first.js";
import { loadSoundFirstTables } from "./engines/sound-first-data.js";

const config = { ...englishConfig, rootEngine: "sound-first" };
const generator = createGenerator(config);

describe("sound-first lexical roots", () => {
  it.each(["onset", "coda"] as const)("honors a single-phone medial %s ban at draw time", position => {
    const phone = position === "onset" ? "t" : "n";
    function withWeight(weight: number) {
      const weights = position === "onset" ? { onset: { t: weight } } : { coda: { nonFinal: { n: weight } } };
      return createGenerator({ ...config, clusterWeights: { ...config.clusterWeights, ...weights } });
    }

    function countDraws(engine: typeof generator) {
      let matches = 0;
      for (let seed = 0; seed < 128; seed++) {
        const word = engine.generateWord({ seed, syllableCount: 3, morphology: false, trace: true });
        const drawn = word.trace!.stages.find(stage => stage.name === "engineDraws")!.after;
        const medial = position === "onset" ? drawn.slice(1) : drawn.slice(0, -1);
        matches += medial.filter(s => s[position].length === 1 && s[position][0] === phone).length;
      }
      return matches;
    }

    expect(countDraws(withWeight(1))).toBeGreaterThan(0);
    expect(countDraws(withWeight(0))).toBe(0);
  });

  it("excludes an explicitly banned coda-onset pair from medial draws", () => {
    const constraint = englishConfig.clusterConstraint!;
    const banned = createGenerator({ ...config, clusterConstraint: {
      ...constraint, banned: [...(constraint.banned ?? []), ["n", "t"]],
    } });
    function hasJoin(engine: typeof generator, seed: number) {
      const word = engine.generateWord({ seed, syllableCount: 3, morphology: false, trace: true });
      const drawn = word.trace!.stages.find(stage => stage.name === "engineDraws")!.after;
      return drawn.some((s, i) => s.coda.at(-1) === "n" && drawn[i + 1]?.onset[0] === "t");
    }
    const seeds = Array.from({ length: 128 }, (_, seed) => seed);
    expect(seeds.some(seed => hasJoin(generator, seed))).toBe(true);
    expect(seeds.some(seed => hasJoin(banned, seed))).toBe(false);
  });

  it("divides the selected sound sequence at the longest audited onset before stress", () => {
    const { auditedOnsets } = loadSoundFirstTables();
    const observedCodaLengths = new Set<number>();
    for (let syllableCount = 1; syllableCount <= 7; syllableCount++) {
      for (let seed = 0; seed < 32; seed++) {
        const word = generator.generateWord({ seed, syllableCount, morphology: false, trace: true });
        const trace = word.trace!;
        const drawn = trace.stages.find(stage => stage.name === "engineDraws")!.after;
        const plan = trace.interludePlan!;
        const boundaries = trace.derivedBoundaries!;
        expect(trace.engine).toBe("sound-first");
        expect(trace.syllablePlans).toBeUndefined();
        expect(plan.interludeLengths).toHaveLength(syllableCount - 1);
        expect(drawn).toHaveLength(syllableCount);
        expect(drawn.every(s => s.nucleus.length === 1 && !s.stress)).toBe(true);
        expect(drawn[0].onset).toHaveLength(plan.initialOnsetLength);
        expect(drawn[drawn.length - 1].coda).toHaveLength(plan.finalCodaLength);
        expect(boundaries.sounds).toEqual(drawn.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda]));
        expect(boundaries.codaLengths).toEqual(drawn.slice(0, -1).map(s => s.coda.length));
        for (let gap = 0; gap < drawn.length - 1; gap++) {
          const consonants = [...drawn[gap].coda, ...drawn[gap + 1].onset];
          expect(consonants).toHaveLength(plan.interludeLengths[gap]);
          const cuts = Array.from({ length: consonants.length + 1 }, (_, cut) => cut);
          const firstLegalCut = cuts.find(cut => auditedOnsets.has(consonants.slice(cut).join(" ")));
          expect(boundaries.codaLengths[gap]).toBe(firstLegalCut);
          observedCodaLengths.add(boundaries.codaLengths[gap]);
        }
        const stress = trace.stages.find(stage => stage.name === "applyStress")!;
        expect(stress.after.some(s => s.stress === "ˈ")).toBe(true);
      }
    }
    expect(observedCodaLengths.has(0)).toBe(true);
    expect([...observedCodaLengths].some(length => length > 0)).toBe(true);
  });

  it.each(["text", "lexicon"] as const)("replays a continuous %s stream through the public generator", mode => {
    const tracedRand = createSeededRng(588);
    const untracedRand = createSeededRng(588);
    const replayRand = createSeededRng(588);
    const replay = createGenerator(config);
    for (let i = 0; i < 64; i++) {
      const options = { mode, morphology: true, trace: true };
      const word = generator.generateWord({ ...options, rand: tracedRand });
      expect(replay.generateWord({ ...options, rand: replayRand })).toEqual(word);
      const { trace, ...output } = word;
      expect(generator.generateWord({ ...options, trace: false, rand: untracedRand })).toEqual(output);
      expect(trace!.attempts).toBe(trace!.selection!.attemptsExecuted - 1);
    }
  });

  it("uses the fitted edge draws when a root has no medial boundary", () => {
    const fitted = createGenerator(englishConfig);
    for (let seed = 0; seed < 64; seed++) {
      const options = { seed, mode: "lexicon" as const, syllableCount: 1, morphology: false, trace: true };
      const baseline = fitted.generateWord(options);
      const candidate = generator.generateWord(options);
      expect(candidate.trace!.interludePlan!.interludeLengths).toEqual([]);
      expect(candidate.trace!.derivedBoundaries!.codaLengths).toEqual([]);
      expect(candidate.lexical).toEqual(baseline.lexical);
      expect(candidate.pronunciation).toBe(baseline.pronunciation);
      expect(candidate.written).toEqual(baseline.written);
      expect(candidate.trace!.selection).toEqual(baseline.trace!.selection);
    }
  });
});
