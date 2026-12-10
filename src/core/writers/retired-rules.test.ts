/**
 * W5 of #604: every rule of the `legacy` speller is retired, ported or kept,
 * by name, for the pair trigram writer.
 *
 * - A rule is **retired** when the fitted tables cover it. The test spells a
 *   fixed sample through the public generator with the trigram's config and
 *   holds the rule's pattern to the dictionary's rate, in one band for all.
 * - A rule is **ported** when the tables did not cover it and a merged PR
 *   gave the trigram or the join its own version; the test named there covers it.
 * - A rule is **kept** when it runs after the writer for every writer (the
 *   joins and the final budget check).
 * - A rule is **open** when it would be retired but the trigram is outside
 *   the band at this commit. The test records which measure, so a fix shows
 *   up as a failure here that asks to mark it retired.
 *
 * The code of retired rules stays: `legacy` still runs it. The rule list, the
 * detectors and the dictionary rates come from the W5 rule inventory, tag
 * `archive/issue-604-w5-rule-inventory`.
 */
import { describe, expect, it } from "vitest";
import { createGenerator, englishConfig } from "../../index.js";
import type { LanguageConfig } from "../../config/language.js";
import type { Word } from "../../types.js";
import { FITTED_PAIR_TRIGRAM_WRITER_ID } from "./fitted-pair-trigram.js";

// ---------------------------------------------------------------------------
// The sample
// ---------------------------------------------------------------------------

/** The trigram's config, as `fitted-pair-trigram.test.ts` builds it: no stage respells what it wrote. */
const doubling = { ...englishConfig.doubling! };
delete doubling.medialOnset;
const trigramConfig: LanguageConfig = {
  ...englishConfig, writer: FITTED_PAIR_TRIGRAM_WRITER_ID, gapSpellings: [], doubling,
};

/** Consecutive seeds no other test reads; 16,000 words keep the file near 10 s. */
const FIRST_SEED = 7_604_000;
const SAMPLE_WORDS = 16_000;

/**
 * The dictionary side of every measure: the 20,848 audited CMU roots the
 * writer alignment aligned, one vote each, as the inventory counted them
 * (`out/measures.json` in the tag `archive/issue-604-w5-rule-inventory`).
 * The trigram side is measured here, at the current commit.
 */
const DICTIONARY_ROOTS = 20_848;

type Slot = "onset" | "nucleus" | "coda";
interface Sound { sound: string; syllable: number; slot: Slot; stressed: boolean }
/** Letters and the sounds (indices into `sounds`) they spell. */
interface Group { letters: string; phones: number[] }
interface Root { seed: number; word: string; sounds: Sound[]; groups: Group[]; letters: string }

/**
 * A root's letter groups from the public trace. The trigram puts a
 * two-sound pair's letters on its first sound and an empty unit on the second.
 */
function rootOf(seed: number, word: Word): Root {
  const spelling = word.trace!.baseSpelling!;
  const stress = word.lexical!.root.map((syllable) => syllable.stress === "ˈ" || syllable.stress === "ˌ");
  const sounds = spelling.phones.map((phone) => ({
    sound: phone.soundAtSpelling, syllable: phone.syllableIndex, slot: phone.segment, stressed: stress[phone.syllableIndex] ?? false,
  }));
  const groups: Group[] = [];
  for (const unit of spelling.units) {
    if (unit.selected) groups.push({ letters: unit.selected, phones: [...unit.phoneIds] });
    else groups.at(-1)!.phones.push(...unit.phoneIds);
  }
  return { seed, word: word.written.clean, sounds, groups, letters: spelling.surface };
}

const generator = createGenerator(trigramConfig);
const words = Array.from({ length: SAMPLE_WORDS }, (_, k) => {
  const seed = FIRST_SEED + k;
  return { seed, word: generator.generateWord({ seed, trace: true }) };
});
const roots = words.map(({ seed, word }) => rootOf(seed, word));

// ---------------------------------------------------------------------------
// Helpers on a root (the inventory's `views.ts`)
// ---------------------------------------------------------------------------

