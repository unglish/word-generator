/**
 * The measures behind the writer rule report (#604 W5): for each legacy
 * spelling rule, the pattern it took out of legacy's roots or the shape it
 * wrote, counted the same way on dictionary roots and on a writer's sample.
 *
 * Both sides read one view of a spelled root: its sounds and the letter
 * groups that spell them. Dictionary roots come from the writer alignment's
 * `aligned.jsonl`; a sample's roots come from the public trace. Nothing here
 * holds a dictionary number: every rate is counted from the corpus at run
 * time, so the report works for any lexicon the aligner reads.
 *
 * The rule list, the detectors and the band come from the W5 rule inventory,
 * tag `archive/issue-604-w5-rule-inventory`. The band is one heuristic for
 * all rules, shown as information. It is a guide for review packets, not a
 * gate.
 */
import type { BaseSpellingTrace, SpellingCell } from "../../src/core/base-spelling.js";
import type { LanguageConfig, SpellingRule } from "../../src/config/language.js";
import type { Word } from "../../src/types.js";
import type { AlignedRoot } from "./writer-alignment-corpus.js";

// ---------------------------------------------------------------------------
// A spelled root
// ---------------------------------------------------------------------------

export type Slot = "onset" | "nucleus" | "coda";
export interface Sound { sound: string; syllable: number; slot: Slot; stressed: boolean }
/** Letters and the sounds (indices into `sounds`) they spell. */
export interface Group { letters: string; phones: number[] }
/** A root's sounds and letter groups. `label` names it in examples. */
export interface SpelledRoot { label: string; sounds: Sound[]; groups: Group[]; letters: string }

/** A dictionary root from one record of the aligned corpus: each aligned pair is a group. */
export function rootFromAligned(record: AlignedRoot): SpelledRoot {
  const sounds: Sound[] = [];
  const groups = record.pairs.map((pair): Group => {
    const phones = pair.sounds.map((sound) => {
      sounds.push({ sound: sound.sound, syllable: sound.syllable, slot: sound.slot, stressed: sound.stress !== "unstressed" });
      return sounds.length - 1;
    });
    return { letters: pair.letters, phones };
  });
  return { label: record.spelling, sounds, groups, letters: record.spelling };
}

/** The units whose letters a cell holds: its own unit, or every unit a rewrite took letters from. */
function cellOwners(cell: SpellingCell): number[] {
  return cell.origin.kind === "rewrite" ? cell.origin.sourceUnitIds : [cell.origin.unitId];
}
const sameOwners = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((unit, i) => unit === b[i]);

/**
 * A root's letter groups from its base spelling, cell by cell: consecutive
 * cells of the same units form one group. A unit with no letters, as the
 * second sound of a fitted writer's two-sound pair, joins the group before
 * it. A legacy respelling whose letters the trace gives to several units
 * becomes one group for all their sounds.
 */
function groupsOf(spelling: BaseSpellingTrace): Group[] {
  const runs: { letters: string; units: number[] }[] = [];
  for (const cell of spelling.cells) {
    if (!cell.text) continue;
    const units = cellOwners(cell);
    const last = runs.at(-1);
    if (last && sameOwners(last.units, units)) last.letters += cell.text;
    else runs.push({ letters: cell.text, units: [...units] });
  }
  const unitById = new Map(spelling.units.map((unit) => [unit.id, unit]));
  const groups = runs.map((run): Group => ({ letters: run.letters, phones: run.units.flatMap((id) => unitById.get(id)?.phoneIds ?? []) }));
  const owned = new Set(runs.flatMap((run) => run.units));
  for (const unit of spelling.units) {
    if (owned.has(unit.id)) continue;
    const before = [...groups].reverse().find((group) => group.phones.some((phone) => phone < unit.phoneIds[0])) ?? groups[0];
    before?.phones.push(...unit.phoneIds);
  }
  for (const group of groups) group.phones.sort((a, b) => a - b);
  return groups;
}

