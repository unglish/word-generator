/**
 * W5 of #604: every rule of the `legacy` speller, by name, with its status
 * for the pair trigram writer. `src/core/writers/retired-rules.test.ts` holds
 * the table to the config and the trace; `npm run report:writer-rules` reads
 * each entry's measures against the dictionary.
 *
 * - **retired**: the fitted tables cover the rule. Its measures say where to
 *   look; a rule with nothing to count says why in its note.
 * - **ported**: the tables did not cover it, and a merged PR gave the trigram
 *   or the join its own version. The note names the test that covers it.
 * - **kept**: it runs after the writer for every writer (the joins and the
 *   final budget check).
 * - **open**: it would be retired, but the report showed the trigram outside
 *   the band on a measure the note names.
 *
 * A status is a judgement made from the report, recorded here. No test reads
 * a rate: when the report changes, review the status by hand. The code of
 * retired rules stays, since `legacy` still runs it. The rule list comes from
 * the W5 rule inventory, tag `archive/issue-604-w5-rule-inventory`.
 */
import type { LanguageConfig } from "../../src/config/language.js";
import { X_MEASURE_IDS } from "./writer-rules.js";

export type Status = "retired" | "ported" | "kept" | "open";
export interface Entry {
  /** The name the trace records (`spellingRule:magic-e`), or else the config path or code name. */
  id: string;
  /** The inventory's section. */
  section: string;
  status: Status;
  /** Other config paths this entry stands for. */
  covers?: string[];
  /** Retired or open: the report's measures that show whether the tables cover it. */
  measures?: string[];
  /** Open: the measures the report showed out of band, and why. Ported: the PR and the test that covers it. Retired with no measure: why there is nothing to count. */
  note?: string;
}

/**
 * The spelling rules, each read by its own pattern (`pattern:<name>`) and the
 * shapes the inventory's recommendation for that rule names as its test.
 */
interface SpellingRuleRow { shapes?: string[]; open?: string }
const SPELLING_RULES: Record<string, SpellingRuleRow> = {
  "nc-to-nk": { shapes: ["ng:ink-share"] },
  "ae-hard-c-to-k": {},
  "ae-hard-g-to-gue": {},
  "ie-ue-hard-c-to-k": {},
  "magic-e": { shapes: ["silent-e:closed-e-digraph", "silent-e:split-share"] },
  "magic-e-ie-ue": {},
  "ie-ue-before-e-coda": {},
  "ae-before-e-coda": {},
  "ae-unsplit-to-ai": {},
  "oa-to-split": {},
  "ew-cluster-simplify": {},
  "ow-cluster-simplify": {},
  "ks-to-x": {
    shapes: ["ks:x-share-root-final", "ks:x-share-medial", "ks:x-share-medial-at-sample-contexts", ...X_MEASURE_IDS],
    open: "out on `pattern:ks-to-x`, `ks:x-share-root-final` and `ks:x-share-medial`. The join table put the x share inside a root "
      + "in band at the sample's contexts. At the root's end it writes x at the dictionary's rate for the letter before, about half "
      + "after i (`-ics`) and never after r, and the sample ends more roots in those than the dictionary does. `ks` after n, which "
      + "the dictionary writes inside a root, is in more roots than the pattern's band allows",
  },
  "cx-to-x": {},
  "cst-to-xt": {},
  "gz-to-x": {
    shapes: ["gz:x-share", ...X_MEASURE_IDS],
    open: "out on `pattern:gz-to-x` and `gz:x-share`. The join table raised x for /g z/ before a vowel, not into the band: "
      + "the dictionary shows it after e and u, and its one /g z/ after i is two pairs (`zigzag`), which halves the odds after i",
  },
  "sibilant-s-epenthesis": {},
  "cw-before-u-to-kw": {},
  "cw-to-qu": { shapes: ["kw:qu-share", "kw:kw-letters"] },
  "no-final-v": {},
  "no-final-j": {},
  "no-final-i": {},
  "ngx-to-nks": {},
  "eng-to-ing": {},
  "ngk-to-nk": {},
  "ckt-to-ct": {},
  "iy-to-y": {},
  "uw-to-w": {},
  "iw-to-w": { open: "out on `pattern:iw-to-w`" },
};