const VOWEL_SOUNDS = new Set(["i:", "ɪ", "eɪ", "ɛ", "æ", "ɑ", "ɔ", "əʊ", "ʊ", "u", "ʌ", "ə", "ɚ", "ɜ", "aɪ", "aʊ", "ɔɪ", "ɛə", "ɪə", "ʊə", "oʊ", "ɒ"]);
const LONG = new Set(["eɪ", "aɪ", "i:", "əʊ", "u"]);
const SHORT = new Set(["æ", "ɛ", "ɪ", "ʌ", "ʊ", "ɑ", "ɔ"]);
const CHECKED = new Set(["æ", "ɛ", "ɪ", "ʌ"]);
const isVowelSound = (sound: string) => VOWEL_SOUNDS.has(sound);
const isVowelLetter = (letter: string | undefined) => !!letter && "aeiouy".includes(letter);
const isConsonantLetter = (letter: string | undefined) => !!letter && /[a-z]/.test(letter) && !"aeiouy".includes(letter);

/** The one sound a group spells, or undefined when it spells two. */
const soleSound = (root: Root, group: Group | undefined) =>
  group?.phones.length === 1 ? root.sounds[group.phones[0]] : undefined;
const groupIs = (root: Root, group: Group, sound: string) => soleSound(root, group)?.sound === sound;
const soundsOfGroup = (root: Root, group: Group) => group.phones.map((id) => root.sounds[id]);
const syllableOf = (root: Root, group: Group) => root.sounds[group.phones[0]].syllable;
const lastSyllable = (root: Root) => Math.max(...root.sounds.map((sound) => sound.syllable));
const syllableSounds = (root: Root, syllable: number) => root.sounds.filter((sound) => sound.syllable === syllable);
const slotSounds = (sounds: Sound[], slot: Slot) => sounds.filter((sound) => sound.slot === slot);

/** Start offset of each group in the root's letters. */
function offsets(root: Root): number[] {
  let at = 0;
  return root.groups.map((group) => { const start = at; at += group.letters.length; return start; });
}
/** The group that owns letter offset `at`, or -1. */
function groupAt(root: Root, at: number): number {
  let end = 0;
  return root.groups.findIndex((group) => { end += group.letters.length; return at < end; });
}
/** The root's letters per syllable, by the syllable of each group's first sound. */
function syllableLetters(root: Root): string[] {
  const parts = Array.from({ length: lastSyllable(root) + 1 }, () => "");
  for (const group of root.groups) parts[syllableOf(root, group)] += group.letters;
  return parts;
}
/** Adjacent sounds `first` then `second`: the letters of the groups that spell them, and where. */
function pairSites(root: Root, first: string, second: string): { letters: string; at: number }[] {
  const sites: { letters: string; at: number }[] = [];
  for (let i = 0; i + 1 < root.sounds.length; i++) {
    if (root.sounds[i].sound !== first || root.sounds[i + 1].sound !== second) continue;
    const letters = root.groups.filter((group) => group.phones.includes(i) || group.phones.includes(i + 1)).map((group) => group.letters).join("");
    sites.push({ letters, at: i });
  }
  return sites;
}
/** The letter after each group that matches, inside the root, or "" at its end. */
function nextLetters(root: Root, matches: (group: Group) => boolean): string[] {
  const starts = offsets(root);
  return root.groups.flatMap((group, i) => (matches(group) ? [root.letters[starts[i] + group.letters.length] ?? ""] : []));
}
const isDoubledConsonant = (letters: string) => letters.length === 2 && letters[0] === letters[1] && isConsonantLetter(letters[0]);

// ---------------------------------------------------------------------------
// Measures (the inventory's `analyze.ts` detectors, unchanged)
// ---------------------------------------------------------------------------

/**
 * `removed`: a pattern the rule took out of legacy's roots, counted in
 * words. `share`: a shape's share of the sites where it can occur. The
 * dictionary numbers are the inventory's (`out/measures.json`) over the
 * 20,848 aligned dictionary roots, one vote each.
 */
type Measure =
  | { kind: "removed"; id: string; dictionary: number; found: (root: Root) => boolean }
  | { kind: "share"; id: string; dictionary: readonly [hits: number, sites: number]; sites: (root: Root) => boolean[] };

/**
 * The 29 spelling rules, each with the roots of 20,848 that hold its own
 * pattern where the rule looks, and the shapes the inventory's
 * recommendation for that rule names as its test. `openOn` lists the measures
 * outside the band at this commit.
 */
