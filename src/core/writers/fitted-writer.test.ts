/** The fitted writer on small hand-made dictionaries, where every chance can be worked out from the roots. */
import { describe, expect, it } from "vitest";
import type { FittedSpellingConfig } from "../../config/language.js";
import { createSeededRng, englishConfig } from "../../index.js";
import { readSounds } from "../../test-support/sounds.js";
import type { WordTrace } from "../trace.js";
import { createFittedWriter } from "./fitted-writer.js";
import { createInitialSpelling } from "./initial-spelling.js";
import { createJoinOdds } from "./join-odds.js";

const english = englishConfig.spelling.fittedSpellings;

/** A root as its pairs: letters, then the one or two sounds they spell. The last sound carries its stress and the end. */
type Root = readonly string[];
interface Toy extends Partial<FittedSpellingConfig> {
  readonly roots: readonly Root[];
  /** Counts of one pair against two for the same two sounds. */
  readonly windows?: Readonly<Record<string, Readonly<Record<string, readonly number[]>>>>;
}

/** How often each step follows each history, where a history is this many pairs. */
function tally(chains: readonly (readonly number[])[], size: number): Map<string, readonly number[]> {
  const steps = chains.flatMap((chain) => chain.slice(size).map((next, k) => ({ history: chain.slice(k, k + size).join(" "), next })));
  return new Map([...Map.groupBy(steps, ({ history }) => history)].map(([history, followers]) =>
    [history, [...Map.groupBy(followers, ({ next }) => next)].flatMap(([next, times]) => [next, times.length])]));
}

function toyConfig({ roots, windows = {}, ...rules }: Toy): FittedSpellingConfig {
  const pairs = ["", ...new Set(roots.flat())];
  const chains = roots.map((root) => [0, ...root.map((pair) => pairs.indexOf(pair)), 0]);
  const [bigram, trigram] = [tally(chains, 1), tally(chains, 2)];
  return {
    fittedSpellings: {
      bigrams: { ...english.bigrams, pairs, follows: pairs.map((_, pair) => bigram.get(`${pair}`) ?? []) },
      trigrams: {
        ...english.trigrams, pairCount: pairs.length,
        histories: [...trigram.keys()].flatMap((history) => history.split(" ").map(Number)), follows: [...trigram.values()],
      },
      joins: { ...english.joins, windows },
    },
    ...rules,
  };
}

/** Spell "b.æ.ˈk" and trace each choice. */
function createSpeller(toy: Toy) {
  const writer = createFittedWriter(toyConfig(toy), Object.keys(toy.fallbackSpellings ?? {}));
  return (sounds: string, seed = 0) => {
    const trace: WordTrace = { syllableCount: 0, targetPhonemeCount: 0, syllablePlans: [], structural: [], stages: [], graphemeSelections: [], repairs: [] };
    const letters = writer.write({ syllables: readSounds(englishConfig, sounds), rand: createSeededRng(seed), trace, prefixed: false, suffixed: true, onTarget: true });
    return { letters: letters.join("|"), choices: trace.graphemeSelections };
  };
}

/** The letter groups for one sound of a root, with their chances. */
function chancesOf(toy: Toy, sounds: string, sound = "k"): Record<string, number> {
  return Object.fromEntries(createSpeller(toy)(sounds).choices.find(({ phoneme }) => phoneme === sound)?.weights ?? []);
}

/**
 * The model in full, straight from the roots: try every spelling, and give each step
 * its share after every history, from the last letter up to the last two pairs,
 * each smoothed over the one before it (Witten and Bell).
 */
