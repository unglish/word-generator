/** How the fitted writer spells English sounds, root by root and in whole words. */
import { beforeAll, describe, expect, it } from "vitest";
import type { FittedSpellingConfig } from "../../config/language.js";
import { createGenerator, createSeededRng, englishConfig } from "../../index.js";
import { readSounds } from "../../test-support/sounds.js";
import type { Word } from "../../types.js";
import { memo } from "../../utils/memo.js";
import { createWriter } from "./create-writer.js";
import { createMisreads } from "./misreads.js";
import { phonesOf } from "./writer.js";

const { bigrams, trigrams, joins } = englishConfig.spelling.fittedSpellings;
const withSpelling = (rules: Partial<FittedSpellingConfig>) => ({ ...englishConfig, spelling: { ...englishConfig.spelling, ...rules } });
const generator = createGenerator(englishConfig);

const NO_CHANGE: Partial<FittedSpellingConfig> = {};
const writerFor = memo((rules: Partial<FittedSpellingConfig>) => createWriter(withSpelling(rules)));

interface Draws { draws?: number; prefixed?: boolean; rules?: Partial<FittedSpellingConfig> }

/** The spellings of "kə.ˈmɪt" from this many seeds, as `c|o|mm|i|t`. */
function* spellings(sounds: string, { draws = 2_000, prefixed = false, rules = NO_CHANGE }: Draws = {}): Generator<string> {
  const writer = writerFor(rules);
  const syllables = readSounds(englishConfig, sounds);
  for (let seed = 0; seed < draws; seed++) {
    yield writer?.write({ syllables, rand: createSeededRng(seed), trace: undefined, prefixed, suffixed: false, onTarget: true }).join("|") ?? "";
  }
}
/** The first spelling that matches, where a pattern can look at the letter groups or at the word they make. */
const findSpelling = (spelled: Iterable<string>, pattern: RegExp) =>
  Iterator.from(spelled).find((form) => pattern.test(form) || pattern.test(form.replaceAll("|", "")));

const NO_MISREADINGS = { misreadings: [] };
const NO_JOINS = { fittedSpellings: { bigrams, trigrams, joins: { ...joins, windows: {} } } };