interface SpellingRuleRow { dictionary: number; shapes?: string[]; openOn?: string[]; note?: string }
const SPELLING_RULES: Record<string, SpellingRuleRow> = {
  "nc-to-nk": { dictionary: 45, shapes: ["ng:ink-share"] },
  "ae-hard-c-to-k": { dictionary: 0 },
  "ae-hard-g-to-gue": { dictionary: 0 },
  "ie-ue-hard-c-to-k": { dictionary: 0 },
  "magic-e": { dictionary: 41, shapes: ["silent-e:closed-e-digraph", "silent-e:split-share"] },
  "magic-e-ie-ue": { dictionary: 31 },
  "ie-ue-before-e-coda": { dictionary: 0 },
  "ae-before-e-coda": { dictionary: 0 },
  "ae-unsplit-to-ai": { dictionary: 4 },
  "oa-to-split": { dictionary: 83 },
  "ew-cluster-simplify": { dictionary: 0 },
  "ow-cluster-simplify": { dictionary: 3 },
  "ks-to-x": {
    dictionary: 35, shapes: ["ks:x-share-root-final", "ks:x-share-medial"],
    openOn: ["pattern:ks-to-x", "ks:x-share-root-final", "ks:x-share-medial"],
    note: "the inventory asked for a port; #614 keyed the root's end and raised a final x, not into the band",
  },
  "cx-to-x": { dictionary: 0 },
  "cst-to-xt": { dictionary: 3 },
  "gz-to-x": {
    dictionary: 1, shapes: ["gz:x-share"], openOn: ["pattern:gz-to-x", "gz:x-share"],
    note: "the inventory asked for a port; the #604 status of 2026-12-10 left it as is (`archive/issue-604-w5-root-end`)",
  },
  "sibilant-s-epenthesis": { dictionary: 3 },
  "cw-before-u-to-kw": { dictionary: 0 },
  "cw-to-qu": { dictionary: 0, shapes: ["kw:qu-share", "kw:kw-letters"] },
  "no-final-v": { dictionary: 2 },
  "no-final-j": { dictionary: 2 },
  "no-final-i": { dictionary: 79 },
  "ngx-to-nks": { dictionary: 0 },
  "eng-to-ing": { dictionary: 1 },
  "ngk-to-nk": { dictionary: 0 },
  "ckt-to-ct": { dictionary: 4 },
  "iy-to-y": { dictionary: 4 },
  "uw-to-w": { dictionary: 1 },
  "iw-to-w": { dictionary: 6, openOn: ["pattern:iw-to-w"] },
};

type SpellingRuleConfig = NonNullable<LanguageConfig["spellingRules"]>[number];

/** Each letter of each role's capture group spells a sound in the role's slot (and set). */
function rolesHold(root: Root, rule: SpellingRuleConfig, match: RegExpExecArray, base: number): boolean {
  return (rule.letterRoles ?? []).every((role) => {
    const span = match.indices?.[role.group];
    if (!span) return true;
    for (let at = span[0]; at < span[1]; at++) {
      const index = groupAt(root, base + at);
      if (index < 0) return false;
      const sounds = soundsOfGroup(root, root.groups[index]);
      if (!sounds.some((sound) => sound.slot === role.segment)) return false;
      if (role.sounds && !sounds.some((sound) => role.sounds!.includes(sound.sound))) return false;
    }
    return true;
  });
}
/** The rule's pattern in the root as written: per syllable, then on the whole root, as its scope says. */
function rulePatternFound(root: Root, rule: SpellingRuleConfig): boolean {
  const scope = rule.scope ?? "both";
  const pattern = new RegExp(rule.pattern, "d");
  let base = 0;
  const inSyllable = scope !== "word" && syllableLetters(root).some((letters, syllable) => {
    const match = pattern.exec(letters);
    const nextStartsVowel = syllableSounds(root, syllable + 1)[0]?.slot === "nucleus";
    const found = !!match && rolesHold(root, rule, match, base) && !(rule.skipBeforeVowel && nextStartsVowel);
    base += letters.length;
    return found;
  });
  return inSyllable || (scope !== "syllable" && !rule.letterRoles && pattern.test(root.letters));
}

