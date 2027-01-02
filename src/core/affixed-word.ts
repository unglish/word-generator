/** Builds and spells the part of a word that its affixes change. */
import type { MorphologyConfig } from "../config/language.js";
import type { LexicalForm, Syllable, WrittenForm } from "../types.js";
import { createAffixJoiner, suffixVowels, type JoinedAffix, type JoinedSuffix } from "./morphology/attach.js";
import { createAffixFitter, type AffixPlan } from "./morphology/plan.js";
import { respell, soundsBeside, writeJoin } from "./morphology/spell-join.js";
import { clearBannedSecondaryStress, isStressBanned, repairStressedVowels, replaceOpenFinalVowel, type Stage } from "./nucleus-repair.js";
import type { Phonology } from "./phonology.js";
import { copySyllable } from "./root-engine.js";
import { traceStage, type MorphologyTrace, type WrittenPart } from "./trace.js";
import { WordHarmony } from "./vowel-harmony.js";

export interface AffixedWord extends LexicalForm {
  readonly prefix?: JoinedAffix;
  readonly suffix?: JoinedSuffix;
  /** A suffix on the whole word before it, which `host` keeps. */
  readonly second?: JoinedSuffix & { readonly host: readonly Syllable[] };
}

export function createAffixer(config: MorphologyConfig, phonology: Phonology) {
  const fitter = createAffixFitter(config);
  const joiner = createAffixJoiner(phonology);

  /** Join the planned affixes to a root. Throws `UnrepairableStress` if their stress has no legal vowel there. */
  function affix(plan: AffixPlan, bare: readonly Syllable[], stage: Stage, morphology: MorphologyTrace | undefined): AffixedWord {
    const { trace } = stage;
    const root = bare.map(copySyllable);
    const { prefix: wantedPrefix, suffix: wantedSuffix } = fitter.fit(plan, root, stage.rand, morphology);
    if (morphology) Object.assign(morphology, { prefix: wantedPrefix?.written, suffix: wantedSuffix?.written });
    const harmony = new WordHarmony(phonology.vowelHarmony, root).settle(wantedSuffix ? suffixVowels(wantedSuffix) : []);
    replaceOpenFinalVowel(wantedSuffix?.openFinalNucleusReplacements ?? [], phonology, root, harmony, stage);

    const syllables = root.map(copySyllable);
    const word = { syllables };
    const [prefix, suffix] = traceStage(trace, "assembleMorphology", word, () => {
      const joinedPrefix = wantedPrefix && joiner.joinPrefix(syllables, wantedPrefix);
      return [joinedPrefix, wantedSuffix && joiner.joinSuffix(syllables, wantedSuffix, syllables.length - root.length, harmony)] as const;
    });
    const rootSyllableStart = prefix && !("consonants" in prefix.form.sounds) ? prefix.form.sounds.length : 0;

    /** Replace vowels that cannot carry the new stress, in the root too. Returns whether the root's last vowel changed. */
    const repairStress = (): boolean => traceStage(trace, "repairFinalStressedNuclei", word, () => {
      const before = syllables.map(({ nucleus }) => nucleus[0]);
      repairStressedVowels(phonology, syllables, { syllables: root, start: rootSyllableStart, harmony }, "repairFinalStressedNuclei", stage);
      clearBannedSecondaryStress(phonology, syllables, trace);
      const changed = root.map((syllable, i) => {
        const { nucleus, stress } = syllables[rootSyllableStart + i];
        if (nucleus[0] === before[rootSyllableStart + i]) return false;
        Object.assign(syllable, { nucleus: [...nucleus], stress });
        return true;
      });
      return changed[changed.length - 1];
    });

    let soundRules = suffix?.soundRules ?? [];
    if (repairStress()) {
      // The suffix changes the new vowel as it did the old one: *human*, *humanity*.
      const host = syllables.slice(0, rootSyllableStart + root.length);
      const last = host[host.length - 1];
      soundRules = [...soundRules, ...joiner.applySoundRules((wantedSuffix?.soundRules ?? []).filter(({ target, replaceSound }) => target === "nucleus"
        && !isStressBanned(phonology, last, harmony.match(replaceSound))), host, harmony)];
    }
    const next = wantedSuffix && fitter.second(wantedSuffix, syllables[syllables.length - 1], plan.secondRoll);
    const second = next && addSecond(next);
    return { root, syllables, rootSyllableStart, prefix, suffix: suffix && { ...suffix, soundRules }, second };

    function addSecond(added: NonNullable<typeof next>): AffixedWord["second"] {
      const host = syllables.map(copySyllable);
      const last = syllables[syllables.length - 1];
      // One "l" is heard in *finally*, though two are written.
      const [opening] = "consonants" in added.sounds ? [] : added.sounds[0].onset;
      if (opening !== undefined && last.coda.at(-1)?.sound === opening) last.coda.pop();
      const joined = joiner.joinSuffix(syllables, added, 0, harmony.settle(suffixVowels(added)));
      const stressed = wantedSuffix?.stressedNucleus;
      if (stressed !== undefined && last.stress === "ˈ") last.nucleus = [joiner.phonemeOf(harmony.match(stressed))];
      // The second suffix can stress a root vowel that can't carry it, or leave it with a secondary stress it can't have.
      repairStress();
      if (morphology) morphology.secondSuffix = added.written;
      return { ...joined, host };
    }
  }

  /** Write the affixes onto the spelled root. */
  function write({ root, syllables, rootSyllableStart, prefix, suffix, second }: AffixedWord, spelled: string): WrittenForm & { parts: readonly WrittenPart[] } {
    const stressed = root.map((syllable, i) => ({ ...syllable, stress: syllables[rootSyllableStart + i].stress }));
    const rules = suffix?.soundRules ?? [];
    const last = soundsBeside(stressed[stressed.length - 1], rules);
    const withPrefix = prefix && writeJoin(respell(spelled, rules), prefix, stressed.length === 1 ? last : stressed[0]);
    const withSuffix = suffix && writeJoin(withPrefix?.host ?? respell(spelled, rules), suffix, last);
    const parts: WrittenPart[] = [
      ...(withPrefix ? [{ role: "prefix" as const, text: withPrefix.affix }] : []),
      { role: "root", text: (withSuffix ?? withPrefix)?.host ?? spelled },
      ...(withSuffix ? [{ role: "suffix" as const, text: withSuffix.affix }] : []),
    ];
    if (second) {
      const before = parts.slice(0, -1).map(({ text }) => text).join("");
      const whole = before + parts[parts.length - 1].text;
      const joined = writeJoin(respell(whole, second.soundRules), second, soundsBeside(second.host[second.host.length - 1], second.soundRules));
      // The join can change the end of the first suffix, as in *real-iti-es*.
      parts[parts.length - 1] = { role: "suffix", text: joined.host.slice(before.length) };
      parts.push({ role: "suffix", text: joined.affix });
    }
    // Only bare roots show their breaks.
    const clean = parts.map(({ text }) => text).join("");
    return { clean, hyphenated: clean, parts };
  }

  return { affix, write };
}
