// Shared pieces for the #486 group A rule3 experiment. Read-only against the repo.
import { readFileSync } from "node:fs";
import { englishConfig } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/config/english.ts";
import { readFallbackSpelling } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/config/language.ts";
import { optionalSetting } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/config/optional-setting.ts";
import type { LanguageConfig } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/config/language.ts";
import type { Phoneme, Syllable } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/types.ts";
import {
  FITTED_PAIR_BIGRAM_TABLE_VERSION, ROOT_EDGE, type FittedPairBigramTable,
} from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/fitted-pair-bigram-data.ts";
import { FITTED_PAIR_TRIGRAM_TABLE_VERSION, type FittedPairTrigramTable } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/fitted-pair-trigram-data.ts";
import { FITTED_PAIR_JOIN_TABLE_VERSION, type FittedPairJoinTable } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/fitted-pair-join-data.ts";
import { createJoinOdds } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/fitted-pair-joins.ts";
import type { MisreadPair } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/fitted-pair-chain.ts";
import { createFittedPairTrigramWriter, type FittedPairTrigramConfig } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/fitted-pair-trigram.ts";
import { writeRoot, type Writer } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/core/writers/registry.ts";
import type { RNG } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/src/utils/random.ts";
import {
  fitPairBigramTable, fitPairJoinTable, fitPairTrigramTable, isLeftOutOfFit, pairKeys,
} from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/evaluation/corpus/writer-fit.ts";
import type { AlignedRoot } from "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/maintree/evaluation/corpus/writer-alignment-corpus.ts";

export const REPO = "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc";
export const ALIGNED = "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-c9d9cb62-515c9dc36c5649fc/e38ee8e2-5393-4d7a-a709-6aa69b2da766/scratchpad/measure/aligned.jsonl";

export const loadAligned = (path = ALIGNED): AlignedRoot[] =>
  readFileSync(path, "utf8").trimEnd().split("\n").map((line) => JSON.parse(line));

export type Arm = "base" | "rule3";
export const MIN_ROOTS = 3;

export interface Tables {
  bigram: Pick<FittedPairBigramTable, "pairs" | "follows">;
  trigram: Pick<FittedPairTrigramTable, "pairCount" | "histories" | "follows">;
  joins: Pick<FittedPairJoinTable, "windows">;
  /** One-sound pair keys the rule removed (empty for base). */
  dropped: Set<string>;
  /** Distinct fitted roots holding each one-sound pair key. */
  holders: Map<string, number>;
}

const isOneSoundKey = (key: string) => key.split(" ").length === 2;

/** Distinct fitted (not left-out) roots holding each one-sound pair key, keyed as the bigram table keys pairs. */
export function oneSoundHolders(roots: readonly AlignedRoot[]): Map<string, number> {
  const holders = new Map<string, number>();
  for (const root of roots) {
    if (isLeftOutOfFit(root)) continue;
    for (const key of new Set(pairKeys(root).filter(isOneSoundKey))) holders.set(key, (holders.get(key) ?? 0) + 1);
  }
  return holders;
}

/**
 * Remove `dropped` pair keys from fitted bigram and trigram tables, as if their
 * counts had never been made: the key leaves `pairs`, every bigram and trigram
 * count that names it (as history or next) goes, and the remaining ids are
 * renumbered in the same order (frequency order of the survivors is unchanged).
 */
export function withoutPairs(bigram: Tables["bigram"], trigram: Tables["trigram"], dropped: ReadonlySet<string>) {
  const keep = bigram.pairs.map((key, i) => i === ROOT_EDGE || !dropped.has(key));
  const remap = new Map<number, number>();
  bigram.pairs.forEach((_, i) => { if (keep[i]) remap.set(i, remap.size); });
  const filterFlat = (flat: readonly number[]) => {
    const out: number[] = [];
    for (let k = 0; k < flat.length; k += 2) if (remap.has(flat[k])) out.push(remap.get(flat[k])!, flat[k + 1]);
    return out;
  };
  const pairs = bigram.pairs.filter((_, i) => keep[i]);
  const follows = bigram.follows.filter((_, i) => keep[i]).map(filterFlat);
  const histories: number[] = [];
  const tfollows: number[][] = [];
  for (let h = 0; h < trigram.follows.length; h++) {
    const a = trigram.histories[2 * h], b = trigram.histories[2 * h + 1];
    if (!remap.has(a) || !remap.has(b)) continue;
    const next = filterFlat(trigram.follows[h]);
    if (!next.length) continue;
    histories.push(remap.get(a)!, remap.get(b)!);
    tfollows.push(next);
  }
  return { bigram: { pairs, follows }, trigram: { pairCount: pairs.length, histories, follows: tfollows } };
}