/** Root-final syllable with one long vowel and one coda sound. */
function finalLongClosed(root: Root): boolean {
  const sounds = syllableSounds(root, lastSyllable(root));
  const nucleus = slotSounds(sounds, "nucleus");
  return nucleus.length === 1 && LONG.has(nucleus[0].sound) && slotSounds(sounds, "coda").length === 1;
}
/** Root-final syllable with one long vowel and two or more coda sounds. */
function finalLongCluster(root: Root): boolean {
  const sounds = syllableSounds(root, lastSyllable(root));
  const nucleus = slotSounds(sounds, "nucleus");
  return nucleus.length === 1 && LONG.has(nucleus[0].sound) && slotSounds(sounds, "coda").length >= 2;
}
/** Stressed open /æ ɛ ɪ ʌ/ in one vowel letter, then a single medial onset in `consonants`: its group. */
function medialSites(root: Root, consonants: string[]): Group[] {
  return root.groups.filter((group, i) => {
    const sound = soleSound(root, group);
    if (!sound || sound.slot !== "onset" || sound.syllable === 0 || !consonants.includes(sound.sound)) return false;
    const left = syllableSounds(root, sound.syllable - 1), right = syllableSounds(root, sound.syllable);
    if (slotSounds(left, "coda").length || slotSounds(right, "onset").length !== 1) return false;
    const nucleus = slotSounds(left, "nucleus");
    if (nucleus.length !== 1 || !CHECKED.has(nucleus[0].sound) || !nucleus[0].stressed) return false;
    const before = root.groups[i - 1];
    if (!before || before.letters.length !== 1 || !isVowelLetter(before.letters) || soleSound(root, before)?.slot !== "nucleus") return false;
    return slotSounds(right, "nucleus").length > 0;
  });
}
/** A `ck` for /k/ that does not follow a single short-vowel letter (or a schwa letter). */
function ckNotAfterShort(root: Root): boolean {
  return root.groups.some((group, i) => {
    if (group.letters !== "ck" || !groupIs(root, group, "k")) return false;
    const before = root.groups[i - 1];
    const vowel = soleSound(root, before)?.sound ?? "";
    const oneLetter = before?.letters.length === 1;
    return !((oneLetter && isVowelLetter(before.letters) && SHORT.has(vowel)) || (oneLetter && vowel === "ə"));
  });
}
/** Onset /k/ (`c` or `k`) before /eɪ/ or /ɚ/ written with a, o or u: each site, true when written `k`. */
function onsetKBeforeEiEr(root: Root): boolean[] {
  return root.groups.flatMap((group, i) => {
    if (!groupIs(root, group, "k") || root.sounds[group.phones[0]].slot !== "onset" || !/^[ck]$/.test(group.letters)) return [];
    const next = root.groups[i + 1];
    if (!next) return [];
    const vowel = root.sounds[next.phones[0]].sound;
    return (vowel === "eɪ" || vowel === "ɚ") && /^[aou]/.test(next.letters) ? [group.letters === "k"] : [];
  });
}
/** A `u` that spells no vowel of its own right after an `ng` for /ŋ/. */
function silentUAfterNg(root: Root): boolean {
  const starts = offsets(root);
  return root.groups.some((group, i) => {
    if (!/ng$/.test(group.letters) || !groupIs(root, group, "ŋ")) return false;
    const at = starts[i] + group.letters.length;
    if (root.letters[at] !== "u") return false;
    const owner = groupAt(root, at);
    const vowels = soundsOfGroup(root, root.groups[owner]).some((sound) => ["ʌ", "u", "ʊ", "ə", "w", "ɚ"].includes(sound.sound));
    return !vowels || owner === i;
  });
}
/** A doubled consonant group, or `ck`, right after a vowel spelled with two or more letters. */
function doubledAfterVowelGroup(root: Root): boolean {
  return root.groups.some((group, i) => {
    if (!isDoubledConsonant(group.letters) && group.letters !== "ck") return false;
    const before = root.groups[i - 1];
    const vowel = soleSound(root, before);
    return !!vowel && isVowelSound(vowel.sound) && before.letters.length >= 2;
  });
}
/** Two adjacent groups for different sounds where the first ends in the letter the second starts with. */
function sameLetterTwoSounds(root: Root): boolean {
  return root.groups.some((group, i) => {
    const next = root.groups[i + 1];
    return !!next && !!group.letters && !!next.letters && group.letters.at(-1) === next.letters[0] && group.phones.join() !== next.phones.join();
  });
}
/** One-syllable root, short vowel, one coda /f s l z k/: true when its last group is `ff ss ll zz ck`. */
const FINAL_DOUBLE: Record<string, string> = { f: "ff", s: "ss", l: "ll", z: "zz", k: "ck" };
function finalDoubling(root: Root): boolean[] {
  if (lastSyllable(root) !== 0) return [];
  const nucleus = slotSounds(root.sounds, "nucleus"), coda = slotSounds(root.sounds, "coda");
  if (nucleus.length !== 1 || !SHORT.has(nucleus[0].sound) || coda.length !== 1 || !FINAL_DOUBLE[coda[0].sound]) return [];
  const last = root.groups.at(-1)!;
  return groupIs(root, last, coda[0].sound) ? [last.letters === FINAL_DOUBLE[coda[0].sound]] : [];
}
/** The root ends in coda /k s/: true when written with `x`. */
function rootFinalKs(root: Root): boolean[] {
  const k = root.sounds.length - 2;
  const ends = k >= 0 && root.sounds[k].sound === "k" && root.sounds[k + 1].sound === "s" && root.sounds[k].slot === "coda";
  return ends ? [/x(e)?$/.test(root.letters)] : [];
}