/** A sample root from the public trace of a generated word. */
export function rootFromWord(seed: number, word: Word): SpelledRoot {
  const spelling = word.trace?.baseSpelling;
  if (!spelling || !word.lexical) throw new Error(`Seed ${seed}: the word has no base spelling in its trace.`);
  const stress = word.lexical.root.map((syllable) => syllable.stress === "ˈ" || syllable.stress === "ˌ");
  const sounds = spelling.phones.map((phone) => ({
    sound: phone.soundAtSpelling, syllable: phone.syllableIndex, slot: phone.segment, stressed: stress[phone.syllableIndex] ?? false,
  }));
  return { label: `${seed} ${word.written.clean}`, sounds, groups: groupsOf(spelling), letters: spelling.surface };
}

/** Whether the root's groups spell its letters, in order. */
export const groupsRebuildLetters = (root: SpelledRoot) => root.groups.map((group) => group.letters).join("") === root.letters;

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
const soleSound = (root: SpelledRoot, group: Group | undefined) =>
  group?.phones.length === 1 ? root.sounds[group.phones[0]] : undefined;
const groupIs = (root: SpelledRoot, group: Group, sound: string) => soleSound(root, group)?.sound === sound;
const soundsOfGroup = (root: SpelledRoot, group: Group) => group.phones.map((id) => root.sounds[id]);
const syllableOf = (root: SpelledRoot, group: Group) => root.sounds[group.phones[0]]?.syllable ?? 0;
const lastSyllable = (root: SpelledRoot) => Math.max(...root.sounds.map((sound) => sound.syllable));
const syllableSounds = (root: SpelledRoot, syllable: number) => root.sounds.filter((sound) => sound.syllable === syllable);
const slotSounds = (sounds: Sound[], slot: Slot) => sounds.filter((sound) => sound.slot === slot);

/** Start offset of each group in the root's letters. */
function offsets(root: SpelledRoot): number[] {
  let at = 0;
  return root.groups.map((group) => { const start = at; at += group.letters.length; return start; });
}
/** The group that owns letter offset `at`, or -1. */
function groupAt(root: SpelledRoot, at: number): number {
  let end = 0;
  return root.groups.findIndex((group) => { end += group.letters.length; return at < end; });
}
/** The root's letters per syllable, by the syllable of each group's first sound. */
function syllableLetters(root: SpelledRoot): string[] {
  const parts = Array.from({ length: lastSyllable(root) + 1 }, () => "");
  for (const group of root.groups) parts[syllableOf(root, group)] += group.letters;
  return parts;
}
/** Adjacent sounds `first` then `second`: the letters of the groups that spell them, and where. */
function pairSites(root: SpelledRoot, first: string, second: string): { letters: string; at: number }[] {
  const sites: { letters: string; at: number }[] = [];
  for (let i = 0; i + 1 < root.sounds.length; i++) {
    if (root.sounds[i].sound !== first || root.sounds[i + 1].sound !== second) continue;
    const letters = root.groups.filter((group) => group.phones.includes(i) || group.phones.includes(i + 1)).map((group) => group.letters).join("");
    sites.push({ letters, at: i });
  }
  return sites;
}
/** The letter after each group that matches, inside the root, or "" at its end. */
function nextLetters(root: SpelledRoot, matches: (group: Group) => boolean): string[] {
  const starts = offsets(root);
  return root.groups.flatMap((group, i) => (matches(group) ? [root.letters[starts[i] + group.letters.length] ?? ""] : []));
}
const isDoubledConsonant = (letters: string) => letters.length === 2 && letters[0] === letters[1] && isConsonantLetter(letters[0]);

// ---------------------------------------------------------------------------
// Detectors (the inventory's `analyze.ts`)
// ---------------------------------------------------------------------------