/** Fit one arm from training roots with today's fit code. */
export function fitArm(training: readonly AlignedRoot[], arm: Arm): Tables {
  const bigram = fitPairBigramTable(training);
  const trigram = fitPairTrigramTable(training, bigram.pairs);
  const joins = fitPairJoinTable(training);
  const holders = oneSoundHolders(training);
  if (arm === "base") return { bigram, trigram, joins, dropped: new Set(), holders };
  const dropped = new Set([...holders].filter(([, n]) => n < MIN_ROOTS).map(([key]) => key));
  return { ...withoutPairs(bigram, trigram, dropped), joins, dropped, holders };
}

// ---- writer config, mirrored from src/core/writers/language-adapters.ts with the tables injected

const SOURCE = { alignment: "experiment", alignedDigest: "experiment", cmu: "", phaseOne: "", codaAudit: "", roots: 0, leftOut: { rule: "", roots: 0 }, weighting: "" };

const oneSoundPairs = (table: FittedPairBigramTable): (readonly [string, string])[] =>
  table.pairs.filter((_, index) => index !== ROOT_EDGE).map((pair) => pair.split(" "))
    .filter((parts) => parts.length === 2).map(([letters, sound]) => [letters, sound] as const);

function misreadPairs(config: LanguageConfig, table: FittedPairBigramTable): MisreadPair[] {
  const constraints = config.writtenFormConstraints;
  const pairs = oneSoundPairs(table);
  const hard = (constraints?.hardLetters ?? []).flatMap(({ phoneme, letter, softBefore }) =>
    pairs.filter(([letters, sound]) => sound === phoneme && letters.endsWith(letter))
      .map(([letters]) => ({ letters, sound: phoneme, before: softBefore })));
  const soft = (constraints?.letterContexts ?? []).flatMap(({ phoneme, forms, hardBefore, atRootEnd }) =>
    forms.map((letters) => ({ letters, sound: phoneme, before: hardBefore, ...(atRootEnd ? { atEnd: true } : {}) })));
  return [...hard, ...soft];
}

export const fallbackUsed: string[] = [];
function fallbackForUnseenSounds(config: LanguageConfig, table: FittedPairBigramTable): Record<string, string> {
  const spelled = new Set(oneSoundPairs(table).map(([, sound]) => sound));
  const forms = optionalSetting(config, "fallbackSpellings");
  const fallback: Record<string, string> = {};
  for (const { sound } of config.phonemes) {
    if (spelled.has(sound) || fallback[sound]) continue;
    const form = readFallbackSpelling(forms, sound);
    if (!form) throw new Error(`Neither the fitted writer table nor fallbackSpellings spells /${sound}/.`);
    fallback[sound] = form;
  }
  return fallback;
}

export function writerConfig(tables: Pick<Tables, "bigram" | "trigram" | "joins">, config: LanguageConfig = englishConfig): FittedPairTrigramConfig {
  const table = { version: FITTED_PAIR_BIGRAM_TABLE_VERSION, source: SOURCE, ...tables.bigram } as FittedPairBigramTable;
  const trigrams = { version: FITTED_PAIR_TRIGRAM_TABLE_VERSION, source: SOURCE, ...tables.trigram } as FittedPairTrigramTable;
  const joins = { version: FITTED_PAIR_JOIN_TABLE_VERSION, source: SOURCE, ...tables.joins } as FittedPairJoinTable;
  return {
    table,
    fallback: fallbackForUnseenSounds(config, table),
    trigrams,
    misread: misreadPairs(config, table),
    joins: createJoinOdds(joins),
    oneLetterWords: config.writtenFormConstraints?.oneLetterWords
      ? new Map(config.writtenFormConstraints.oneLetterWords.map((rule) => [rule.phoneme, rule]))
      : undefined,
    initialSpellings: [
      { letters: "kh", sound: "k", avoid: ["ch"] },
      { letters: "pf", sound: "f" },
      { letters: "ph", sound: "f" },
    ],
  };
}

export const buildWriter = (tables: Pick<Tables, "bigram" | "trigram" | "joins">): Writer =>
  createFittedPairTrigramWriter(writerConfig(tables));

// ---- held-out targets from aligned records

const PHONEMES = new Map<string, Phoneme>();
for (const phoneme of englishConfig.phonemes) if (!PHONEMES.has(phoneme.sound)) PHONEMES.set(phoneme.sound, phoneme);