/** The config's rule of this name; a rule the table names and the config lost fails here. */
function spellingRule(name: string): SpellingRuleConfig {
  const rule = englishConfig.spellingRules?.find((candidate) => candidate.name === name);
  if (!rule) throw new Error(`englishConfig.spellingRules has no rule ${name}`);
  return rule;
}
const SPELLING_RULE_MEASURES: Measure[] = Object.entries(SPELLING_RULES).map(([name, row]) => {
  const rule = spellingRule(name);
  return { kind: "removed", id: `pattern:${name}`, dictionary: row.dictionary, found: (root: Root) => rulePatternFound(root, rule) };
});

const MEASURES: Measure[] = [
  ...SPELLING_RULE_MEASURES,
  // /k w/ written `qu`, and written `kw` or `cw`.
  { kind: "share", id: "kw:qu-share", dictionary: [258, 288], sites: (root) => pairSites(root, "k", "w").map(({ letters }) => /^c?qu/.test(letters)) },
  { kind: "share", id: "kw:kw-letters", dictionary: [20, 288], sites: (root) => pairSites(root, "k", "w").map(({ letters }) => /^(kw|cw|ckw)/.test(letters)) },
  // /k s/ written with an `x`: at the root's end, and elsewhere.
  { kind: "share", id: "ks:x-share-root-final", dictionary: [98, 121], sites: rootFinalKs },
  { kind: "share", id: "ks:x-share-medial", dictionary: [355, 441], sites: (root) =>
    pairSites(root, "k", "s").filter(({ at }) => at + 2 < root.sounds.length).map(({ letters }) => /x/.test(letters)) },
  // /g z/ before a vowel written with an `x`.
  { kind: "share", id: "gz:x-share", dictionary: [53, 54], sites: (root) =>
    pairSites(root, "g", "z").filter(({ at }) => root.sounds[at + 2]?.slot === "nucleus").map(({ letters }) => /x/.test(letters)) },
  // /ŋ k/ written `nk` or `nc`, not `ngk`.
  { kind: "share", id: "ng:ink-share", dictionary: [229, 240], sites: (root) =>
    pairSites(root, "ŋ", "k").map(({ letters }) => /^n[kcq]/.test(letters) && !/^ng/.test(letters)) },
  // A final long vowel before one coda sound: split (`time`); an e-digraph left before the coda (`tiem`).
  { kind: "share", id: "silent-e:split-share", dictionary: [1938, 3154], sites: (root) =>
    finalLongClosed(root) ? [/(^|[^aeiouy])[aeiouy][^aeiouy]{1,3}e$/.test(root.letters)] : [] },
  { kind: "share", id: "silent-e:closed-e-digraph", dictionary: [93, 3154], sites: (root) =>
    finalLongClosed(root) ? [/(ae|ie|ue|oe|ye)[^aeiouy]+$/.test(root.letters)] : [] },
  // A final long vowel before two or more coda sounds, split across the cluster (`snunde`).
  { kind: "share", id: "silent-e:after-cluster-long", dictionary: [22, 181], sites: (root) =>
    finalLongCluster(root) ? [/(^|[^aeiouy])[aeiouy][^aeiouy]{2,}e$/.test(root.letters)] : [] },
  { kind: "removed", id: "silent-e:final-v", dictionary: 2, found: (root) => /v$/.test(root.letters) },
  // A final /g/ written `ge`, which reads /dʒ/ (`smoge`, #535).
  { kind: "removed", id: "silent-e:hard-g-e", dictionary: 1, found: (root) => root.sounds.at(-1)?.sound === "g" && /ge$/.test(root.letters) },
  { kind: "removed", id: "hard-c:ck-not-after-short", dictionary: 1, found: ckNotAfterShort },
  { kind: "share", id: "hard-c-onset:k-before-ei-er", dictionary: [13, 305], sites: onsetKBeforeEiEr },
  // `g` for /g/ before e, i or y inside the root (`get`), and a silent `u` after `ng` (#550).
  { kind: "removed", id: "hard-g:g-before-e-i-y", dictionary: 114, found: (root) =>
    nextLetters(root, (group) => group.letters === "g" && groupIs(root, group, "g")).some((next) => !!next && "eiy".includes(next)) },
  { kind: "removed", id: "hard-g:u-after-ng", dictionary: 1, found: silentUAfterNg },
  { kind: "share", id: "doubling:final-fslzk", dictionary: [248, 354], sites: finalDoubling },
  { kind: "share", id: "doubling:medial-onset", dictionary: [988, 3073], sites: (root) =>
    medialSites(root, ["b", "d", "f", "g", "l", "m", "n", "p", "s", "t"]).map((group) => isDoubledConsonant(group.letters)) },
  { kind: "share", id: "doubling:medial-closure", dictionary: [149, 407], sites: (root) =>
    medialSites(root, ["k", "tʃ", "dʒ"]).map((group) => /^(ck|tch|dge?)$/.test(group.letters)) },
  { kind: "removed", id: "doubling:after-vowel-group", dictionary: 23, found: doubledAfterVowelGroup },
  { kind: "removed", id: "doubling:two-or-more", dictionary: 133, found: (root) =>
    root.groups.filter((group) => isDoubledConsonant(group.letters) || /^(ck|tch|dge)$/.test(group.letters)).length >= 2 },
  { kind: "removed", id: "doubling:final-bdg", dictionary: 4, found: (root) => /(bb|dd|gg)$/.test(root.letters) },
  { kind: "removed", id: "doubling:before-consonant", dictionary: 431, found: (root) =>
    /([b-df-hj-np-tv-z])\1[b-df-hj-np-tv-z]/.test(root.letters.slice(0, -1)) },
  { kind: "removed", id: "budget:vowel-run-root", dictionary: 267, found: (root) => /[aeiou]{3}/.test(root.letters) },
  { kind: "removed", id: "budget:consonant-run-root", dictionary: 159, found: (root) => /[b-df-hj-np-tv-z]{5}/.test(root.letters) },
  { kind: "removed", id: "budget:final-consonants-root", dictionary: 205, found: (root) => /[b-df-hj-np-tv-z]{4}$/.test(root.letters) },
  { kind: "removed", id: "junction:same-letter-two-sounds", dictionary: 94, found: sameLetterTwoSounds },
  { kind: "removed", id: "junction:tripled-letter", dictionary: 0, found: (root) => /(.)\1\1/.test(root.letters) },
];
const measureById = new Map(MEASURES.map((measure) => [measure.id, measure]));