describe("English spelling", () => {
  it.each<[sounds: string, never: RegExp, without: Partial<FittedSpellingConfig>]>([
    ["ˈθɛn.kɪt", /c[eiy]/, NO_MISREADINGS],
    ["ˈsɑt", /c[aou]/, NO_MISREADINGS],
    ["ˈtɛk", /ch$/, NO_MISREADINGS],
    ["ˈsɚ.dʒən", /(?<!d)g[aou]/, NO_MISREADINGS],
    ["rɪ.ˈʒən", /g[aou]/, NO_MISREADINGS],
    ["ˈkwu", /uu/, NO_MISREADINGS],
    ["ˈskjut", /uu/, NO_MISREADINGS],
    ["ˈkjut", /qu/, NO_MISREADINGS],
    ["ˈtjub", /^tub$/, NO_MISREADINGS],
    // A y for "YOO" and "YUR" only opens a syllable after a vowel: no "nyute" or "banyur".
    ["ˈnjut", /^[^|]+\|y/, NO_MISREADINGS],
    ["ˈkjɚ", /^[^|]+\|y/, NO_MISREADINGS],
    ["ˈbæn.ju", /^b\|[^|]+\|[^|]+\|y/, NO_MISREADINGS],
    ["ˈbæn.jɚ", /^b\|[^|]+\|[^|]+\|y/, NO_MISREADINGS],
    // An x for "k", "g" or "ksh" where English never reads it so: extudes, exeptance, dexon, tenxth and dexen.
    ["ɛk.ˈtud", /x/, NO_MISREADINGS],
    ["ɛ.ˈgɛpt", /x/, NO_MISREADINGS],
    ["ˈɛ.kɪk", /x/, NO_MISREADINGS],
    ["ˈtɛŋkθ", /x/, NO_MISREADINGS],
    ["ˈdɛk.ʃən", /x\|[^i]/, NO_MISREADINGS],
    ["ˈzʌmp", /^x/, NO_MISREADINGS],
    // "uh-l" as le after r: darthrleding.
    ["ˈfəʊ.grəld", /rle/, NO_JOINS],
    ["ˈfəʊ.trəld", /rle/, NO_JOINS],
    ["ˈfəʊ.rəld", /rle/, NO_JOINS],
  ])("never writes /%s/ with %s, which it would without the rule", (sounds, never, without) => {
    expect(findSpelling(spellings(sounds), never)).toBeUndefined();
    expect(findSpelling(spellings(sounds, { rules: without }), never)).toBeDefined();
  });

  it.each<[sounds: string, never: RegExp]>([
    ["ˈhɑ.ləl", /([^aeiou])\1\1/],
    ["ˈju.mi:", /(?<!o)umm/],
    ["ˈteɪks", /ax/],
    ["ˈkju", /quu/],
    ["ˈæk.jɚ.ət", /^[^|]+\|[^|]+\|c/],
  ])("never writes /%s/ with %s", (sounds, never) => {
    expect(findSpelling(spellings(sounds), never)).toBeUndefined();
  });

  it.each<[sounds: string, spelling: RegExp]>([
    ["ˈkju", /^queue$/],
    ["ˈlɪ.kɚ", /qu/],
    ["ˈkwɪk", /^quick$/],
    ["ˈtjub", /^tube$/],
    ["ˈfjur", /^fur$/],
    ["ˈæk.jɚ.ət", /^[^|]+\|cc\|u/],
    ["ˈjuθ", /^y/],
    ["ˈjɚθ", /^y/],
    ["ˈbeɪ.ju", /^b\|[^|]+\|y/],
    ["ˈbeɪ.jɚ", /^b\|[^|]+\|y/],
    ["ˈkæn.jən", /ny/],
    ["ˈbæk.jɑrd", /ckyard$/],
    ["ɪk.ˈsi:d", /^exceed$/],
    ["ˈæŋk.ʃəs", /^anxious$/],
    ["ɪg.ˈzɪ.bɪt", /^exhibit$/],
    ["ˈsɛk.ʃu.əl", /x/],
    ["rɪ.ˈʒi:m", /^regime$/],
    ["ˈfəʊ.bəld", /bled$/],
    ["ˈfəʊ.gəld", /gled$/],
    ["ˈfəʊ.təld", /tled$/],
    ["ˈkɜt", /^[^|]+\|e\|/],
  ])("can write /%s/ with %s", (sounds, spelling) => {
    expect(findSpelling(spellings(sounds), spelling)).toBeDefined();
  });

  it("starts a root with x for \"z\" only before e or y, and never after a prefix", () => {
    const startsWithX = (options: Draws = {}) => new Set([...spellings("ˈzɛn", options)].filter((form) => form.startsWith("x")).map((form) => form.slice(0, 3)));
    expect(startsWithX()).toEqual(new Set(["x|e"]));
    // xenon starts this way, but overxenon would read as "oh-ver-KSEN-on".
    expect(startsWithX({ prefixed: true })).toEqual(new Set());
    expect(startsWithX({ prefixed: true, rules: { wordStartOnly: [] } })).toEqual(new Set(["x|e"]));
  });

  it("keeps a word-start spelling from a root of one sound after a prefix", () => {
    const rules = { wordStartOnly: [{ letters: "ay", sound: "eɪ" }] };
    expect([...spellings("ˈeɪ", { draws: 200, rules })]).toContain("ay");
    expect([...spellings("ˈeɪ", { draws: 200, rules, prefixed: true })]).not.toContain("ay");
  });

  it("spells every sound of the inventory, and refuses one it has no letters for", () => {
    for (const { sound } of englishConfig.phonology.phonemes) expect([...spellings(`ˈ${sound}`, { draws: 1 })], sound).not.toEqual([""]);
    expect(() => createWriter(withSpelling({ fallbackSpellings: {} }))).toThrow("Neither fittedSpellings nor fallbackSpellings spells /ɜ/");
  });

  it("gives each sound of a root one letter group, and the same letters traced or not", () => {
    for (let seed = 0; seed < 300; seed++) {
      const { trace, written, lexical } = generator.generateWord({ seed, trace: true, morphology: false });
      const root = lexical?.root ?? [];
      expect(generator.generateWord({ seed, morphology: false }).written, `seed ${seed}`).toEqual(written);
      expect(trace?.graphemeSelections.map(({ emitted }) => emitted).join("")).toBe(written.clean);
      expect(trace?.graphemeSelections.map(({ position, syllableIndex }) => ({ position, syllableIndex })))
        .toEqual(phonesOf(root).map(({ position, syllableIndex }) => ({ position, syllableIndex })));
      expect(written.hyphenated.split("&shy;")).toHaveLength(root.length);
      expect(written.hyphenated.replaceAll("&shy;", "")).toBe(written.clean);
    }
  });
});