const NO_PATTERN_DEAD = "no pattern: dead for English (`preserve-phones` never runs `writeLegacySpelling`; 0 fires in 50,000 words)";
const NO_PATTERN_OFF = "no pattern: off by config (`gapSpellings: []`)";
const PORTED_613 = "#613: fitted-pair-trigram.test.ts › writes no c the letter after it misreads, in the root or before a suffix";
const PORTED_614 = "#614: fitted-pair-trigram.test.ts › draws a root's last sound from its end key, and the same sound inside a root from its plain key";
const JOIN = "a join: runs after the writer for every writer (§9)";

const spellingRuleEntries: Entry[] = Object.entries(SPELLING_RULES).map(([name, row]) => ({
  id: `spellingRule:${name}`, section: "§2", status: row.open ? "open" : "retired",
  measures: [`pattern:${name}`, ...(row.shapes ?? [])], ...(row.open ? { note: row.open } : {}),
}));

/** The 16 gap spellings, all off in the trigram's config. */
const GAP_SPELLINGS = ["be", "he", "me", "we", "to", "two", "do", "you", "any", "people", "would", "could", "who", "when", "which", "what"];

export const ENTRIES: readonly Entry[] = [
  // §1 Grapheme choice
  { id: "graphemes", section: "§1", status: "retired", covers: ["graphemeMaps"],
    note: "no pattern: replaced as a whole by the tables (W4 held-out exact match: legacy 15.2%, trigram 40.4%)" },
  { id: "following", section: "§1", status: "ported", covers: ["attachment"],
    note: "#612 (the join drops only a silent e) and #613 (`hard-c-to-ck-before-soft`, `hard-c-to-k-before-soft`): consonant-doubling.test.ts › hard c before an e, i or y suffix" },
  // §2 Spelling rules
  ...spellingRuleEntries,
  // §3 Silent e
  { id: "silentE:swap", section: "§3", status: "retired", covers: ["silentE.enabled", "silentE.probability", "silentE.swaps"],
    measures: ["silent-e:split-share"] },
  { id: "silentE:marker", section: "§3", status: "retired", measures: ["silent-e:split-share", "silent-e:hard-g-e"] },
  { id: "silentE:append", section: "§3", status: "retired", covers: ["silentE.appendAfter"], measures: ["silent-e:final-v"] },
  { id: "silentE.codaLimit", section: "§3", status: "retired", measures: ["silent-e:after-cluster-long"] },
  { id: "silentE.excludedCodas", section: "§3", status: "retired", measures: ["silent-e:split-share"] },
  // §4 Hard letters and letter contexts
  { id: "hardLetter:hard-c", section: "§4", status: "ported", covers: ["writtenFormConstraints.hardLetters"],
    note: `soft-letter test: ${PORTED_613}; root-final test: ${PORTED_614}` },
  { id: "hardLetter:hard-c.onlyAfterShortVowel", section: "§4", status: "open", measures: ["hard-c:ck-not-after-short"],
    note: "out on `hard-c:ck-not-after-short`" },
  { id: "letterContext:soft-c", section: "§4", status: "ported", covers: ["writtenFormConstraints.letterContexts"],
    note: "#613: fitted-pair-trigram.test.ts › takes the misread pairs from the language's hard-letter and letter-context rules" },
  { id: "letterContext:hard-c-onset", section: "§4", status: "retired", measures: ["hard-c-onset:k-before-ei-er"] },
  { id: "orthographicRepair:hard-g-silent-u", section: "§4", status: "retired", covers: ["writtenFormConstraints.orthographicRepairs"],
    measures: ["hard-g:g-before-e-i-y", "hard-g:u-after-ng"] },
  // §5 Doubling
  { id: "doubling", section: "§5", status: "ported",
    covers: ["doubling.enabled", "doubling.trigger", "doubling.probability", "doubling.unstressedModifier", "doubling.suppressAfterReduction",
      "doubling.suppressBeforeTense", "doubling.finalDoublingOnly", "doubling.doubledForms", "doubling.realizations"],
    note: `final doubling after a short vowel is end-of-root context: ${PORTED_614}` },
  { id: "doubling.maxPerWord", section: "§5", status: "retired", measures: ["doubling:two-or-more"] },
  { id: "doubling.neverDoubleFinal", section: "§5", status: "retired", measures: ["doubling:final-bdg"] },
  { id: "doubling.neverDoubleAfter", section: "§5", status: "open", measures: ["doubling:after-vowel-group"],
    note: "out on `doubling:after-vowel-group`" },
  { id: "doubling.neverDouble", section: "§5", status: "retired", measures: ["doubling:before-consonant"] },
  { id: "medialOnsetDoubling", section: "§5", status: "retired",
    covers: ["doubling.medialOnset", "doubling.medialOnset.nucleusSpellings", "doubling.medialOnset.consonants", "doubling.medialOnset.probability"],
    measures: ["doubling:medial-onset"] },
  { id: "medialClosureSpelling", section: "§5", status: "retired", covers: ["doubling.medialOnset.closureSpellings"],
    measures: ["doubling:medial-closure"] },
  // §6 Spelling budgets
  { id: "spellingBudget:respell", section: "§6", status: "retired",
    covers: ["writtenFormConstraints.policy", "writtenFormConstraints.maxConsonantGraphemes", "writtenFormConstraints.consonantGraphemes",
      "writtenFormConstraints.maxConsonantLetters", "writtenFormConstraints.maxFinalConsonantLetters", "writtenFormConstraints.maxVowelLetters"],
    measures: ["budget:vowel-run-root", "budget:consonant-run-root", "budget:final-consonants-root"] },
  { id: "final-morphology", section: "§6", status: "kept", note: "the budget check on the affixed word, after the join" },
  { id: "consonant-letter cap at the join", section: "§6", status: "kept", note: "`repairConsonantLetters` on the affixed word, untraced" },
  // §7 Gap spellings
  ...GAP_SPELLINGS.map((name): Entry => ({ id: `gapSpelling:${name}`, section: "§7", status: "retired", note: NO_PATTERN_OFF })),
  // §8 Junction and letter repairs inside the writer
  { id: "deduplicateAdjacentLetters", section: "§8", status: "retired", measures: ["junction:same-letter-two-sounds", "junction:tripled-letter"] },
  { id: "deduplicateSyllableJoin", section: "§8", status: "retired", measures: ["junction:same-letter-two-sounds", "junction:tripled-letter"] },
  ...["repairConsonantPileups", "repairJunctions:backstop", "repairConsonantLetters", "repairFinalConsonantLetters",
    "repairVowelLetters", "repairVowelLetters:postJoin", "postSpellingBackstop"]
    .map((id): Entry => ({ id, section: "§8", status: "retired", note: NO_PATTERN_DEAD })),
  // §9 Joins: kept, out of scope
  ...["y-to-i", "drop-silent-e", "merge-vowel-e", "rhotic-re-to-er", "double-consonant", "double-voiceless-s", "voiced-s-to-zz",
    "hard-c-to-ck", "unstressed-ic-to-ick", "collapse-triple-letter", "ity-velar-softening", "ity-diphthong-flattening",
    "k-before-tion", "pp-before-tion", "single-before-sion"]
    .map((id): Entry => ({ id, section: "§9", status: "kept", note: JOIN })),
  ...["hard-c-to-ck-before-soft", "hard-c-to-k-before-soft"]
    .map((id): Entry => ({ id, section: "§9", status: "kept", note: `${JOIN}; added by #613 for the c that \`hardLetter:hard-c\` saw before a suffix` })),
];

