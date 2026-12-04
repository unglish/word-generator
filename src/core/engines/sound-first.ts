import type { Phoneme, Syllable } from "../../types.js";
import { rootRules, repetitionForMode, type RootRulesConfig, type RootPhonology, type InterludeRootEngine } from "../root-engine.js";
import { repairVowelHiatus } from "../segment-boundaries.js";
import { traceStage } from "../trace.js";
import { fittedClusterAccept } from "./fitted-cluster-legality.js";
import {
  codaAccept, drawCluster, finishLexicalRoot, nucleusAccept, onsetAccept, pickNucleusRows, pickOnsetRows,
} from "./fitted-common.js";
import type { FittedEngineTables } from "./fitted-data.js";
import type { RootShapeWeights } from "../shape-planner.js";
import type { GenerationMode } from "../../types.js";
import { resolveWeightedPhonemes } from "../phonotactic-tables.js";
import { fittedEdgeConfigFromLanguage } from "./language-adapters.js";
import { makeInterludePlanner } from "./interlude-plan.js";
import { drawCodaForNucleus, prepareRimes } from "./joint-rime-onset.js";
import { registerRootEngine } from "./registry.js";
import { loadSoundFirstTables, type SoundFirstTables } from "./sound-first-data.js";
import { canonicalCodaLength, prepareWindows } from "./sound-first-windows.js";

const SOUND_FIRST_ENGINE_ID = "sound-first";

/** Assign the complete sampled sequence to syllables, retaining every phone in order. */
function deriveSyllables(phones: Phoneme[], nuclei: number[], auditedOnsets: ReadonlySet<string>): Syllable[] {
  let start = 0;
  return nuclei.map((index, i) => {
    const next = nuclei[i + 1];
    const run = next === undefined ? [] : phones.slice(index + 1, next).map(phone => phone.sound);
    const end = next === undefined ? phones.length : index + 1 + canonicalCodaLength(run, auditedOnsets);
    const syllable = { onset: phones.slice(start, index), nucleus: [phones[index]], coda: phones.slice(index + 1, end) };
    start = end;
    return syllable;
  });
}

export interface SoundFirstConfig extends RootRulesConfig {
  model: FittedEngineTables;
  shape: RootShapeWeights;
  rootFinalCodas?: Partial<Record<GenerationMode, Readonly<Record<string, number>>>>;
  hiatusBridges: readonly (readonly [string, number])[];
  glideAfterOpenSyllable: boolean;
  windows: SoundFirstTables;
  bannedJoins: ReadonlySet<string>;
}

export function createSoundFirstEngine(config: SoundFirstConfig, phonology: RootPhonology): InterludeRootEngine {
  const rules = rootRules(config, phonology);
  const { tables } = rules;
  const { auditedOnsets, transitions } = config.windows;
  const fitted = config.model;
  const windows = prepareWindows(rules, config, transitions, auditedOnsets);
  const hardOnset = onsetAccept(rules);
  const edgeOnset = fittedClusterAccept(tables, "onset", true);
  const medialOnset = fittedClusterAccept(tables, "onset", false);
  const acceptInitial = (phones: Phoneme[]) => hardOnset(phones) && edgeOnset(phones);
  const bridges = resolveWeightedPhonemes(config.hiatusBridges, tables.phonemeBySound).filter(([phone]) => hardOnset([phone]) && medialOnset([phone]));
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
        const phones = [...onset, firstVowel];
        const nuclei = [onset.length];
        let previousOnset = onset;
        let vowel = firstVowel;
        for (const length of plan.interludeLengths) {
          const prior = nuclei.at(-2);
          const repeated = count >= (rootRepetition?.minimumNucleusSyllables ?? 3)
            && prior !== undefined && phones[prior].sound === vowel.sound;
          const destination = count < 3 ? undefined : nuclei.length === count - 1 ? "final" : "internal";
          const window = windows.draw(vowel.sound, previousOnset, length, repeated, rootRepetition, rand, destination);
          phones.push(...window.consonants);
          nuclei.push(phones.length);
          phones.push(window.rightVowel);
          previousOnset = window.onset;
          vowel = window.rightVowel;
        }
        const edge = count === 1 ? "mono" : "final";
        const key = input.mode + "/" + edge;
        let table = rimes.get(key);
        if (!table) {
          table = prepareRimes(rules, config, edge, input.mode);
          rimes.set(key, table);
        }
        phones.push(...drawCodaForNucleus(table, previousOnset, [vowel], plan.finalCodaLength,
          codaAccept(rules, previousOnset, [vowel], true), rootRepetition, preserved, rand));
        word.syllables = deriveSyllables(phones, nuclei, auditedOnsets);
        trace?.recordDerivedBoundaries({
          sounds: phones.map(p => p.sound), codaLengths: word.syllables.slice(0, -1).map(s => s.coda.length),
        });
      });
      traceStage(trace, "generateSyllables", word, () =>
        repairVowelHiatus(bridges, word.syllables, input.streams("repair_vowel_hiatus"), trace));
      return finishLexicalRoot(word, undefined, input, rules, SOUND_FIRST_ENGINE_ID);
    },
  };
}

registerRootEngine({
  id: SOUND_FIRST_ENGINE_ID,
  configFromLanguage(language): SoundFirstConfig {
    const bannedJoins = new Set<string>();
    for (const [left, followers] of Object.entries(language.clusterWeights?.boundary ?? {})) {
      for (const [right, weight] of Object.entries(followers)) {
        if (weight === 0) bannedJoins.add(left + "|" + right);
      }
    }
    return { ...fittedEdgeConfigFromLanguage(language), windows: loadSoundFirstTables(), bannedJoins };
  },
  create: createSoundFirstEngine,
});