describe("rare first spellings", () => {
  // Shares of dictionary roots by length: "ph" starts long ones, "gn" short ones.
  it.each([
    ["ph", "f", 1, 7 / 222],
    ["kh", "k", 1, 1 / 290],
    ["kh", "k", 2, 2 / 1719],
    ["gn", "n", 2, 3 / 444],
  ] as const)("hold %s for a starting /%s/ to its share of roots of %i syllables", (letters, sound, syllableCount, most) => {
    const alone = new Set(bigrams.pairs.filter((pair) => pair.endsWith(` ${sound}`)).map((pair) => pair.split(" ")[0]));
    const shares = Array.from({ length: 1_500 }, (_, seed) =>
      generator.generateWord({ seed, syllableCount, morphology: false, trace: true }).trace?.graphemeSelections[0])
      .flatMap((first) => {
        const weights = first?.phoneme === sound ? first.weights.filter(([form]) => alone.has(form)) : [];
        const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
        return weights.length ? [(weights.find(([form]) => form === letters)?.[1] ?? 0) / total] : [];
      });
    expect(shares.length).toBeGreaterThan(20);
    expect(Math.max(...shares)).toBeLessThanOrEqual(most + 1e-9);
  });

  it.each([
    [124, "ph", "foy", "fɔɪ"],
    [14740, "kh", "ked", "kʰɛd"],
    [4226, "ph", "faw", "fɔ"],
  ])("give way at seed %i, where no dictionary root has %s before that vowel", (seed, letters, clean, pronunciation) => {
    const options = { seed, syllableCount: 1, morphology: false };
    expect(generator.generateWord(options)).toMatchObject({ written: { clean }, pronunciation });
    const uncapped = createGenerator(withSpelling({ initialSpellings: [] })).generateWord(options);
    expect(uncapped.written.clean.startsWith(letters)).toBe(true);
  });
});

describe("letter runs", () => {
  const { afterPair } = createMisreads([], bigrams);
  const pair = (entry: string) => {
    const [letters, ...sounds] = entry.split(" ");
    return { place: 0, letters, lastLetter: letters.slice(-1), key: sounds.join(" "), width: sounds.length };
  };

  it("are never barred where a dictionary root has them", () => {
    const barred = bigrams.pairs.flatMap((before, i) => bigrams.follows[i].filter((_, k) => k % 2 === 0)
      .map((next) => bigrams.pairs[next]).filter((next) => before && next && afterPair(pair(before))(pair(next))));
    expect(barred).toEqual([]);
  });

  it.each([
    // sequoia writes oi before a. No root writes it before o.
    ["oi ɔɪ", "a ə", false], ["oi ɔɪ", "o ə", true], ["oi ɔɪ", "au ɔ", true],
    // tutti and controller double after a long vowel. No root writes yummy for "YOO-mee" or tax for "tayks".
    ["u u", "tt t", false], ["u u", "mm m", true], ["o əʊ", "ll l", false], ["a eɪ", "x k s", true],
    ["ll l", "l l", true], ["l l", "ll l", true], ["l l", "l l", false],
  ])("after %s and before %s are barred: %s", (before, next, barred) => {
    expect(afterPair(pair(before))(pair(next))).toBe(barred);
  });
});

