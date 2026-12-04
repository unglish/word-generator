import type { Syllable } from "../../types.js";
import { rootRules, repetitionForMode, type RootPhonology, type InterludeRootEngine } from "../root-engine.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { traceStage } from "../trace.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import {
  codaAccept, drawCluster, drawCodaForNucleus, finishLexicalRoot, fittedClusterAllowed, nucleusAccept,
  pickNucleusRows, pickOnsetRows, prepareRimes, type FittedEdgeConfig,
} from "./fitted-common.js";
import { makeInterludePlanner } from "./interlude-plan.js";
import type { SoundFirstTables } from "./sound-first-data.js";
import { prepareWindows } from "./sound-first-windows.js";

export const SOUND_FIRST_ENGINE_ID = "sound-first";

export interface SoundFirstConfig extends FittedEdgeConfig {
  windows: SoundFirstTables;
}

export function createSoundFirstEngine(config: SoundFirstConfig, phonology: RootPhonology): InterludeRootEngine {
  const rules = rootRules(config, phonology);
  const { tables } = rules;
  const { auditedOnsets, transitions } = config.windows;
  const fitted = config.model;
  const windows = prepareWindows(rules, config.glideAfterOpenSyllable, transitions, auditedOnsets);
  const acceptInitial = fittedClusterAllowed(rules, "onset", true);
  const acceptMedial = fittedClusterAllowed(rules, "onset", false);
  const bridges = resolveWeightedPhonemes(config.hiatusBridges, tables.phonemeBySound)
    .filter(([phone]) => acceptMedial([phone]));
  const rimes = new Map<string, ReturnType<typeof prepareRimes>>();
  const preserve = config.rootRepetition?.preserveCodaInitials;
  const preserved = preserve && new Set(preserve);
  return {
    id: SOUND_FIRST_ENGINE_ID,
    planInterludes: makeInterludePlanner({ shape: config.shape, limits: tables }, fitted, windows.lengthWeights),
    buildFromInterludes(plan, input) {
      const { trace } = input;
      const rootRepetition = repetitionForMode(config.rootRepetition, input.mode);
      const word = { syllables: [] as Syllable[], pronunciation: "", written: { clean: "", hyphenated: "" } };
      const count = plan.interludeLengths.length + 1;
      traceStage(trace, "engineDraws", word, () => {
        const rand = input.streams("select_segments");
        const pos = count === 1 ? "mono" : "init";
        const onset = drawCluster(pickOnsetRows(fitted, pos, undefined), tables.positionPhonemes.onset,
          rand, plan.initialOnsetLength, acceptInitial);
        const firstVowel = drawCluster(pickNucleusRows(fitted, pos, onset.at(-1)?.sound ?? "#", tables.phonemeBySound),
          tables.positionPhonemes.nucleus, rand, 1, nucleusAccept(rules, onset))[0];
        let current: Syllable = { onset: [...onset], nucleus: [firstVowel], coda: [] };
        word.syllables.push(current);
        for (const length of plan.interludeLengths) {
          const vowel = current.nucleus[0].sound;
          const previous = word.syllables.at(-2);
          const repeated = count >= (rootRepetition?.minimumNucleusSyllables ?? 3)
            && previous?.nucleus[0].sound === vowel;
          const destination = count < 3 ? undefined : word.syllables.length === count - 1 ? "final" : "internal";
          const window = windows.draw(vowel, current.onset, length, repeated, rootRepetition, rand, destination);
          current.coda = [...window.coda];
          current = { onset: [...window.onset], nucleus: [window.rightVowel], coda: [] };
          word.syllables.push(current);
        }
        const edge = count === 1 ? "mono" : "final";
        const key = input.mode + "/" + edge;
        let table = rimes.get(key);
        if (!table) {
          table = prepareRimes(rules, config, edge, input.mode);
          rimes.set(key, table);
        }
        current.coda = drawCodaForNucleus(table, current.onset, current.nucleus, plan.finalCodaLength,
          codaAccept(rules, current.onset, current.nucleus, true), rootRepetition, preserved, rand);
        trace?.recordDerivedBoundaries({
          sounds: word.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound)),
          codaLengths: word.syllables.slice(0, -1).map(s => s.coda.length),
        });
      });
      traceStage(trace, "generateSyllables", word, () =>
        repairVowelHiatus(bridges, word.syllables, input.streams("repair_vowel_hiatus"), trace));
      return finishLexicalRoot(word, undefined, input, rules, SOUND_FIRST_ENGINE_ID);
    },
  };
}