// ---------------------------------------------------------------------------
// The band: one for every rule
// ---------------------------------------------------------------------------

/** A removed pattern may reach twice the dictionary's rate plus five words of the sample. */
const removedLimit = (dictionary: number) => (2 * dictionary * SAMPLE_WORDS) / DICTIONARY_ROOTS + 5;
/** A shape's share may sit 15 points either side of the dictionary's. */
const SHARE_POINTS = 15;

interface Reading { id: string; inBand: boolean; text: string; examples: string[] }

/** The trigram's value for one measure on the sample, against the band. */
function read(measure: Measure): Reading {
  if (measure.kind === "removed") {
    const hits = roots.filter(measure.found);
    const limit = removedLimit(measure.dictionary);
    return {
      id: measure.id, inBand: hits.length <= limit, examples: hits.slice(0, 5).map(describeRoot),
      text: `${hits.length} of ${SAMPLE_WORDS} words (limit ${limit.toFixed(1)}; dictionary ${measure.dictionary} of ${DICTIONARY_ROOTS})`,
    };
  }
  const perRoot = roots.map((root) => ({ root, sites: measure.sites(root) }));
  const sites = perRoot.flatMap(({ sites }) => sites);
  const share = (100 * sites.filter(Boolean).length) / sites.length;
  const dictionary = (100 * measure.dictionary[0]) / measure.dictionary[1];
  return {
    id: measure.id, inBand: Math.abs(share - dictionary) <= SHARE_POINTS,
    examples: perRoot.filter(({ sites }) => sites.some(Boolean)).slice(0, 5).map(({ root }) => describeRoot(root)),
    text: `${share.toFixed(1)}% of ${sites.length} sites (dictionary ${dictionary.toFixed(1)}% of ${measure.dictionary[1]}, ±${SHARE_POINTS})`,
  };
}
function describeRoot(root: Root): string {
  const groups = root.groups.map((group) => `${group.letters}=${group.phones.map((id) => root.sounds[id].sound).join("+")}`).join(" ");
  return `${root.seed} ${root.word} (${groups})`;
}
const readings = new Map<string, Reading>();
const reading = (id: string) => readings.get(id) ?? readings.set(id, read(measureById.get(id)!)).get(id)!;