describe("whole words, suffixes included", () => {
  interface Site { letters: string; sound: string; next: string; atRootEnd: boolean; word: string }
  const partOf = (word: Word, role: string) => word.trace?.morphology?.parts?.find((part) => part.role === role)?.text;

  /**
   * Each group of the root that spells one sound, with the letter after it once the suffix is on. Leaves out
   * a group that the suffix respelled. The last sound counts as the whole word has it: the c of criticism is an "s".
   */
  function sitesOf(word: Word): Site[] {
    const { trace, lexical, written: { clean } } = word;
    const groups = trace?.graphemeSelections ?? [];
    const rootText = partOf(word, "root") ?? clean;
    const attached = rootText + (partOf(word, "suffix") ?? "");
    const heard = phonesOf(lexical?.syllables.slice(lexical.rootSyllableStart) ?? []);
    let end = 0;
    return groups.flatMap(({ emitted: letters, phoneme }, i) => {
      const start = end;
      end += letters.length;
      const spellsTwo = groups[i + 1]?.emitted === "";
      if (!letters || spellsTwo || attached.slice(start, end) !== letters) return [];
      const atRootEnd = end === rootText.length;
      return [{ letters, sound: atRootEnd ? heard[i].sound : phoneme, next: attached.slice(end, end + 1), atRootEnd, word: clean }];
    });
  }

  const misreads = ({ letters, sound, next, atRootEnd }: Site): boolean => (sound === "k" && letters.endsWith("c") && /[eiy]/.test(next))
    || (sound === "k" && letters === "ch" && (atRootEnd || /[eiy]/.test(next)))
    || (sound === "s" && /^s?c$/.test(letters) && /[aou]/.test(next))
    || (/[dʒ]/.test(sound) && /^g+$/.test(letters) && !/[eiy]/.test(next))
    || (sound === "w" && /^q?u$/.test(letters) && next === "u");

  const draw = (config: typeof englishConfig, count: number) => {
    const { generateWord } = createGenerator(config);
    return Array.from({ length: count }, (_, seed) => generateWord({ seed: 504_000 + seed, trace: true }));
  };
  let words: Word[];
  let sites: Site[];
  beforeAll(() => {
    words = draw(englishConfig, 3_000);
    sites = words.flatMap(sitesOf);
  });

  it("write no c, ch, g or u that the next letter or the root's end misreads", () => {
    expect(sites.filter(misreads)).toEqual([]);
    expect(draw(withSpelling(NO_MISREADINGS), 300).flatMap(sitesOf).filter(misreads)).not.toEqual([]);
  });

  it.each<[string, (site: Site) => boolean]>([
    ["/k/ at the root's end", ({ sound, atRootEnd, letters }) => sound === "k" && atRootEnd && letters !== "ch"],
    ["/k/ before e, i or y", ({ sound, next, letters }) => sound === "k" && /[eiy]/.test(next) && letters !== "ch"],
    ["ch for /k/ before a, o, u, r or l", ({ sound, next, letters }) => sound === "k" && letters === "ch" && /[aourl]/.test(next)],
    ["/dʒ/ before a letter but e, i or y", ({ sound, next }) => sound === "dʒ" && /[^eiy]/.test(next)],
    ["g for /dʒ/ before e, i or y", ({ sound, next, letters }) => sound === "dʒ" && letters === "g" && /[eiy]/.test(next)],
    ["/ʒ/ before a letter but e, i or y", ({ sound, next }) => sound === "ʒ" && /[^eiy]/.test(next)],
  ])("still write %s", (_, found) => {
    expect(sites.some(found)).toBe(true);
  });

  it("keep a word-start spelling out of roots behind a prefix", () => {
    const templateWeights = { bare: 0, suffixed: 0, prefixed: 1, both: 0 };
    const { generateWord } = createGenerator({
      ...withSpelling({ wordStartOnly: [{ letters: "c", sound: "k" }] }),
      morphology: { suffixes: [], prefixes: englishConfig.morphology?.prefixes ?? [], templateWeights },
    });
    const hardStarts = (morphology: boolean) => Array.from({ length: 300 }, (_, seed) => generateWord({ seed, trace: true, morphology }).trace?.graphemeSelections[0])
      .flatMap((first) => first?.phoneme === "k" ? [first.emitted] : []);
    expect(hardStarts(true)).not.toEqual([]);
    expect(hardStarts(true)).not.toContain("c");
    expect(hardStarts(false)).toContain("c");
  });

  it("respell a root's final c for /k/ before a suffix in e, i or y", () => {
    const joined = words.filter((word) => {
      const last = word.trace?.graphemeSelections.at(-1);
      return last?.emitted === "c" && last.phoneme === "k" && /^[eiy]/.test(partOf(word, "suffix") ?? "");
    });
    // It stays c only where the suffix makes it an "s" sound, as in publicity.
    expect(joined.map((word) => partOf(word, "root")?.slice(-1))).toContain("k");
  });
});

describe("the bundled spelling counts", () => {
  const steps = (rows: readonly (readonly number[])[], lastOf: (row: number) => number) => {
    const counts = new Map<string, number>();
    rows.forEach((followers, row) => followers.forEach((next, k) => {
      const step = `${lastOf(row)} ${next}`;
      if (k % 2 === 0) counts.set(step, (counts.get(step) ?? 0) + followers[k + 1]);
    }));
    return counts;
  };

  it("lead to every pair they list, and count no step more often after two pairs than after one", () => {
    const afterOne = steps(bigrams.follows, (row) => row);
    const reached = new Set([...afterOne.keys()].map((step) => step.split(" ")[1]));
    expect(bigrams.pairs.filter((pair, i) => pair && !reached.has(`${i}`))).toEqual([]);
    const afterTwo = [...steps(trigrams.follows, (row) => trigrams.histories[2 * row + 1])];
    expect(afterTwo.filter(([step, count]) => count > (afterOne.get(step) ?? 0))).toEqual([]);
  });

  it("compare one pair with two only for sounds that two or more roots join", () => {
    expect(Object.keys(joins.windows)).toEqual(expect.arrayContaining(["k s", "ə l"]));
    // Only the t of repertoire spells "tw".
    expect(joins.windows).not.toHaveProperty("t w");
    const contexts = Object.values(joins.windows).flatMap((window) => Object.entries(window));
    expect(contexts.filter(([context, counts]) => counts.length !== 2 || !/^\S+ (\$|[VC] \S+)$/.test(context))).toEqual([]);
  });
});