/** Each letter of each role's capture group spells a sound in the role's slot (and set). */
function rolesHold(root: SpelledRoot, rule: SpellingRule, match: RegExpExecArray, base: number): boolean {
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
/** A detector for the rule's pattern in a root as written: per syllable, then on the whole root, as its scope says. */
function rulePattern(rule: SpellingRule): (root: SpelledRoot) => boolean {
  const scope = rule.scope ?? "both";
  const pattern = new RegExp(rule.pattern, "d");
  return (root) => {
    let base = 0;
    const inSyllable = scope !== "word" && syllableLetters(root).some((letters, syllable) => {
      const match = pattern.exec(letters);
      const nextStartsVowel = syllableSounds(root, syllable + 1)[0]?.slot === "nucleus";
      const found = !!match && rolesHold(root, rule, match, base) && !(rule.skipBeforeVowel && nextStartsVowel);
      base += letters.length;
      return found;
    });
    return inSyllable || (scope !== "syllable" && !rule.letterRoles && pattern.test(root.letters));
  };
}

/** Root-final syllable with one long vowel and one coda sound. */
function finalLongClosed(root: SpelledRoot): boolean {
  const sounds = syllableSounds(root, lastSyllable(root));
  const nucleus = slotSounds(sounds, "nucleus");
  return nucleus.length === 1 && LONG.has(nucleus[0].sound) && slotSounds(sounds, "coda").length === 1;
}
/** Root-final syllable with one long vowel and two or more coda sounds. */
function finalLongCluster(root: SpelledRoot): boolean {
  const sounds = syllableSounds(root, lastSyllable(root));
  const nucleus = slotSounds(sounds, "nucleus");
  return nucleus.length === 1 && LONG.has(nucleus[0].sound) && slotSounds(sounds, "coda").length >= 2;
}
/** Stressed open /æ ɛ ɪ ʌ/ in one vowel letter, then a single medial onset in `consonants`: its group. */
function medialSites(root: SpelledRoot, consonants: string[]): Group[] {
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
function ckNotAfterShort(root: SpelledRoot): boolean {
  return root.groups.some((group, i) => {
    if (group.letters !== "ck" || !groupIs(root, group, "k")) return false;
    const before = root.groups[i - 1];
    const vowel = soleSound(root, before)?.sound ?? "";
    const oneLetter = before?.letters.length === 1;
    return !((oneLetter && isVowelLetter(before.letters) && SHORT.has(vowel)) || (oneLetter && vowel === "ə"));
  });
}
/** Onset /k/ (`c` or `k`) before /eɪ/ or /ɚ/ written with a, o or u: each site, true when written `k`. */
function onsetKBeforeEiEr(root: SpelledRoot): boolean[] {
  return root.groups.flatMap((group, i) => {
    if (!groupIs(root, group, "k") || root.sounds[group.phones[0]].slot !== "onset" || !/^[ck]$/.test(group.letters)) return [];
    const next = root.groups[i + 1];
    if (!next) return [];
    const vowel = root.sounds[next.phones[0]]?.sound;
    return (vowel === "eɪ" || vowel === "ɚ") && /^[aou]/.test(next.letters) ? [group.letters === "k"] : [];
  });
}
/** A `u` that spells no vowel of its own right after an `ng` for /ŋ/. */
function silentUAfterNg(root: SpelledRoot): boolean {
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
function doubledAfterVowelGroup(root: SpelledRoot): boolean {
  return root.groups.some((group, i) => {
    if (!isDoubledConsonant(group.letters) && group.letters !== "ck") return false;
    const before = root.groups[i - 1];
    const vowel = soleSound(root, before);
    return !!vowel && isVowelSound(vowel.sound) && before.letters.length >= 2;
  });
}
/** Two adjacent groups for different sounds where the first ends in the letter the second starts with. */
function sameLetterTwoSounds(root: SpelledRoot): boolean {
  return root.groups.some((group, i) => {
    const next = root.groups[i + 1];
    return !!next && !!group.letters && !!next.letters && group.letters.at(-1) === next.letters[0] && group.phones.join() !== next.phones.join();
  });
}
/** One-syllable root, short vowel, one coda /f s l z k/: true when its last group is `ff ss ll zz ck`. */
const FINAL_DOUBLE: Record<string, string> = { f: "ff", s: "ss", l: "ll", z: "zz", k: "ck" };
function finalDoubling(root: SpelledRoot): boolean[] {
  if (lastSyllable(root) !== 0) return [];
  const nucleus = slotSounds(root.sounds, "nucleus"), coda = slotSounds(root.sounds, "coda");
  if (nucleus.length !== 1 || !SHORT.has(nucleus[0].sound) || coda.length !== 1 || !FINAL_DOUBLE[coda[0].sound]) return [];
  const last = root.groups.at(-1)!;
  return groupIs(root, last, coda[0].sound) ? [last.letters === FINAL_DOUBLE[coda[0].sound]] : [];
}

/** The root ends in coda /k s/: its site, written with `x` or not, and the sound before it. */
function rootFinalKsSites(root: SpelledRoot): { hit: boolean; before: string }[] {
  const k = root.sounds.length - 2;
  const ends = k >= 0 && root.sounds[k].sound === "k" && root.sounds[k + 1].sound === "s" && root.sounds[k].slot === "coda";
  return ends ? [{ hit: /x(e)?$/.test(root.letters), before: root.sounds[k - 1]?.sound ?? "^" }] : [];
}
/** /k s/ inside a root, not at its end: each site, written with `x` or not, and the sound before it. */
function insideKsSites(root: SpelledRoot): { hit: boolean; before: string }[] {
  return pairSites(root, "k", "s").filter(({ at }) => at + 2 < root.sounds.length)
    .map(({ letters, at }) => ({ hit: /x/.test(letters), before: root.sounds[at - 1]?.sound ?? "^" }));
}

// ---------------------------------------------------------------------------
// x at /k s/ and /g z/
// ---------------------------------------------------------------------------

/** What comes before an `x` site: a vowel, /n/ or /ŋ/, another consonant, or the root's start. */
export type BeforeClass = "vowel" | "n" | "consonant" | "start";
export const BEFORE_CLASSES: readonly BeforeClass[] = ["vowel", "n", "consonant", "start"];
/** Where an `x` site sits: at the root's end, or inside it before a vowel or a consonant. */
export type SitePosition = "end" | "before-vowel" | "before-consonant";
export const SITE_POSITIONS: readonly SitePosition[] = ["end", "before-vowel", "before-consonant"];
/** /k s/ or /g z/ in a root: the sounds, the letters that spell them, what comes before, where it sits. */
export interface XSite { sounds: "k s" | "g z"; letters: string; at: number; before: BeforeClass; position: SitePosition }

function beforeClass(sound: Sound | undefined): BeforeClass {
  if (!sound) return "start";
  if (sound.slot === "nucleus") return "vowel";
  return sound.sound === "n" || sound.sound === "ŋ" ? "n" : "consonant";
}
function sitePosition(root: SpelledRoot, at: number): SitePosition {
  const after = root.sounds[at + 2];
  if (!after) return "end";
  return after.slot === "nucleus" ? "before-vowel" : "before-consonant";
}
/** Every /k s/ and /g z/ in the root. */
export function xSites(root: SpelledRoot): XSite[] {
  const sites = (sounds: XSite["sounds"]) => pairSites(root, ...(sounds.split(" ") as [string, string])).map(({ letters, at }) =>
    ({ sounds, letters, at, before: beforeClass(root.sounds[at - 1]), position: sitePosition(root, at) }));
  return [...sites("k s"), ...sites("g z")];
}
const writesX = (site: XSite) => /x/.test(site.letters);

// ---------------------------------------------------------------------------
// Measures
// ---------------------------------------------------------------------------

/** A site of a context share: whether it hit, and its contexts from the most specific to the widest. */
export interface ContextSite { hit: boolean; contexts: readonly string[] }

/**
 * `removed`: roots that hold a pattern the rule took out of legacy's roots.
 * `share`: a shape's share of the sites where it can occur. `share-ceiling`:
 * the same, read from above only. `root-ceiling`: a share of roots, read
 * from above only. `context-share`: a share against the dictionary's rate at
 * the contexts where the sample puts its sites, so it reads the writer and not
 * the sounds the generator chose.
 */
export type Measure =
  | { kind: "removed"; id: string; found: (root: SpelledRoot) => boolean }
  | { kind: "share" | "share-ceiling"; id: string; sites: (root: SpelledRoot) => boolean[] }
  | { kind: "root-ceiling"; id: string; found: (root: SpelledRoot) => boolean }
  | { kind: "context-share"; id: string; sites: (root: SpelledRoot) => ContextSite[] };

/** The x shares read from above, by what comes before and by where the site sits, and the roots with an x. */
const X_MEASURES: Measure[] = [
  ...BEFORE_CLASSES.filter((before) => before !== "start").map((before): Measure => ({
    kind: "share-ceiling", id: `x:share-after-${before}`, sites: (root) => xSites(root).filter((site) => site.before === before).map(writesX),
  })),
  ...SITE_POSITIONS.map((position): Measure => ({
    kind: "share-ceiling", id: `x:share-at-${position}`, sites: (root) => xSites(root).filter((site) => site.position === position).map(writesX),
  })),
  { kind: "root-ceiling", id: "x:roots", found: (root) => /x/.test(root.letters) },
];
/** The ids of the x measures, which both rules that write an x name. */
export const X_MEASURE_IDS = X_MEASURES.map((measure) => measure.id);

/** The shapes the inventory named as tests, and the patterns of the stages around the speller. */
const SHAPE_MEASURES: Measure[] = [
  // /k w/ written `qu`, and written `kw` or `cw`.
  { kind: "share", id: "kw:qu-share", sites: (root) => pairSites(root, "k", "w").map(({ letters }) => /^c?qu/.test(letters)) },
  { kind: "share", id: "kw:kw-letters", sites: (root) => pairSites(root, "k", "w").map(({ letters }) => /^(kw|cw|ckw)/.test(letters)) },
  // /k s/ written with an `x`: at the root's end; inside it, over its own sites and at the sample's contexts.
  { kind: "share", id: "ks:x-share-root-final", sites: (root) => rootFinalKsSites(root).map(({ hit }) => hit) },
  { kind: "share", id: "ks:x-share-medial", sites: (root) => insideKsSites(root).map(({ hit }) => hit) },
  { kind: "context-share", id: "ks:x-share-medial-at-sample-contexts", sites: (root) => xSites(root)
    .filter((site) => site.position !== "end" && site.sounds === "k s")
    .map((site) => ({ hit: writesX(site), contexts: [`${site.before} ${site.position}`, site.before, "all"] })) },
  ...X_MEASURES,
  // /g z/ before a vowel written with an `x`.
  { kind: "share", id: "gz:x-share", sites: (root) =>
    pairSites(root, "g", "z").filter(({ at }) => root.sounds[at + 2]?.slot === "nucleus").map(({ letters }) => /x/.test(letters)) },
  // /ŋ k/ written `nk` or `nc`, not `ngk`.
  { kind: "share", id: "ng:ink-share", sites: (root) =>
    pairSites(root, "ŋ", "k").map(({ letters }) => /^n[kcq]/.test(letters) && !/^ng/.test(letters)) },
  // A final long vowel before one coda sound: split (`time`); an e-digraph left before the coda (`tiem`).
  { kind: "share", id: "silent-e:split-share", sites: (root) =>
    finalLongClosed(root) ? [/(^|[^aeiouy])[aeiouy][^aeiouy]{1,3}e$/.test(root.letters)] : [] },
  { kind: "share", id: "silent-e:closed-e-digraph", sites: (root) =>
    finalLongClosed(root) ? [/(ae|ie|ue|oe|ye)[^aeiouy]+$/.test(root.letters)] : [] },
  // A final long vowel before two or more coda sounds, split across the cluster (`snunde`).
  { kind: "share", id: "silent-e:after-cluster-long", sites: (root) =>
    finalLongCluster(root) ? [/(^|[^aeiouy])[aeiouy][^aeiouy]{2,}e$/.test(root.letters)] : [] },
  { kind: "removed", id: "silent-e:final-v", found: (root) => /v$/.test(root.letters) },
  // A final /g/ written `ge`, which reads /dʒ/ (`smoge`, #535).
  { kind: "removed", id: "silent-e:hard-g-e", found: (root) => root.sounds.at(-1)?.sound === "g" && /ge$/.test(root.letters) },
  { kind: "removed", id: "hard-c:ck-not-after-short", found: ckNotAfterShort },
  { kind: "share", id: "hard-c-onset:k-before-ei-er", sites: onsetKBeforeEiEr },
  // `g` for /g/ before e, i or y inside the root (`get`), and a silent `u` after `ng` (#550).
  { kind: "removed", id: "hard-g:g-before-e-i-y", found: (root) =>
    nextLetters(root, (group) => group.letters === "g" && groupIs(root, group, "g")).some((next) => !!next && "eiy".includes(next)) },
  { kind: "removed", id: "hard-g:u-after-ng", found: silentUAfterNg },
  { kind: "share", id: "doubling:final-fslzk", sites: finalDoubling },
  { kind: "share", id: "doubling:medial-onset", sites: (root) =>
    medialSites(root, ["b", "d", "f", "g", "l", "m", "n", "p", "s", "t"]).map((group) => isDoubledConsonant(group.letters)) },
  { kind: "share", id: "doubling:medial-closure", sites: (root) =>
    medialSites(root, ["k", "tʃ", "dʒ"]).map((group) => /^(ck|tch|dge?)$/.test(group.letters)) },
  { kind: "removed", id: "doubling:after-vowel-group", found: doubledAfterVowelGroup },
  { kind: "removed", id: "doubling:two-or-more", found: (root) =>
    root.groups.filter((group) => isDoubledConsonant(group.letters) || /^(ck|tch|dge)$/.test(group.letters)).length >= 2 },
  { kind: "removed", id: "doubling:final-bdg", found: (root) => /(bb|dd|gg)$/.test(root.letters) },
  { kind: "removed", id: "doubling:before-consonant", found: (root) =>
    /([b-df-hj-np-tv-z])\1[b-df-hj-np-tv-z]/.test(root.letters.slice(0, -1)) },
  { kind: "removed", id: "budget:vowel-run-root", found: (root) => /[aeiou]{3}/.test(root.letters) },
  { kind: "removed", id: "budget:consonant-run-root", found: (root) => /[b-df-hj-np-tv-z]{5}/.test(root.letters) },
  { kind: "removed", id: "budget:final-consonants-root", found: (root) => /[b-df-hj-np-tv-z]{4}$/.test(root.letters) },
  { kind: "removed", id: "junction:same-letter-two-sounds", found: sameLetterTwoSounds },
  { kind: "removed", id: "junction:tripled-letter", found: (root) => /(.)\1\1/.test(root.letters) },
];

/** The measure registry: each spelling rule's own pattern (`pattern:<name>`), then the shapes. */
export function writerRuleMeasures(config: Pick<LanguageConfig, "spellingRules">): Measure[] {
  const patterns = (config.spellingRules ?? []).map((rule): Measure => ({ kind: "removed", id: `pattern:${rule.name}`, found: rulePattern(rule) }));
  return [...patterns, ...SHAPE_MEASURES];
}

// ---------------------------------------------------------------------------
// Readings and the band
// ---------------------------------------------------------------------------

/** Hits out of roots (a pattern) or out of sites (a share). */
export interface Tally { hits: number; of: number }
const rate = ({ hits, of }: Tally) => (of ? hits / of : 0);

/** The band, as information: one heuristic for every rule. */
export const BAND = {
  /** A removed pattern may reach twice the dictionary's rate, plus five words of the sample. */
  removedFactor: 2, removedSlack: 5,
  /** A share may sit this many points either side of the dictionary's; a ceiling, this many above it. */
  sharePoints: 15,
} as const;

export interface Reading {
  measure: Measure;
  dictionary: Tally;
  writer: Tally;
  /** A context share: the dictionary's rate at the sample's sites, each site counting its own context. */
  atSampleContexts?: number;
  band: string;
  inBand: boolean;
  /** The first sample roots that hold the pattern; for a share, a site on the side the writer leans to (a hit at or above the dictionary, else a miss). */
  examples: string[];
}

const EXAMPLES = 3;
const percent = (value: number, digits = 1) => `${(100 * value).toFixed(digits)}%`;
const clampPercent = (value: number) => percent(Math.min(1, Math.max(0, value)));

function tallyRoots(roots: readonly SpelledRoot[], found: (root: SpelledRoot) => boolean): Tally {
  return { hits: roots.filter(found).length, of: roots.length };
}
function tallySites(roots: readonly SpelledRoot[], sites: (root: SpelledRoot) => boolean[]): Tally {
  let hits = 0, of = 0;
  for (const root of roots) for (const hit of sites(root)) { of++; if (hit) hits++; }
  return { hits, of };
}
function examplesOf(roots: readonly SpelledRoot[], holds: (root: SpelledRoot) => boolean): string[] {
  const examples: string[] = [];
  for (const root of roots) {
    if (examples.length === EXAMPLES) break;
    if (holds(root)) examples.push(describeRoot(root));
  }
  return examples;
}
/** A root with its letter groups and the sounds each spells. */
export function describeRoot(root: SpelledRoot): string {
  const groups = root.groups.map((group) => `${group.letters}=${group.phones.map((id) => root.sounds[id].sound).join("+")}`).join(" ");
  return `${root.label} (${groups})`;
}

/** Each context's dictionary tally: a site counts under every context it lists. */
function contextRates(roots: readonly SpelledRoot[], sites: (root: SpelledRoot) => ContextSite[]): Map<string, Tally> {
  const byContext = new Map<string, Tally>();
  for (const root of roots) {
    for (const site of sites(root)) {
      for (const context of site.contexts) {
        const tally = byContext.get(context) ?? { hits: 0, of: 0 };
        tally.of++;
        if (site.hit) tally.hits++;
        byContext.set(context, tally);
      }
    }
  }
  return byContext;
}

/** One measure on the dictionary roots and the sample, against the band. */
export function readMeasure(measure: Measure, dictionary: readonly SpelledRoot[], sample: readonly SpelledRoot[]): Reading {
  const { sharePoints, removedFactor, removedSlack } = BAND;
  switch (measure.kind) {
  case "removed": {
    const dict = tallyRoots(dictionary, measure.found), writer = tallyRoots(sample, measure.found);
    const limit = removedFactor * rate(dict) * writer.of + removedSlack;
    return { measure, dictionary: dict, writer, band: `≤ ${limit.toFixed(1)} roots`, inBand: writer.hits <= limit, examples: examplesOf(sample, measure.found) };
  }
  case "root-ceiling": {
    const dict = tallyRoots(dictionary, measure.found), writer = tallyRoots(sample, measure.found);
    return { measure, dictionary: dict, writer, band: `≤ ${percent(rate(dict), 2)}`, inBand: rate(writer) <= rate(dict), examples: examplesOf(sample, measure.found) };
  }
  case "share":
  case "share-ceiling": {
    const dict = tallySites(dictionary, measure.sites), writer = tallySites(sample, measure.sites);
    const centre = rate(dict), points = sharePoints / 100, ceiling = measure.kind === "share-ceiling";
    const excess = rate(writer) >= centre;
    return {
      measure, dictionary: dict, writer,
      band: ceiling ? `≤ ${clampPercent(centre + points)}` : `${clampPercent(centre - points)}–${clampPercent(centre + points)}`,
      inBand: writer.of > 0 && (ceiling ? rate(writer) <= centre + points : Math.abs(rate(writer) - centre) <= points),
      examples: examplesOf(sample, (root) => measure.sites(root).some((hit) => hit === excess)),
    };
  }
  case "context-share": {
    const rates = contextRates(dictionary, measure.sites);
    const dict = rates.get("all") ?? { hits: 0, of: 0 };
    let hits = 0, of = 0, expected = 0;
    for (const root of sample) {
      for (const site of measure.sites(root)) {
        of++;
        if (site.hit) hits++;
        const known = site.contexts.map((context) => rates.get(context)).find((tally) => tally && tally.of > 0);
        expected += known ? rate(known) : 0;
      }
    }
    const centre = of ? expected / of : 0, points = sharePoints / 100;
    const excess = of > 0 && hits / of >= centre;
    return {
      measure, dictionary: dict, writer: { hits, of }, atSampleContexts: centre,
      band: `${clampPercent(centre - points)}–${clampPercent(centre + points)}`,
      inBand: of > 0 && Math.abs(hits / of - centre) <= points,
      examples: examplesOf(sample, (root) => measure.sites(root).some((site) => site.hit === excess)),
    };
  }
  }
}

// ---------------------------------------------------------------------------
// Context tables
// ---------------------------------------------------------------------------

/** Dictionary and sample tallies under one key. */
export interface ContextRow { key: string; dictionary: Tally; writer: Tally }

function tallyBy<T>(roots: readonly SpelledRoot[], sites: (root: SpelledRoot) => T[], key: (site: T) => string, hit: (site: T) => boolean) {
  const byKey = new Map<string, Tally>();
  for (const root of roots) {
    for (const site of sites(root)) {
      const tally = byKey.get(key(site)) ?? { hits: 0, of: 0 };
      tally.of++;
      if (hit(site)) tally.hits++;
      byKey.set(key(site), tally);
    }
  }
  return byKey;
}
/** Rows for every key either side has, in `order` when given, else by dictionary sites, sample sites, then key. */
function contextRows<T>(
  dictionary: readonly SpelledRoot[], sample: readonly SpelledRoot[],
  sites: (root: SpelledRoot) => T[], key: (site: T) => string, hit: (site: T) => boolean, order?: readonly string[],
): ContextRow[] {
  const dict = tallyBy(dictionary, sites, key, hit), writer = tallyBy(sample, sites, key, hit);
  const none: Tally = { hits: 0, of: 0 };
  const rows = [...new Set([...dict.keys(), ...writer.keys()])].map((name) => ({ key: name, dictionary: dict.get(name) ?? none, writer: writer.get(name) ?? none }));
  const rank = (name: string) => order?.indexOf(name) ?? -1;
  return rows.sort((a, b) => (order ? rank(a.key) - rank(b.key) : 0)
    || b.dictionary.of - a.dictionary.of || b.writer.of - a.writer.of || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
}

/** x at /k s/ and /g z/, by the two sounds, what comes before and where the site sits. */
export function xContextRows(dictionary: readonly SpelledRoot[], sample: readonly SpelledRoot[]): ContextRow[] {
  const order = (["k s", "g z"] as const).flatMap((sounds) =>
    BEFORE_CLASSES.flatMap((before) => SITE_POSITIONS.map((position) => `/${sounds}/ after ${before}, ${position}`)));
  return contextRows(dictionary, sample, xSites, (site) => `/${site.sounds}/ after ${site.before}, ${site.position}`, writesX, order);
}
/** /k s/ written with an x at the root's end, by the sound before it. */
export const rootFinalKsBySoundBefore = (dictionary: readonly SpelledRoot[], sample: readonly SpelledRoot[]) =>
  contextRows(dictionary, sample, rootFinalKsSites, (site) => site.before, (site) => site.hit);
/** /k s/ written with an x inside a root, by the sound before it. */
export const insideKsBySoundBefore = (dictionary: readonly SpelledRoot[], sample: readonly SpelledRoot[]) =>
  contextRows(dictionary, sample, insideKsSites, (site) => site.before, (site) => site.hit);

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

/** `hits of of (share)`, or a dash when there is nothing to count. */
export const showShare = ({ hits, of }: Tally) => (of ? `${hits} of ${of} (${percent(hits / of)})` : "–");
const showRoots = ({ hits, of }: Tally) => `${hits} of ${of} (${percent(of ? hits / of : 0, 2)})`;

/** The dictionary and writer cells of a reading. */
export function showReading(reading: Reading): { dictionary: string; writer: string } {
  const { measure } = reading;
  if (measure.kind === "removed" || measure.kind === "root-ceiling") return { dictionary: showRoots(reading.dictionary), writer: showRoots(reading.writer) };
  if (measure.kind === "context-share") {
    return { dictionary: `${showShare(reading.dictionary)}; ${percent(reading.atSampleContexts ?? 0)} at the sample's contexts`, writer: showShare(reading.writer) };
  }
  return { dictionary: showShare(reading.dictionary), writer: showShare(reading.writer) };
}

/** A context table with each side's share of all its sites, so a change of composition shows. */
export function formatContextTable(heading: string, rows: readonly ContextRow[]): string[] {
  const total = (side: "dictionary" | "writer") => rows.reduce((sum, row) => sum + row[side].of, 0);
  const dictionarySites = total("dictionary"), writerSites = total("writer");
  const ofAll = (of: number, all: number) => (all ? percent(of / all) : "–");
  return [
    `| ${heading} | Dictionary x | Dictionary sites | Writer x | Writer sites |`, "| --- | ---: | ---: | ---: | ---: |",
    ...rows.map((row) => `| ${row.key} | ${showShare(row.dictionary)} | ${ofAll(row.dictionary.of, dictionarySites)} | ${showShare(row.writer)} | ${ofAll(row.writer.of, writerSites)} |`),
    `| all | ${showShare(sumTallies(rows, "dictionary"))} | ${dictionarySites} | ${showShare(sumTallies(rows, "writer"))} | ${writerSites} |`,
  ];
}
function sumTallies(rows: readonly ContextRow[], side: "dictionary" | "writer"): Tally {
  return rows.reduce((sum, row) => ({ hits: sum.hits + row[side].hits, of: sum.of + row[side].of }), { hits: 0, of: 0 });
}