// ---------------------------------------------------------------------------
// Every rule, by name
// ---------------------------------------------------------------------------

type Status = "retired" | "ported" | "kept" | "open";
interface Entry {
  /** The name the trace records (`spellingRule:magic-e`), or else the config path or code name. */
  id: string;
  /** The inventory's section. */
  section: string;
  status: Status;
  /** Other config paths this entry stands for. */
  covers?: string[];
  /** Retired or open: the measures that show the tables cover it. */
  measures?: string[];
  /** Open: the measures outside the band at this commit. */
  openOn?: string[];
  /** Ported: the PR and the test that covers it. Retired with no measure: why there is nothing to count. */
  note?: string;
}

const NO_PATTERN_DEAD = "no pattern: dead for English (`preserve-phones` never runs `writeLegacySpelling`; 0 fires in 50,000 words)";
const NO_PATTERN_OFF = "no pattern: off by config (`gapSpellings: []`)";
const PORTED_613 = "#613: fitted-pair-trigram.test.ts › writes no c the letter after it misreads, in the root or before a suffix";
const PORTED_614 = "#614: fitted-pair-trigram.test.ts › draws a root's last sound from its end key, and the same sound inside a root from its plain key";
const JOIN = "a join: runs after the writer for every writer (§9)";

const spellingRuleEntries: Entry[] = Object.entries(SPELLING_RULES).map(([name, row]) => ({
  id: `spellingRule:${name}`, section: "§2", status: row.openOn ? "open" : "retired",
  measures: [`pattern:${name}`, ...(row.shapes ?? [])],
  ...(row.openOn ? { openOn: row.openOn } : {}), ...(row.note ? { note: row.note } : {}),
}));

/** The 16 gap spellings, all off in the trigram's config. */
const GAP_SPELLINGS = ["be", "he", "me", "we", "to", "two", "do", "you", "any", "people", "would", "could", "who", "when", "which", "what"];

const ENTRIES: Entry[] = [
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
    openOn: ["hard-c:ck-not-after-short"] },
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
    openOn: ["doubling:after-vowel-group"] },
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
    "hard-c-to-ck", "unstressed-ic-to-ick", "collapse-triple-letter", "ity-velar-softening", "ity-diphthong-flattening"]
    .map((id): Entry => ({ id, section: "§9", status: "kept", note: JOIN })),
  ...["hard-c-to-ck-before-soft", "hard-c-to-k-before-soft"]
    .map((id): Entry => ({ id, section: "§9", status: "kept", note: `${JOIN}; added by #613 for the c that \`hardLetter:hard-c\` saw before a suffix` })),
];