/** The writer input the real-word score builds for a root, rebuilt from its aligned sounds. */
export function syllablesOf(root: AlignedRoot): Syllable[] {
  const sounds = root.pairs.flatMap((pair) => pair.sounds);
  const count = Math.max(...sounds.map((s) => s.syllable)) + 1;
  const syllables: Syllable[] = Array.from({ length: count }, () => ({ onset: [], nucleus: [], coda: [] }));
  const order = { onset: 0, nucleus: 1, coda: 2 } as const;
  let last = -1;
  for (const s of sounds) {
    const pos = s.syllable * 3 + order[s.slot];
    if (pos < last) throw new Error(`${root.spelling}: sounds out of order`);
    last = pos;
    const phoneme = PHONEMES.get(s.sound);
    if (!phoneme) throw new Error(`${root.spelling}: unmapped /${s.sound}/`);
    syllables[s.syllable][s.slot].push(phoneme);
    if (s.stress === "primary") syllables[s.syllable].stress = "ˈ";
    else if (s.stress === "secondary") syllables[s.syllable].stress = "ˌ";
  }
  return syllables;
}

/** `keys`: every pair the writer used, one- and two-sound, keyed as the bigram table keys pairs. */
export interface Spelled { clean: string; keys: string[] }

/**
 * Spell bare root syllables like `createRootSpeller`, and return the one-sound
 * pair keys the writer used (letters, then sound, the root's last sound under
 * its end key), read from the base spelling's cells.
 */
export function spellRoot(writer: Writer, root: Syllable[], rand: RNG): Spelled {
  const syllables = root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
  const result = writeRoot(writer, { syllables, rand });
  const snap = result.spelling.snapshot();
  const clean = result.written.clean.toLowerCase();
  // group consecutive cells by owning unit; a unit = one pair
  const letters = new Map<number, string>();
  for (const cell of snap.cells) {
    if (!cell.text) continue;
    const owners = cell.origin.kind === "rewrite" ? cell.origin.sourceUnitIds : [cell.origin.unitId];
    if (owners.length !== 1) continue;
    letters.set(owners[0], (letters.get(owners[0]) ?? "") + cell.text);
  }
  const phoneCount = snap.phones.length;
  const stressed = syllables.map((s) => s.stress === "ˈ" || s.stress === "ˌ");
  // a unit with letters starts a pair; units after it with no letters are the pair's later sounds
  const groups: { text: string; phones: number[] }[] = [];
  for (const unit of [...snap.units].sort((a, b) => a.phoneIds[0] - b.phoneIds[0])) {
    const text = letters.get(unit.id);
    if (text) groups.push({ text: text.toLowerCase(), phones: [...unit.phoneIds] });
    else if (groups.length) groups.at(-1)!.phones.push(...unit.phoneIds);
  }
  const keys = groups.map(({ text, phones }) => [text, ...phones.map((id) => {
    const phone = snap.phones[id];
    return id === phoneCount - 1 ? `${phone.soundAtSpelling}${stressed[phone.syllableIndex] ? "+" : "-"}$` : phone.soundAtSpelling;
  })].join(" "));
  return { clean, keys };
}

// ---- respelling for reports (no IPA)
const MAP: [string, string][] = [["tʃ", "ch"], ["dʒ", "j"], ["i:", "ee"], ["eɪ", "ay"], ["aɪ", "eye"], ["əʊ", "oh"], ["aʊ", "ow"], ["ɔɪ", "oy"], ["ɛə", "air"], ["ɪə", "eer"], ["ʊə", "oor"],
  ["ʰ", ""], ["ː", ""], ["θ", "th"], ["ð", "th"], ["ʃ", "sh"], ["ʒ", "zh"], ["ŋ", "ng"], ["j", "y"], ["æ", "a"], ["ɛ", "e"], ["ɪ", "i"], ["ʌ", "u"], ["ʊ", "uu"], ["ɑ", "ah"], ["ɔ", "aw"], ["ɚ", "ur"], ["ɜ", "ur"], ["ə", "uh"], ["u", "oo"], ["ɹ", "r"], ["ɾ", "t"], ["ʔ", ""], ["ɫ", "l"]];
export function respell(ipa: string): string {
  const body = ipa.replace(/^\/|\/$/g, "").replace(/([ˈˌ.])/g, ".$1").replace(/^\./, "");
  return body.split(".").filter(Boolean).map((sy) => {
    const stressed = sy.includes("ˈ");
    let t = sy.replace(/[ˈˌ]/g, ""), out = "";
    while (t.length) { const hit = MAP.find(([k]) => t.startsWith(k)); if (hit) { out += hit[1]; t = t.slice(hit[0].length); } else { out += t[0]; t = t.slice(1); } }
    return stressed ? out.toUpperCase() : out;
  }).join("-");
}
/** Respell writer syllables (Phoneme objects with stress marks). */
export const respellSyllables = (syllables: readonly Syllable[]) =>
  respell(syllables.map((s) => `${s.stress === "ˈ" ? "ˈ" : ""}${[...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound).join("")}`).join("."));