function createModel({ roots, fallbackSpellings = {} }: Toy, isMisread: (pair: string, next: string) => boolean) {
  const lettersOf = (pairs: Root) => `^${pairs.map((pair) => pair.split(" ")[0]).join("")}`;
  const historiesOf = (before: Root) => {
    const [last = "", previous = ""] = before.toReversed();
    const narrow = before.length ? [`${lettersOf(before.slice(0, -1)).slice(-1)} ${last}`, `${previous}, ${last}`] : [];
    return [lettersOf(before).slice(-1), lettersOf(before).slice(-2), last, ...narrow].map((history, level) => `${level}: ${history}`);
  };
  const steps = roots.flatMap((root) => [...root, ""].map((next, k) => ({ next, histories: historiesOf(root.slice(0, k)) })));
  const pairs = [...new Set([...roots.flat(), ...Object.entries(fallbackSpellings).map(([sound, letters]) => `${letters} ${sound}`)])];

  function chance(next: string, before: Root): number {
    const share = Math.max(1, steps.filter((step) => step.next === next).length) / steps.length;
    return historiesOf(before).reduce((broader, history) => {
      const seen = steps.filter(({ histories }) => histories.includes(history)).map((step) => step.next);
      const types = new Set(seen).size;
      return seen.length ? (seen.filter((pair) => pair === next).length + types * broader) / (seen.length + types) : broader;
    }, share);
  }
  const spelling = (key: string) => pairs.filter((pair) => pair.slice(pair.indexOf(" ") + 1) === key);
  function spellingsOf(sounds: readonly string[], end: string): Root[] {
    if (!sounds.length) return [[]];
    const [first, second] = sounds;
    const keys = sounds.length === 1 ? [first + end, first + (end === "+$" ? "-$" : "+$"), first] : [first];
    const singles = keys.map(spelling).find((found) => found.length) ?? [];
    const joined = second ? spelling(`${first} ${second}${sounds.length === 2 ? end : ""}`) : [];
    return [singles, joined].flatMap((options, i) => options.flatMap((pair) =>
      spellingsOf(sounds.slice(i + 1), end).filter(([next]) => !next || !isMisread(pair, next)).map((rest) => [pair, ...rest])));
  }

  /** The chance of each spelling of a root, as `c|s|t`. A pair of two sounds leaves the second empty. */
  return (sounds: readonly string[], end: string): Map<string, number> => {
    const weighed = spellingsOf(sounds, end).map((root) => ({
      letters: root.map((pair) => pair.replace(/ \S+ \S+$/, "|").replace(/ \S+$/, "")).join("|"),
      weight: [...root, ""].reduce((product, next, k) => product * chance(next, root.slice(0, k)), 1),
    }));
    const total = weighed.reduce((sum, { weight }) => sum + weight, 0);
    return new Map(weighed.map(({ letters, weight }) => [letters, weight / total]));
  };
}

describe("the chain of pairs", () => {
  // `o ɑ` and `oa ɑ` tie. Two pairs that end in "s" come before the same pair, so their counts add up under one
  // letter. `ck k+$` only ends roots, and only the fallback spells /ɛ/, so no root says what follows it.
  const toy: Toy = {
    roots: [
      ["b b", "o ɑ", "s s", "b b", "oa ɑ", "ck k+$"], ["b b", "oa ɑ", "ss s", "b b", "oa ɑ", "ck k+$"],
      ["ss s", "b b", "o ɑ", "s s-$"], ["s s", "o ɑ", "x k s", "o ɑ+$"], ["s s", "oa ɑ", "b b", "o ɑ", "x k s+$"],
      ["k k", "oa ɑ", "b b", "o ɑ+$"], ["b b", "o ɑ", "ss s", "oa ɑ+$"], ["s s", "o ɑ", "ck k", "b b", "o ɑ-$"],
    ],
    fallbackSpellings: { ɛ: "e" },
    misreadings: [{ sound: "s", forms: ["s"], before: ["oa"] }],
  };
  const spell = createSpeller(toy);
  const model = createModel(toy, (pair, next) => pair === "s s" && next.startsWith("oa"));

  it("gives every spelling of a root the chance that a count of every possible spelling gives it", () => {
    const sounds = ["b", "s", "k", "ɑ", "ɛ"];
    const isVowel = (sound: string) => "ɑɛ".includes(sound);
    const grow = (roots: readonly (readonly string[])[]) => roots.flatMap((root) => sounds
      .filter((sound) => sound !== root.at(-1) && !(isVowel(sound) && isVowel(root.at(-1) ?? "b"))).map((sound) => [...root, sound]));
    const [two, three, four] = [2, 3, 4].map((length) => Array.from({ length }).reduce<readonly (readonly string[])[]>(grow, [[]]));
    const found = new Set<string>();
    for (const root of [...two, ...three, ...four]) {
      for (const [stress, end] of [["ˈ", "+$"], ["", "-$"]]) {
        const chances = model(root, end);
        for (let seed = 0; seed < 3; seed++) {
          const { letters, choices } = spell([...root.slice(0, -1), stress + root.at(-1)].join("."), seed);
          const drawn = choices.filter(({ emitted }) => emitted).map(({ emitted, weights }) => weights.find(([form]) => form === emitted)?.[1] ?? 0);
          expect(drawn.reduce((product, chance) => product * chance, 1), `${root.join(" ")}: ${letters}`).toBeCloseTo(chances.get(letters) ?? 0, 12);
          found.add(`${root.join(" ")}: ${letters}`);
        }
      }
    }
    expect(found.size).toBeGreaterThan(500);
  });

  it("draws the spellings as often as their chances say", () => {
    const draws = 20_000;
    const drawn = Map.groupBy(Array.from({ length: draws }, (_, seed) => spell("s.ɑ.k.ˈs", seed).letters), (letters) => letters);
    const chances = model(["s", "ɑ", "k", "s"], "+$");
    expect([...drawn.keys()].filter((letters) => !chances.has(letters))).toEqual([]);
    for (const [letters, chance] of chances) {
      const error = Math.abs((drawn.get(letters)?.length ?? 0) / draws - chance);
      expect(error, letters).toBeLessThanOrEqual(5 * Math.sqrt(chance * (1 - chance) / draws));
    }
  });
});