/** Every name the config gives a legacy rule, a join or a rule list's key. */
export function configRuleNames(config: LanguageConfig): string[] {
  const affixes = [...(config.morphology?.prefixes ?? []), ...(config.morphology?.suffixes ?? [])];
  const keys = (path: string, record: object | undefined) => Object.keys(record ?? {}).map((key) => `${path}.${key}`);
  return [
    ...(config.spellingRules ?? []).map((rule) => `spellingRule:${rule.name}`),
    ...(config.writtenFormConstraints?.hardLetters ?? []).map((rule) => `hardLetter:${rule.name}`),
    ...(config.writtenFormConstraints?.letterContexts ?? []).map((rule) => `letterContext:${rule.name}`),
    ...(config.writtenFormConstraints?.orthographicRepairs ?? []).map((rule) => `orthographicRepair:${rule.name}`),
    ...(config.gapSpellings ?? []).map((gap) => `gapSpelling:${gap.name}`),
    ...keys("silentE", config.silentE),
    ...keys("doubling", config.doubling),
    ...keys("doubling.medialOnset", config.doubling?.medialOnset),
    ...keys("writtenFormConstraints", config.writtenFormConstraints),
    ...affixes.flatMap((affix) => [
      ...(affix.boundaryTransforms ?? []).map((transform) => transform.name),
      ...(affix.morphophonemicRules ?? []).map((rule) => rule.name),
    ]),
  ];
}
