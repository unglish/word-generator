import { describe, expect, it } from "vitest";
import { createGenerator, createSeededRng, englishConfig } from "../index.js";
import "./engines/sound-first.js";
import { loadSoundFirstTables } from "./engines/sound-first-data.js";
import { bandedEnglishConfig } from "../test-support/banded-english.js";

const config = { ...englishConfig, rootEngine: "sound-first" };
const generator = createGenerator(config);

const monosyllable = { syllableCount: 1, morphology: false, trace: true } as const;

describe("sound-first root letter-length acceptance", () => {
  // English no longer chooses roots by written length; these run on the band it used.
  const bandedSoundFirst = { ...bandedEnglishConfig, rootEngine: "sound-first" };
  const banded = createGenerator(bandedSoundFirst);

  it.each([
    [1, 3, 3],
    [1, 70, 7],
    [7, 4, 14],
  ] as const)("accepts a root with %i syllables at seed %i on the first proposal", (syllableCount, seed, letters) => {
    const { trace } = banded.generateWord({ ...monosyllable, syllableCount, seed });
    expect(trace?.selection).toMatchObject({
      acceptedBy: "relaxed",
      attemptsExecuted: 1,
      scheduledRelaxedAfter: 0,
      selected: { syllables: syllableCount, letters, score: { phonemeDistance: 0, letterPenalty: 0.5 } },
    });
  });

  it("passes over a spelling two letters above the preferred range", () => {
    const selection = banded.generateWord({ ...monosyllable, seed: 284 }).trace!.selection!;
    expect(selection.proposedLengths).toContainEqual({ syllables: 1, letters: 8, phonemes: 5, count: 1 });
    expect(selection.rejectionReasons.letterLength).toBe(1);
    expect(selection.selected).toMatchObject({ letters: 6, phonemes: 5 });
    expect(selection.attemptsExecuted).toBe(2);
  });

  it("passes over a short spelling that misses the target phoneme count", () => {
    // Plan a two-phone coda but license only the shorter /m/ fallback.
    const constrained = createGenerator({
      ...bandedSoundFirst,
      phonemeLengthWeights: [[3, 1]],
      phonemeToSyllableWeights: { 3: [[1, 1]] },
      codaConstraints: { ...bandedSoundFirst.codaConstraints, bannedCodas: ["n"] },
      generationWeights: {
        ...bandedSoundFirst.generationWeights,
        codaLength: {
          ...bandedSoundFirst.generationWeights.codaLength,
          rootFinal: { counts: { "n,t": 100, m: 1 }, lengths: { 1: { 3: [[2, 1]] } } },
        },
      },
    });
    const { trace } = constrained.generateWord({ ...monosyllable, seed: 0 });
    expect(trace!.targetPhonemeCount).toBe(3);
    const selection = trace!.selection!;
    expect(selection.proposedLengths).toContainEqual(expect.objectContaining({ syllables: 1, letters: 3, phonemes: 2 }));
    expect(selection.rejectionReasons.phonemeTarget).toBe(selection.attemptsExecuted);
    expect(selection.status).toBe("fallback");
  });

  it.each([["joint-rime-onset", 70, 7], ["legacy-weighted", 3, 3]] as const)(
    "preserves the letter-length warmup for %s at seed %i (%i letters)", (rootEngine, seed, letters) => {
      const other = createGenerator({ ...bandedEnglishConfig, rootEngine });
      const selection = other.generateWord({ ...monosyllable, seed }).trace?.selection;
      expect(selection?.proposedLengths).toContainEqual(expect.objectContaining({ letters }));
      expect(selection?.rejectionReasons.warmup).toBeGreaterThan(0);
      expect(selection?.attemptsExecuted).toBeGreaterThan(1);
    },
  );

  it("still opens the two-letter monosyllable exception on the sixth proposal", () => {
    const selection = banded.generateWord({ ...monosyllable, seed: 530 }).trace?.selection;
    expect(selection).toMatchObject({
      acceptedBy: "relaxed",
      attemptsExecuted: 6,
      scheduledRelaxedAfter: 5,
      selected: { letters: 2, score: { phonemeDistance: 0, letterPenalty: 1 } },
    });
  });

  it.each([
    ["delays a length", { 1: { 3: 1 } }, 1],
    ["clears the schedule", undefined, undefined],
  ] as const)(
    "passes over the first three-letter root when the caller %s", (_, letterLengthRelaxedAfter, opening) => {
      const customized = createGenerator({
        ...bandedSoundFirst,
        syllableStructure: { ...bandedSoundFirst.syllableStructure, letterLengthRelaxedAfter },
      });
      const selection = customized.generateWord({ ...monosyllable, seed: 18 }).trace?.selection;
      expect(selection?.attemptsExecuted).toBeGreaterThan(1);
      expect(selection?.scheduledRelaxedAfter).toBe(opening);
    },
  );

  it("uses a caller's preferred range for early acceptance", () => {
    const customized = createGenerator({
      ...bandedSoundFirst,
      syllableStructure: { ...bandedSoundFirst.syllableStructure, letterLengthTargets: { 1: [1, 5, 6, 8] } },
    });
    const short = customized.generateWord({ ...monosyllable, seed: 3 }).trace?.selection;
    expect(short?.rejectionReasons.letterLength).toBeGreaterThan(0);
    expect(short?.attemptsExecuted).toBeGreaterThan(1);
    const close = customized.generateWord({ ...monosyllable, seed: 0 }).trace?.selection;
    expect(close).toMatchObject({ attemptsExecuted: 1, scheduledRelaxedAfter: 0, selected: { letters: 4 } });
  });
});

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

  it("replays a continuous stream through the public generator", () => {
    const tracedRand = createSeededRng(588);
    const untracedRand = createSeededRng(588);
    const replayRand = createSeededRng(588);
    const replay = createGenerator(config);
    for (let i = 0; i < 64; i++) {
      const options = { morphology: true, trace: true };
      const word = generator.generateWord({ ...options, rand: tracedRand });
      expect(replay.generateWord({ ...options, rand: replayRand })).toEqual(word);
      const { trace, ...output } = word;
      expect(generator.generateWord({ ...options, trace: false, rand: untracedRand })).toEqual(output);
      expect(trace!.attempts).toBe(trace!.selection!.attemptsExecuted - 1);
    }
  });

  it("uses the fitted edge draws when a root has no medial boundary", () => {
    const syllableStructure = {
      ...englishConfig.syllableStructure,
      letterLengthTargets: undefined,
      letterLengthRelaxedAfter: undefined,
    };
    const fitted = createGenerator({ ...englishConfig, syllableStructure });
    const soundFirst = createGenerator({ ...config, syllableStructure });
    for (let seed = 0; seed < 64; seed++) {
      const options = { seed, syllableCount: 1, morphology: false, trace: true };
      const baseline = fitted.generateWord(options);
      const candidate = soundFirst.generateWord(options);
      expect(candidate.trace!.interludePlan!.interludeLengths).toEqual([]);
      expect(candidate.trace!.derivedBoundaries!.codaLengths).toEqual([]);
      expect(candidate.lexical).toEqual(baseline.lexical);
      expect(candidate.pronunciation).toBe(baseline.pronunciation);
      expect(candidate.written).toEqual(baseline.written);
      expect(candidate.trace!.selection).toEqual(baseline.trace!.selection);
    }
  });
});