describe("a root's last sound", () => {
  const stressed = ["b b", "a æ", "ck k+$"];
  const unstressed = ["b b", "a æ", "c k-$"];
  const inside = ["b b", "a æ", "k k", "b b+$"];
  it.each<[string, readonly Root[], string, Record<string, number>]>([
    ["its own key where stressed", [stressed, unstressed, inside], "b.æ.ˈk", { ck: 1 }],
    ["its own key where unstressed", [stressed, unstressed, inside], "b.æ.k", { c: 1 }],
    ["the other stress's key before the plain one", [stressed, inside], "b.æ.k", { ck: 1 }],
    ["the plain key where no root ends in it", [inside], "b.æ.ˈk", { k: 1 }],
    ["the plain key inside a root", [stressed, unstressed, inside], "b.æ.k.ˈb", { k: 1 }],
    ["the fallback where no root has it", [["b b", "a æ", "b b+$"]], "b.æ.ˈk", { q: 1 }],
    ["no joined pair that is only known inside roots", [["a æ", "x k s", "b b+$"], ["a æ", "c k", "s s+$"]], "æ.k.ˈs", { c: 1 }],
  ])("is spelled by %s", (_, roots, sounds, chances) => {
    const known = roots.some((root) => root.some((pair) => / k\b/.test(pair)));
    expect(chancesOf({ roots, fallbackSpellings: known ? {} : { k: "q" } }, sounds)).toEqual(chances);
  });
});

describe("one pair against two", () => {
  const roots = [
    ["ea æ", "x k s", "t t+$"], ["ea æ", "c k", "s s", "t t+$"], ["ea æ", "k k", "s s", "t t+$"],
    ["n n", "ea æ", "x k s+$"], ["n n", "ea æ", "c k", "s s+$"], ["x k s", "a æ+$"], ["k k", "s s", "a æ+$"],
  ];
  const windows = { "k s": { "a C t": [1, 30], "a $": [30, 1], "^ V æ": [2, 9] } };
  // The letter is the last one written, the "a" of "ea", and not the sound before.
  it.each([
    ["æ.k.s.ˈt", "a", { sound: "t", vowel: false }],
    ["n.æ.k.ˈs", "a", undefined],
    ["k.s.ˈæ", "^", { sound: "æ", vowel: true }],
  ] as const)("takes the share of x in %s from the join counts", (sounds, letter, after) => {
    const chain = chancesOf({ roots }, sounds);
    const joined = chancesOf({ roots, windows }, sounds);
    const odds = createJoinOdds({ ...english.joins, windows }).get("k s");
    expect(chain.x).toBeGreaterThan(0);
    expect(joined.x).toBeCloseTo(odds?.(letter, after, chain.x) ?? 0, 12);
    expect(Math.abs(joined.x - chain.x)).toBeGreaterThan(0.01);
    // The spellings of one sound share the rest as the chain has them.
    expect(joined.k * chain.c).toBeCloseTo(joined.c * chain.k, 12);
  });

  it("leaves roots that no pair can join as they were", () => {
    expect(chancesOf({ roots, windows }, "k.ˈæ")).toEqual(chancesOf({ roots }, "k.ˈæ"));
  });
});

