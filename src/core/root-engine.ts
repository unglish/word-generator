/** What a root engine gives the generator, and the steps every root goes through after its sounds are drawn. */
import type { RootRules } from "../config/language.js";
import type { Syllable } from "../types.js";
import { alternateFinalVowel, clearBannedSecondaryStress, repairRootVowels, repairStressedVowels } from "./nucleus-repair.js";
import type { Phonology } from "./phonology.js";
import type { RootEdges } from "./shape-planner.js";
import type { AttemptStreams } from "./stage-streams.js";
import { traceStage, type RootSize, type WordTrace } from "./trace.js";
import { WordHarmony } from "./vowel-harmony.js";
import type { RNG } from "../utils/random.js";

export interface RootPlan extends RootSize {
  readonly edges: RootEdges;
  /** Whether a suffix will follow, and whether it leaves the root's stress alone. */
  readonly suffixed: "no" | "neutral" | "other";
}

export interface RootDraft {
  syllables: Syllable[];
}

export interface RootEngine {
  /** Lengths that hold for every attempt at one word's root. */
  readonly drawEdges: (size: RootSize, rand: RNG) => RootEdges;
  readonly buildRoot: (plan: RootPlan, streams: AttemptStreams, trace: WordTrace | undefined) => Syllable[];
}

export const copySyllable = ({ onset, nucleus, coda, stress }: Syllable): Syllable => ({ onset: [...onset], nucleus: [...nucleus], coda: [...coda], stress });

/** Each syllable's stress as a letter: primary, secondary or unstressed. */
const STRESS_MARKS: Readonly<Record<string, Syllable["stress"]>> = { P: "ˈ", S: "ˌ" };

/** Stress the root and replace the vowels that its stress or its joins rule out. */
export const createRootFinisher = ({ unstressedFinalNuclei }: RootRules, phonology: Phonology) =>
  (draft: RootDraft, stress: string, { suffixed }: RootPlan, streams: AttemptStreams, trace: WordTrace | undefined): void => {
    const { syllables } = draft;
    traceStage(trace, "applyStress", draft, () => {
      syllables.forEach((syllable, i) => { syllable.stress = STRESS_MARKS[stress[i]]; });
    });
    const root = { syllables, start: 0, harmony: new WordHarmony(phonology.vowelHarmony, syllables) };
    const stage = { rand: streams("post_stress_repair"), trace };
    traceStage(trace, "repairStressedNuclei", draft, () => repairStressedVowels(phonology, syllables, root, "repairStressedNuclei", stage));
    traceStage(trace, "repairNucleusWordPositions", draft, () => {
      repairRootVowels(phonology, syllables, root, stage);
      clearBannedSecondaryStress(phonology, syllables, trace);
    });
    if (!unstressedFinalNuclei) return;
    traceStage(trace, "alternateUnstressedRootNuclei", draft, () =>
      alternateFinalVowel(unstressedFinalNuclei, phonology, syllables, suffixed, stage));
  };
