import { afterEach, expect, it, vi } from "vitest";
import { createGenerator, englishConfig } from "../index.js";
import "./engines/sound-first.js";
import * as data from "./engines/sound-first-data.js";

afterEach(() => vi.restoreAllMocks());

/** Equal pooled b/d counts. One positional observation carries equal mass
 * to the Witten–Bell prior, so its consonant's expected share is 75%. */
function sampleBShare(syllableCount: number, hasInternalObservation: boolean) {
  vi.spyOn(data, "loadSoundFirstTables").mockReturnValue({
    auditedOnsets: new Set(["", "b", "d"]),
    transitions: [
      { leftVowel: "ɪ", consonants: ["b"], rightVowel: "ɪ", weight: 10,
        internalWeight: hasInternalObservation ? 1 : 0, finalWeight: 0 },
      { leftVowel: "ɪ", consonants: ["d"], rightVowel: "ɪ", weight: 10, internalWeight: 0, finalWeight: 1 },
    ],
  });
  const engine = createGenerator({ ...englishConfig, rootEngine: "sound-first" });
  const samples = 512;
  const counts = Array<number>(syllableCount - 1).fill(0);
  for (let seed = 0; seed < samples; seed++) {
    const word = engine.generateWord({ seed, syllableCount, mode: "text", morphology: false, trace: true });
    const drawn = word.trace!.stages.find(stage => stage.name === "engineDraws")!.after;
    counts.forEach((_, i) => {
      if (drawn[i + 1].onset[0] === "b") counts[i]++;
    });
  }
  return counts.map(count => count / samples);
}

it.each([
  { syllables: 2, internalObserved: true, expectedShares: [0.5] },
  { syllables: 4, internalObserved: true, expectedShares: [0.75, 0.75, 0.25] },
  { syllables: 3, internalObserved: false, expectedShares: [0.5, 0.25] },
])("mixes positional evidence for $syllables syllables with internal support $internalObserved",
  ({ syllables, internalObserved, expectedShares }) => {
    const shares = sampleBShare(syllables, internalObserved);
    // Four binomial standard errors at the maximum variance (p = 0.5).
    shares.forEach((share, i) => expect(Math.abs(share - expectedShares[i])).toBeLessThan(4 * 0.5 / Math.sqrt(512)));
  });