describe("letters that misread", () => {
  const hardC = { sound: "k", forms: { endingIn: "c" }, before: ["e"] };
  const finalCh = { sound: "k", forms: ["ch"], atRootEnd: true };
  const aBeforeK = { sound: "æ", forms: ["a"], before: ["k"] };
  const keg = { roots: [["c k", "a æ"], ["c k", "a æ"], ["c k", "e ɛ"], ["k k", "e ɛ"]] };
  const back = { roots: [["b b", "a æ", "ch k+$"], ["b b", "a æ", "k k+$"], ["ch k", "a æ", "b b+$"], ["k k", "a æ", "b b+$"]] };
  const backInside = { roots: [["b b", "a æ", "ch k", "b b+$"], ["b b", "a æ", "k k", "b b+$"]] };
  const only = (...endings: string[]) => ({ roots: endings.map((ending) => ["b b", "a æ", ending]) });

  it.each<[string, Toy, string, Record<string, number>]>([
    ["leave the other spelling", { ...keg, misreadings: [hardC] }, "k.ˈɛ", { c: 0, k: 1 }],
    ["change nothing where they read right", { ...keg, misreadings: [hardC] }, "k.ˈæ", chancesOf(keg, "k.ˈæ")],
    ["never end a stressed root", { ...back, misreadings: [finalCh] }, "b.æ.ˈk", { ch: 0, k: 1 }],
    ["never end an unstressed root", { ...back, misreadings: [finalCh] }, "b.æ.k", { ch: 0, k: 1 }],
    ["never end a root as a plain key", { ...backInside, misreadings: [finalCh] }, "b.æ.ˈk", { ch: 0, k: 1 }],
    ["may start a root that they cannot end", { ...back, misreadings: [finalCh] }, "k.æ.ˈb", chancesOf(back, "k.æ.ˈb")],
    ["end a root that has no other spelling", { ...only("ch k+$"), misreadings: [finalCh] }, "b.æ.ˈk", { ch: 1 }],
    ["end a root whose other spelling misreads too", { ...only("ch k+$", "k k+$"), misreadings: [aBeforeK, finalCh] }, "b.æ.ˈk", { ch: 1, k: 0 }],
  ])("%s", (_, toy, sounds, chances) => {
    expect(chancesOf(toy, sounds)).toEqual(chances);
  });

  it("are matched against the whole start of the next spelling", () => {
    const spell = createSpeller({
      roots: [["b b", "ou aʊ", "e ə+$"], ["b b", "ou aʊ", "ea ə+$"], ["b b", "ow aʊ", "ea ə+$"]],
      misreadings: [{ sound: "aʊ", forms: ["ou"], before: ["ea"] }],
    });
    const spellings = Array.from({ length: 60 }, (_, seed) => spell("b.aʊ.ˈə", seed).letters);
    expect(spellings).toEqual(expect.arrayContaining(["b|ou|e", "b|ow|ea"]));
    expect(spellings).not.toContain("b|ou|ea");
  });

  it("include a doubled letter after a long vowel, unless a root has it", () => {
    const roots = [["t t", "u u", "t t", "i i:+$"], ["b b", "o ɑ", "tt t", "i i:+$"]];
    expect(chancesOf({ roots }, "b.u.t.ˈi:", "t").tt).toBe(0);
    expect(chancesOf({ roots: [...roots, ["t t", "u u", "tt t", "i i:+$"]] }, "b.u.t.ˈi:", "t").tt).toBeGreaterThan(0);
  });

  it("stop with the root's sounds when nothing else is left", () => {
    expect(() => createSpeller({ ...only("k k+$"), misreadings: [aBeforeK] })("b.æ.ˈk")).toThrow("no spelling for /b æ k/ that reads right");
    expect(() => createSpeller(only("k k+$"))("b.æ.ˈs")).toThrow("no spelling for /s/");
  });
});

it("gives none of a capped first spelling's share to the ones it avoids", () => {
  const singles = ["kh", "ch", "c", "k"].map((letters, place) => ({ place, letters, lastLetter: letters.slice(-1), key: "k", width: 1 }));
  const { capByLength } = createInitialSpelling(english, [{ letters: "kh", sound: "k", avoid: ["ch"], mostShare: { oneSyllable: 0.1 } }]);
  const cap = (oneSyllable: boolean) => {
    const weights = [4, 1, 3, 2, 10];
    capByLength(weights, { singles, next: "", oneSyllable });
    return weights.map((weight) => Number(weight.toFixed(9)));
  };
  expect(cap(true)).toEqual([1, 1, 4.8, 3.2, 10]);
  expect(cap(false)).toEqual([4, 1, 3, 2, 10]);
});
