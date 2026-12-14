import type { Syllable } from "../../types.js";
import { rootRules, type RootPhonology, type InterludeRootEngine } from "../root-engine.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { traceStage } from "../trace.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import {
  createNucleusSampler, finishLexicalRoot, fittedClusterAllowed,
  pickOnsetRows, prepareRimes, type FittedEdgeConfig,
} from "./fitted-common.js";
import { createClusterSampler } from "./fitted-sampling.js";
import { makeInterludePlanner } from "./interlude-plan.js";
import type { SoundFirstTables } from "./sound-first-data.js";
import { prepareWindows } from "./sound-first-windows.js";
import {
  drawPlannedPattern, protoCounters, protoPosition, protoVariant, setPlannedPattern, type ProtoLevel,
} from "../proto-stress.js";

export const SOUND_FIRST_ENGINE_ID = "sound-first";

export interface SoundFirstConfig extends FittedEdgeConfig {
  windows: SoundFirstTables;
}

export function createSoundFirstEngine(config: SoundFirstConfig, phonology: RootPhonology): InterludeRootEngine {
  const rules = rootRules(config, phonology);
  const { tables } = rules;
  const { auditedOnsets, transitions } = config.windows;
  const fitted = config.model;
  const sampleOnset = createClusterSampler(tables.positionPhonemes.onset);
  const sampleNucleus = createNucleusSampler(fitted, rules);
  const windows = prepareWindows(rules, config.glideAfterOpenSyllable, transitions, auditedOnsets);
  const acceptInitial = fittedClusterAllowed(rules, "onset", true);
  const acceptMedial = fittedClusterAllowed(rules, "onset", false);
  const bridges = resolveWeightedPhonemes(config.hiatusBridges, tables.phonemeBySound)
    .filter(([phone]) => acceptMedial([phone]));
  const rimes = new Map<string, ReturnType<typeof prepareRimes>>();
  return {
    id: SOUND_FIRST_ENGINE_ID,
    planInterludes: makeInterludePlanner({ shape: config.shape, limits: tables }, fitted, windows.lengthWeights),
    buildFromInterludes(plan, input) {
      const { trace } = input;
      const rootRepetition = config.rootRepetition;
      const word = { syllables: [] as Syllable[], pronunciation: "", written: { clean: "", hyphenated: "" } };
      const count = plan.interludeLengths.length + 1;
      traceStage(trace, "engineDraws", word, () => {
        const rand = input.streams("select_segments");
        const pos = count === 1 ? "mono" : "init";
        // PROTOTYPE variant "planned": the stress pattern is drawn before any sound.
        const pattern = protoVariant() === "planned" && count > 1
          ? drawPlannedPattern(
            Array.from({ length: count }, (_, i) => (i === count - 1 ? plan.finalCodaLength > 0 : undefined)),
            input.streams("assign_stress"),
          )
          : undefined;
        setPlannedPattern(pattern);
        if (pattern) protoCounters.planned++;
        const onset = sampleOnset(pickOnsetRows(fitted, pos, undefined),
          rand, plan.initialOnsetLength, acceptInitial);
        const firstVowel = sampleNucleus(pos, onset, rand, undefined,
          pattern ? { level: pattern[0] as ProtoLevel, position: "initial" } : undefined)[0];
        let current: Syllable = { onset: [...onset], nucleus: [firstVowel], coda: [] };
        word.syllables.push(current);
        for (const length of plan.interludeLengths) {
          const vowel = current.nucleus[0].sound;
          const previous = word.syllables.at(-2);
          const repeated = count >= (rootRepetition?.minimumNucleusSyllables ?? 3)
            && previous?.nucleus[0].sound === vowel;
          const destination = count < 3 ? undefined : word.syllables.length === count - 1 ? "final" : "internal";
          const index = word.syllables.length;
          const window = windows.draw(vowel, current.onset, length, repeated, rootRepetition, rand, destination,
            pattern ? { level: pattern[index] as ProtoLevel, position: protoPosition(index, count) } : undefined);
          current.coda = [...window.coda];
          current = { onset: [...window.onset], nucleus: [window.rightVowel], coda: [] };
          word.syllables.push(current);
        }
        const edge = count === 1 ? "mono" : "final";
        let table = rimes.get(edge);
        if (!table) {
          table = prepareRimes(rules, config, edge);
          rimes.set(edge, table);
        }
        current.coda = table.draw(current.onset, current.nucleus, plan.finalCodaLength, rand);
        trace?.recordDerivedBoundaries({
          sounds: word.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound)),
          codaLengths: word.syllables.slice(0, -1).map(s => s.coda.length),
        });
      });
      traceStage(trace, "generateSyllables", word, () =>
        repairVowelHiatus(bridges, rules.repairs, word.syllables, input.streams("repair_vowel_hiatus"), trace));
      return finishLexicalRoot(word, undefined, input, rules, SOUND_FIRST_ENGINE_ID);
    },
  };
}
