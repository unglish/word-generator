import type { LanguageConfig } from "../config/language.js";
import { configSections } from "../core/config-sections.js";
import { fittedClusterAllowed, rimeAccept } from "../core/engines/fitted-common.js";
import { cloneSyllables } from "../core/lexical.js";
import { repairRootNuclei, repairStressedNuclei } from "../core/nucleus-repair.js";
import { runRootRepairs } from "../core/repair.js";
import { isOnsetAllowedAfter } from "../core/rime-compatibility.js";
import { buildRootPhonology, rootRules } from "../core/root-engine.js";
import { prepareRootFinalCodas } from "../core/root-final-codas.js";
import type { Phoneme, Syllable, WordGenerationContext } from "../types.js";

/** The part of a root that breaks a rule. A join is where one syllable meets the next. */
export type RefusedPart = "start" | "end" | "join" | "vowel";

const text = (sounds: readonly Phoneme[]) => sounds.map(({ sound }) => sound).join(" ");
const consonants = (syllables: readonly Syllable[]) =>
  syllables.map(({ onset, coda }) => `${text(onset)}/${text(coda)}`).join(".");

/**
 * Check a root's sounds against a config's rules, with the generator's own
 * code. Gives the first part that breaks a rule, or undefined if none does.
 */
export function soundChecker(config: LanguageConfig) {
  const { phonology, root } = configSections(config);
  const rules = rootRules(root, buildRootPhonology(phonology));
  const startAllowed = [true, false].map((first) => fittedClusterAllowed(rules, "onset", first));
  const endAllowed = [true, false].map((last) => fittedClusterAllowed(rules, "coda", last));
  const listed = root.edges.final && prepareRootFinalCodas(rules.tables, root.edges.final.counts);
  const rootEndings = listed && new Set(["", ...[...listed.values()]
    .flatMap((byLength) => [...byLength.values()].flat().map(([coda]) => text(coda)))]);

  return (syllables: readonly Syllable[]): RefusedPart | undefined => {
    const last = syllables.length - 1;
    if (syllables.some(({ onset }, i) => !startAllowed[i === 0 ? 0 : 1](onset)
      || !isOnsetAllowedAfter(onset, syllables[i - 1]?.nucleus.at(-1)?.sound, syllables[i - 1]?.coda ?? [], rules.nucleusRepair.rimes.onsetRime))) return "start";
    if (syllables.some(({ coda }, i) =>
      i === last && rootEndings ? !rootEndings.has(text(coda)) : !endAllowed[i === last ? 0 : 1](coda))) return "end";

    let replacesVowel = false;
    const word = { syllables: cloneSyllables([...syllables]), written: { clean: "", hyphenated: "" }, pronunciation: "" };
    const context: WordGenerationContext = {
      word, syllableCount: syllables.length, currSyllableIndex: 0,
      rand: () => { replacesVowel = true; return 0; },
    };
    runRootRepairs(word, rules.repairs, rules.tables);
    if (consonants(word.syllables) !== consonants(syllables)) return "join";

    repairStressedNuclei(context, rules.nucleusRepair);
    repairRootNuclei(context, rules.nucleusRepair);
    const rimesAllowed = syllables.every(({ onset, nucleus, coda }, i) => rimeAccept(rules, onset, i === last)(nucleus, coda));
    return replacesVowel || !rimesAllowed ? "vowel" : undefined;
  };
}