/** Every name the config gives a legacy rule, a join or a rule list's key. */
function configRuleNames(config: LanguageConfig): string[] {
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
const named = new Set(ENTRIES.flatMap((entry) => [entry.id, ...(entry.covers ?? [])]));
/** Entries whose code runs only inside `legacy` or a stage the fitted config turns off. */
const legacyOnly = ENTRIES.filter((entry) => entry.status !== "kept");

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("retired legacy spelling rules (#604 W5)", () => {
  it("names every rule the English config holds", () => {
    const missing = [...new Set(configRuleNames(englishConfig))].filter((name) => !named.has(name));
    expect(missing).toEqual([]);
    expect(new Set(ENTRIES.map((entry) => entry.id)).size).toBe(ENTRIES.length);
  });

  it("gives every entry the evidence its status needs", () => {
    const unknownMeasures = ENTRIES.flatMap((entry) => [...(entry.measures ?? []), ...(entry.openOn ?? [])]).filter((id) => !measureById.has(id));
    expect(unknownMeasures).toEqual([]);
    const unsupported = ENTRIES.filter((entry) => {
      const measured = (entry.measures?.length ?? 0) > 0;
      const evidence: Record<Status, boolean> = {
        retired: measured !== /^no pattern/.test(entry.note ?? ""),
        open: measured && (entry.openOn?.length ?? 0) > 0,
        ported: !measured && /#61[234]/.test(entry.note ?? ""),
        kept: !measured && !!entry.note,
      };
      return !evidence[entry.status];
    });
    expect(unsupported.map((entry) => entry.id)).toEqual([]);
  });

  it("spells the sample with the trigram and no legacy stage", () => {
    expect(words.filter(({ word }) => word.trace?.writer !== FITTED_PAIR_TRIGRAM_WRITER_ID).map(({ seed }) => seed)).toEqual([]);
    // The letter groups rebuild each root and give every sound letters.
    expect(roots.filter((root) => root.groups.map((group) => group.letters).join("") !== root.letters).map((root) => root.seed)).toEqual([]);
    const legacySelections = words.flatMap(({ seed, word }) => word.trace!.graphemeSelections
      .filter((selection) => selection.doubling || selection.respelled || selection.letterRespelled).map(() => seed));
    expect(legacySelections).toEqual([]);
  });

  it("never runs a retired or ported legacy rule", () => {
    const traced = new Set(words.flatMap(({ word }) => [
      ...word.trace!.baseSpelling!.edits.map((edit) => edit.rule),
      ...word.trace!.repairs.map((repair) => repair.rule),
    ]));
    expect(legacyOnly.map((entry) => entry.id).filter((id) => traced.has(id))).toEqual([]);
  });

  it("records the legacy speller's edits under names this table holds", () => {
    const legacy = createGenerator(englishConfig);
    const edits = new Set(Array.from({ length: 2_000 }, (_, k) => legacy.generateWord({ seed: FIRST_SEED + k, trace: true }))
      .flatMap((word) => [
        ...word.trace!.baseSpelling!.edits.map((edit) => edit.rule),
        ...word.trace!.graphemeSelections.flatMap((selection) => (selection.letterRespelled ? [selection.letterRespelled.rule] : [])),
      ]));
    expect([...edits].filter((rule) => !named.has(rule))).toEqual([]);
    expect([...edits].filter((rule) => rule.startsWith("spellingRule:")).length).toBeGreaterThan(5);
  });

  const measured = ENTRIES.filter((entry) => entry.measures?.length);
  it.each(measured.map((entry) => [entry.id, entry] as const))("%s: its patterns sit in the dictionary's band, or it is open", (_id, entry) => {
    const outside = entry.measures!.map(reading).filter((value) => !value.inBand);
    const detail = entry.measures!.map(reading).map((value) => `${value.id}: ${value.text}\n  ${value.examples.join("\n  ")}`).join("\n");
    expect(outside.map((value) => value.id), detail).toEqual(entry.openOn ?? []);
  });
});
