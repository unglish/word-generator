import { describe, expect, it } from "vitest";
import type { Affix, LanguageConfig } from "../config/language.js";
import { createGenerator, englishConfig } from "../index.js";
import type { Word } from "../types.js";

/**
 * Switch off one named rule at a time and compare the words the same seeds
 * give. At least one word must change, and every change must be one that kind
 * of rule can make. Each stage has its own random stream, so a rule that is
 * switched off does not reshuffle unrelated choices.
 *
 * The rules come from the config, so a new one is tested without a new case.
 * Rules that share a name, such as one per doubled letter, are switched off
 * together.
 */

/** Words compared for every rule. A rarer rule is compared up to its first change. */
const MIN_WORDS = 2_000;
/** The rarest rule changes about one word in 10,000 of its own language. */
const MAX_WORDS = 100_000;

interface NamedRule {
  name: string;
  on: LanguageConfig;
  off: LanguageConfig;
  /** Whether the rule can account for the difference between its word and the one without it. */
  explains(word: Word, without: Word): boolean;
}

const soundsOf = ({ lexical }: Word) => lexical!.syllables.flatMap(({ onset, nucleus, coda }) =>
  [...onset, ...nucleus, ...coda].map(({ sound }) => sound));
/** The sounds the root was spelled from. A suffix can change them later: rotic, roticity. */
const spelledSounds = ({ trace }: Word) => trace!.graphemeSelections.map(selection => selection.phoneme);
const sameSounds = (a: Word, b: Word) => a.pronunciation === b.pronunciation;
const sameSpelling = (a: Word, b: Word) => a.written.hyphenated === b.written.hyphenated;
const partText = ({ trace }: Word, role: "root" | "suffix") =>
  trace!.morphology!.realization!.emittedParts.filter(part => part.role === role).map(part => part.text).join("");

const aspirationDecisions = ({ trace }: Word) => trace!.structural.filter(event => event.event === "aspirationDecision");
const { aspiration } = englishConfig.pronunciation;
const aspirationRules = aspiration!.rules.map(({ id }): NamedRule => ({
  name: id,
  on: englishConfig,
  off: {
    ...englishConfig,
    pronunciation: {
      ...englishConfig.pronunciation,
      aspiration: { ...aspiration!, rules: aspiration!.rules.filter(rule => rule.id !== id) },
    },
  },
  explains: (word, without) => sameSpelling(word, without)
    && word.pronunciation.replaceAll("ʰ", "") === without.pronunciation.replaceAll("ʰ", "")
    && aspirationDecisions(word).every(({ ruleId, applied }, i) =>
      ruleId === id || applied === aspirationDecisions(without)[i].applied),
}));

/** English in which no letter changes how a root is read, so a respelling keeps its sounds. */
const plainReading: LanguageConfig = {
  ...englishConfig,
  pronunciation: { ...englishConfig.pronunciation, stressedRootOpening: undefined },
};
const written = englishConfig.writtenFormConstraints!;
const letterRules = [...written.hardLetters!, ...written.letterContexts!].map(({ name, phoneme }): NamedRule => ({
  name,
  on: plainReading,
  off: {
    ...plainReading,
    writtenFormConstraints: {
      ...written,
      hardLetters: written.hardLetters!.filter(rule => rule.name !== name),
      letterContexts: written.letterContexts!.filter(rule => rule.name !== name),
    },
  },
  explains: (word, without) => sameSounds(word, without) && spelledSounds(word).includes(phoneme),
}));

const morphology = englishConfig.morphology!;
const namesOf = (rules: readonly { name: string }[] = []) => rules.map(({ name }) => name);
const spellingRuleNames = new Set(morphology.suffixes.flatMap(suffix => namesOf(suffix.boundaryTransforms)));
const soundRuleNames = new Set(morphology.suffixes.flatMap(suffix => namesOf(suffix.morphophonemicRules)));

/** English with a suffix on every word, drawn only from `suffixes`. */
const suffixedEnglish = (suffixes: Affix[]): LanguageConfig => ({
  ...englishConfig,
  morphology: {
    ...morphology,
    fittedSuffixes: undefined,
    templateWeights: { bare: 0, prefixed: 0, both: 0, suffixed: 1 },
    suffixes,
  },
});
const withoutRule = (name: string | undefined) => (suffix: Affix): Affix => ({
  ...suffix,
  boundaryTransforms: suffix.boundaryTransforms?.filter(rule => rule.name !== name),
  morphophonemicRules: suffix.morphophonemicRules?.filter(rule => rule.name !== name),
});

/**
 * A later rule that writes the same letters for nearly every word when the
 * named rule is off. It is off on both sides of the comparison.
 */
const BACKED_UP_BY: Readonly<Record<string, string | undefined>> = {
  "hard-c-to-ck": "hard-c-to-ck-before-soft",
  "unstressed-ic-to-ick": "hard-c-to-ck-before-soft",
};

function suffixRule(name: string, explains: NamedRule["explains"]): NamedRule {
  const carriers = morphology.suffixes
    .filter(suffix => namesOf([...suffix.boundaryTransforms ?? [], ...suffix.morphophonemicRules ?? []]).includes(name))
    .map(withoutRule(BACKED_UP_BY[name]));
  return { name, on: suffixedEnglish(carriers), off: suffixedEnglish(carriers.map(withoutRule(name))), explains };
}

/** Only the root's last two letters may differ, and the suffix may gain letters: prickies, not prickys. */
function changesOnlyTheJoin(word: Word, without: Word): boolean {
  const [root, other] = [partText(word, "root"), partText(without, "root")];
  const kept = Math.max(0, Math.min(root.length, other.length) - 2);
  return sameSounds(word, without) && partText(word, "suffix").endsWith(partText(without, "suffix"))
    && root.slice(0, kept) === other.slice(0, kept);
}

const changesOneSound = (name: string) => (word: Word, without: Word): boolean => {
  const [sounds, others] = [soundsOf(word), soundsOf(without)];
  return sounds.length === others.length && sounds.filter((sound, i) => sound !== others[i]).length === 1
    && word.trace!.morphology!.alternations!.some(({ rule }) => rule === name);
};

describe.each<[string, NamedRule[]]>([
  ["aspiration rule changes only the aspiration it decides", aspirationRules],
  ["letter rule respells only roots with its sound", letterRules],
  ["suffix spelling rule changes only the letters at the join",
    [...spellingRuleNames].map(name => suffixRule(name, changesOnlyTheJoin))],
  ["suffix sound rule changes exactly one sound", [...soundRuleNames].map(name => suffixRule(name, changesOneSound(name)))],
])("each %s", (_kind, rules) => {
  it.each(rules.map(rule => [rule.name, rule] as const))("%s", (name, { on, off, explains }) => {
    const [english, without] = [createGenerator(on), createGenerator(off)];
    let changes = 0;
    for (let seed = 0; seed < MIN_WORDS || (changes === 0 && seed < MAX_WORDS); seed++) {
      const word = english.generateWord({ seed, trace: true });
      const other = without.generateWord({ seed, trace: true });
      if (sameSounds(word, other) && sameSpelling(word, other)) continue;
      changes++;
      const difference = `${word.written.clean} ${word.pronunciation}, without the rule ${other.written.clean} ${other.pronunciation}`;
      expect(explains(word, other), `seed ${seed}: ${difference}`).toBe(true);
    }
    expect(changes, `${name} changes none of ${MAX_WORDS} words: it is unused, or another rule does the same`).toBeGreaterThan(0);
  });
});
