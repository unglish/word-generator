import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { spelledSounds, splitOf, toBritishRoots } from "../corpus/british-roots.js";
import { dictionaryForm, learnSounds, lineUp } from "../corpus/british-sounds.js";
import { BRITFONE, parseBritfone, parseVarcon, VARCON, type SpokenSound } from "../corpus/british-sources.js";
import type { MappedRootRow } from "../corpus/fit-tables.js";
import { countRootShapes } from "../corpus/root-shapes.js";
import { AUDITED_ROOT_PINS } from "../corpus/syllabified-population.js";
import { mapCmuTokens } from "../corpus/variety-adapter.js";
import type { AlignedRoot } from "../corpus/writer-alignment-corpus.js";

const MARKS = ["", "ˈ", "ˌ"];
const say = (sounds: readonly SpokenSound[]) => sounds.map(({ sound, stress }) => `${MARKS[stress]}${sound}`).join(" ");
const spoken = (text: string) => parseBritfone(`WORD, ${text}\n`).get("word")![0];

describe("reading the sources", () => {
  it("reads every Britfone pronunciation of a word in the generator's sounds", () => {
    const words = parseBritfone("LEISURE(1), l ˈɛ ʒ ə\nLEISURE(2), l ˈiː ʒ ə\nCUP, k ˈɐ p\nHARD, h ˈɑː d\n");
    expect(words.get("leisure")!.map(say)).toEqual(["l ˈɛ ʒ ə", "l ˈi: ʒ ə"]);
    expect(say(words.get("cup")![0])).toBe("k ˈʌ p");
    expect(say(words.get("hard")![0])).toBe("h ˈɑ d");
    expect(() => parseBritfone("CUP, k ˈQ p\n")).toThrow("Unknown Britfone symbol \"ˈQ\"");
  });

  it("takes a British spelling only where every sense of the word but the rare ones has it", () => {
    const spellings = parseVarcon([
      "# color <verified> (level 10)",
      "A Cv DV: color / B C D: colour",
      "",
      "A Z: organize / B: organise",
      "A C D 1: program / B Dv 2: programme | <N>",
      "A B 1: program | computer program",
      "A B: programmer / AV: programer",
      "A Cv: gray / AV B C: grey",
      "A B: gray | (-) <N> physical unit",
      "A: armories / B: armouries # Ox claims \"armories\" is the British plural",
      "",
    ].join("\n"));
    expect([...spellings]).toEqual([["color", "colour"], ["organize", "organise"], ["gray", "grey"], ["armories", "armouries"]]);
  });

  it("keeps a spelling that is as British as the usual one, and leaves out the pairs that are wrong for their sounds", () => {
    const spellings = parseVarcon("A B. Z: among / AV B Zv: amongst\nA: performative / B: preformative\nA C: tidbit / AV B: titbit\n");
    expect([...spellings]).toEqual([]);
  });
});

describe("the British dictionary form", () => {
  it.each([
    // The word, its American sounds, what Britfone writes, and the form the generator needs.
    ["car", "K AA1 R", "k ˈɑː", "k ˈɑ r"],
    ["letter", "L EH1 T ER0", "l ˈɛ t ə", "l ˈɛ t ə r"],
    ["nurse", "N ER1 S", "n ˈɜː s", "n ˈɜ r s"],
    ["here", "HH IY1 R", "h ˈɪə", "h ˈɪə r"],
    ["fire", "F AY1 ER0", "f ˈaɪ ə", "f ˈaɪ ə r"],
    ["hurry", "HH ER1 IY0", "h ˈɐ ɹ i", "h ˈʌ r i:"],
    ["military", "M IH1 L AH0 T EH2 R IY0", "m ˈɪ l ɪ t ə ɹ i", "m ˈɪ l ɪ t ə r i:"],
    // No "r" where the American word has none.
    ["sofa", "S OW1 F AH0", "s ˈəʊ f ə", "s ˈəʊ f ə"],
    ["idea", "AY0 D IY1 AH0", "aɪ d ˈɪə", "aɪ d ˈi: ə"],
    ["lot", "L AA1 T", "l ˈɒ t", "l ˈɒ t"],
    // Only British English has the "y".
    ["new", "N UW1", "n j ˈuː", "n j ˈu"],
    // Two American vowels in one British glide.
    ["medium", "M IY1 D IY0 AH0 M", "m ˈiː d ɪə m", "m ˈi: d i: ə m"],
    ["actual", "AE1 K CH AH0 W AH0 L", "ˈæ k tʃ ʊə l", "ˈæ k tʃ u ə l"],
    ["area", "EH1 R IY0 AH0", "ˈɛə ɹ ɪə", "ˈɛə r i: ə"],
    // Britfone says the "r" before the vowel, or drops the vowel.
    ["leprechaun", "L EH1 P ER0 K AW0 N", "l ˈɛ p ɹ ə k ˌɔː n", "l ˈɛ p r ə k ˌɔ n"],
    ["configuring", "K AH0 N F IH1 G Y ER0 IH0 NG", "k ə n f ˈɪ g ɹ ɪ ŋ", "k ə n f ˈɪ g ə r ɪ ŋ"],
    // Two American phones have an "r" here, so the word needs both.
    ["terror", "T EH1 R ER0", "t ˈɛ ɹ ə", "t ˈɛ r ə r"],
  ])("gives %s its silent r and its British vowels", (_, american, britfone, form) => {
    expect(say(dictionaryForm(lineUp(american.split(" "), spoken(britfone)).counterparts.flat()))).toBe(form);
  });

  it.each([
    // The "y" belongs to the vowel, and one British glide stands for two American vowels.
    ["new", "N UW1", "n j ˈuː", ["n", "j ˈu"]],
    ["medium", "M IY1 D IY0 AH0 M", "m ˈiː d ɪə m", ["m", "ˈi:", "d", "i:", "ə", "m"]],
    ["military", "M IH1 L AH0 T EH2 R IY0", "m ˈɪ l ɪ t ə ɹ i", ["m", "ˈɪ", "l", "ɪ", "t", "ə", "r", "i:"]],
    ["wobbly", "W AA1 B AH0 L IY0", "w ˈɒ b l i", ["w", "ˈɒ", "b", "", "l", "i:"]],
    ["leprechaun", "L EH1 P ER0 K AW0 N", "l ˈɛ p ɹ ə k ˌɔː n", ["l", "ˈɛ", "p", "r ə", "k", "ˌɔ", "n"]],
  ])("matches each American sound of %s to its British ones", (_, american, britfone, counterparts) => {
    expect(lineUp(american.split(" "), spoken(britfone)).counterparts.map(say)).toEqual(counterparts);
  });

  it.each([
    ["no y after r, sh, ch, j, or a consonant and l", "ɹ j ˈuː d", "r ˈu d"],
    ["no y after a consonant and l", "b l j ˈuː", "b l ˈu"],
    ["one y, not two", "f j j ˈuː", "f j ˈu"],
    ["a y after l", "v ˈæ l j uː", "v ˈæ l j u"],
    ["the y of yard after an r", "b ˈɑː ɹ n j ˌɑː ɹ d ɹ j ˌɑː ɹ d", "b ˈɑ r n j ˌɑ r d r j ˌɑ r d"],
    ["ee for the y of posterior", "ɹ j ə ɹ", "r i: ə r"],
    ["a long vowel before a silent r", "s p ˈɒ ɹ t", "s p ˈɔ r t"],
    ["ear for the ee of weir", "w ˈiː ɹ", "w ˈɪə r"],
    ["the uh of firework", "f ˈaɪ ɹ w ˌɜː ɹ k", "f ˈaɪ ə r w ˌɜ r k"],
    ["ay for an air without an r, as in mayonnaise", "m ˈɛə ə n ˌeɪ z", "m ˈeɪ ə n ˌeɪ z"],
    ["ee at the end of a word", "h ˈæ p ɪ", "h ˈæ p i:"],
    ["a short vowel before an r that is heard", "s ˈɒ ɹ i", "s ˈɒ r i:"],
    ["ee before a vowel", "ɹ ˈeɪ d ɪ ˌeɪ t", "r ˈeɪ d i: ˌeɪ t"],
  ])("writes %s", (_, heard, form) => {
    expect(say(dictionaryForm(spoken(heard)))).toBe(form);
  });
});

describe("learning the sounds of words Britfone lacks", () => {
  const example = (letters: string, american: string, britfone: string) => {
    const root = { phones: american.split(" "), letters: letters.split(" ") };
    return { root, counterparts: lineUp(root.phones, spoken(britfone)).counterparts };
  };
  const read = learnSounds([
    example("d o t", "D AA1 T", "d ˈɒ t"), example("d o ck", "D AA1 K", "d ˈɒ k"), example("s w a m p", "S W AA1 M P", "s w ˈɒ m p"),
    example("b a r n", "B AA1 R N", "b ˈɑː n"), example("p a r t", "P AA1 R T", "p ˈɑː t"),
    example("f a th er", "F AA1 DH ER0", "f ˈɑː ð ə"), example("b o th er", "B AA1 DH ER0", "b ˈɒ ð ə"),
    example("l o t", "L AA1 T", "l ˈɒ t"), example("r o b o t", "R OW1 B AA2 T", "ɹ ˈəʊ b ˌɒ t"),
    example("m i l i t a r y", "M IH1 L AH0 T EH2 R IY0", "m ˈɪ l ɪ t ə ɹ i"),
    // An "uh" for a stressed vowel means that the stress has moved, so it teaches nothing.
    ...["m", "n", "s", "d"].map(end => example(`c o ${end}`, `K AA1 ${end.toUpperCase()}`, `k ə ${end}`)),
  ]);
  const reading = (letters: string, american: string) => say(read({ phones: american.split(" "), letters: letters.split(" ") }).flat());

  it("tells two British vowels apart by the sound after them", () => {
    expect(reading("d a m p", "D AA1 M P")).toBe("d ˈɒ m p");
    expect(reading("d a r t", "D AA1 R T")).toBe("d ˈɑ r t");
    // No example spells a vowel with "aa".
    expect(reading("aa r t", "AA1 R T")).toBe("ˈɑ r t");
  });

  it("tells two British vowels apart by their letters", () => {
    expect(reading("p a th er", "P AA1 DH ER0")).toBe("p ˈɑ ð ə r");
    expect(reading("p o th er", "P AA1 DH ER0")).toBe("p ˈɒ ð ə r");
  });

  it.each([
    // The word, its letters and American sounds, how Britain says it, and the examples that it follows.
    ["wad", "w a d", "W AA1 D", "w ˈɒ d", "swamp, not father or lava"],
    ["saga", "s a g a", "S AA1 G AH0", "s ˈɑ g ə", "father and lava, not swamp"],
    ["duke", "d u ke", "D UW1 K", "d j ˈu k", "tune and nude, not rule, flute or truce"],
    ["fluke", "f l u ke", "F L UW1 K", "f l ˈu k", "rule, flute and truce, not tune or nude"],
    ["fog", "f o g", "F AO1 G", "f ˈɒ g", "cost, not corn, sport or torch"],
    ["catwalk", "c a t w al k", "K AE1 T W AO2 K", "k ˈæ t w ˌɔ k", "walk, not the unstressed dog of lapdog"],
    ["virile", "v i r i le", "V IH1 R AH0 L", "v ˈɪ r aɪ l", "missile, not civil or pencil"],
  ])("reads %s by its nearest neighbours", (_, letters, american, british) => {
    const read = learnSounds([
      example("s w a m p", "S W AA1 M P", "s w ˈɒ m p"), example("f a th er", "F AA1 DH ER0", "f ˈɑː ð ə"), example("l a v a", "L AA1 V AH0", "l ˈɑː v ə"),
      example("t u ne", "T UW1 N", "t j ˈuː n"), example("n u de", "N UW1 D", "n j ˈuː d"),
      example("r u le", "R UW1 L", "ɹ ˈuː l"), example("f l u te", "F L UW1 T", "f l ˈuː t"), example("t r u ce", "T R UW1 S", "t ɹ ˈuː s"),
      example("c o s t", "K AO1 S T", "k ˈɒ s t"),
      example("c o r n", "K AO1 R N", "k ˈɔː n"), example("s p o r t", "S P AO1 R T", "s p ˈɔː t"), example("t o r ch", "T AO1 R CH", "t ˈɔː tʃ"),
      example("w al k", "W AO1 K", "w ˈɔː k"), example("l a p d o g", "L AE1 P D AO2 G", "l ˈæ p d ˌɒ g"),
      example("m i ss i le", "M IH1 S AH0 L", "m ˈɪ s aɪ l"), example("c i v i l", "S IH1 V AH0 L", "s ˈɪ v ə l"), example("p e n c i l", "P EH1 N S AH0 L", "p ˈɛ n s ə l"),
    ]);
    expect(say(read({ phones: american.split(" "), letters: letters.split(" ") }).flat())).toBe(british);
  });

  it("keeps the American stress, except a secondary one on a vowel that Britain weakens", () => {
    expect(reading("p o t l o t", "P AA1 T L AA2 T")).toBe("p ˈɒ t l ˌɒ t");
    expect(reading("p o n", "P AA1 N")).toBe("p ˈɒ n");
    expect(reading("l i m i t a r y", "L IH1 M AH0 T EH2 R IY0")).toBe("l ˈɪ m ɪ t ə r i:");
  });

  it("does not read a vowel with the main stress from weak ones that share its letters", () => {
    const read = learnSounds([
      example("s o f a", "S OW1 F AH0", "s ˈəʊ f ə"), example("c o m a", "K OW1 M AH0", "k ˈəʊ m ə"), example("t o g a", "T OW1 G AH0", "t ˈəʊ g ə"),
      example("c u p", "K AH1 P", "k ˈɐ p"),
    ]);
    expect(say(read({ phones: "T AH1 P AH0 S".split(" "), letters: [..."tapas"] }).flat())).toBe("t ˈʌ p ə s");
  });
});

/** An American root row, and the same root with its letters matched to its sounds. */
function american(spelling: string, tokens: string, letters: string, forms: string[] = []) {
  const row: MappedRootRow = {
    source: { line: 1, label: spelling, spelling }, phones: mapCmuTokens(tokens.split(" ")),
    surfaces: [spelling, ...forms].map((surface, line) => ({ line, spelling: surface, stem: spelling })),
  };
  const aligned: AlignedRoot = {
    spelling, fold: 0, pairs: letters.split(" ").map((group, at) =>
      ({ letters: group, sounds: [{ sound: "", token: tokens.split(" ")[at], syllable: 0, slot: "onset", stress: "primary", edge: "only" }] })),
  };
  return { row, aligned };
}

describe("the British roots", () => {
  const words = [
    american("color", "K AH1 L ER0", "c o l or", ["colors"]),
    american("lot", "L AA1 T", "l o t"),
    american("dot", "D AA1 T", "d o t", ["dots", "dotted"]),
    american("the", "DH AH0", "th e"),
    american("did", "D IH1 D", "d i d"),
    american("aluminum", "AH0 L UW1 M AH0 N AH0 M", "a l u m i n u m"),
    american("just", "JH AH1 S T", "j u s t"),
  ];
  const { roots, examples } = toBritishRoots(words.map(({ row }) => row), words.map(({ aligned }) => aligned), {
    britfone: parseBritfone([
      "COLOR, k ˈɐ l ə", "COLOUR, k ˈɐ l ə", "LOT, l ˈɒ t", "THE(1), ð ə", "DID(1), d ɪ d", "DID(2), d ˈɪ d",
      "ALUMINUM, ə l ˈuː m ɪ n ə m", "ALUMINIUM, ˌæ l j ʊ m ˈɪ n ɪə m", "JUST(1), dʒ ə s t", "JUST(2), dʒ ˈɐ s t",
    ].join("\n")),
    spellings: new Map([["color", "colour"], ["aluminum", "aluminium"]]),
  });
  const phones = (at: number) => roots[at].row.phones.map(({ raw }) => raw).join(" ");

  it("spells and says each root the British way, from Britfone or from what it teaches", () => {
    expect(roots.map(({ spelling, from }) => [spelling, from])).toEqual([
      ["colour", "britfone"], ["lot", "britfone"], ["dot", "learned"], ["the", "britfone"], ["did", "britfone"],
      ["aluminium", "britfone"], ["just", "britfone"],
    ]);
    expect(examples.map(({ root }) => root.letters.join(""))).toEqual(["color", "lot", "the", "did", "aluminum", "just"]);
    expect(phones(0)).toBe("k ʌ1 l ə0 r");
    expect(phones(2)).toBe("d ɒ1 t");
    expect(phones(3)).toBe("ð ə0");
    expect(phones(4)).toBe("d ɪ1 d");
  });

  it("says a word in its strong form where Britfone has two", () => {
    expect(phones(6)).toBe("dʒ ʌ1 s t");
  });

  it("says a word as Britfone's British spelling does, and learns from its American one", () => {
    // The British word has a vowel more, so its sounds do not match the American letters.
    expect(phones(5)).toBe("æ2 l j ʊ0 m ɪ1 n i:0 ə0 m");
    expect(say(examples[4].counterparts.flat())).toBe("ə l ˈu m ɪ n ə m");
  });

  it("keeps the American row's name and forms, and splits its British sounds into syllables", () => {
    expect(roots[0].row.source.spelling).toBe("color");
    expect(roots[0].row.surfaces.map(({ spelling }) => spelling)).toEqual(["color", "colors"]);
    expect(splitOf(roots[2].row)).toEqual([{ onset: [0], nucleus: [1], coda: [2] }]);
    const [input] = spelledSounds("dot", roots[2].row);
    expect(input).toMatchObject({ letters: "dot", syllableCount: 1 });
    expect(input.sounds.map(({ sound, slot, stress }) => `${sound} ${slot} ${stress}`))
      .toEqual(["d onset primary", "ɒ nucleus primary", "t coda primary"]);
    // The aligner takes the only syllable of a word as its primary one, even in "the".
    expect(spelledSounds("the", roots[3].row)[0].sounds.map(({ stress }) => stress)).toEqual(["primary", "primary"]);
  });

  it("counts root shapes by word form, with the syllable shares it is given", () => {
    const rows = [...roots.slice(0, 5).map(({ row }) => row), american("idea", "AY0 D IY1 AH0", "i d e a").row];
    const shapes = countRootShapes(rows, { rootLengths: { 1: { 1: 30 }, 2: { 1: 30, 2: 20 }, 4: { 3: 20 } } });
    // Six one-syllable forms: "the" has two sounds, and "lot", "did" and the three forms of "dot" have three.
    expect(shapes.rootLengths).toEqual({ 2: { 1: 10 }, 3: { 1: 50 }, 4: { 3: 20 }, 5: { 2: 20 } });
    expect(shapes.finalCodaCounts).toEqual({ r: 2, t: 4, d: 1 });
    expect(shapes.finalCodaLengths).toEqual({ 1: { 2: [[0, 1]], 3: [[1, 5]] }, 2: { 5: [[1, 2]] }, 3: { 4: [[0, 1]] } });
    expect(shapes.initialOnsetLengths).toEqual({ 2: { 5: { 1: [[1, 2]] } }, 3: { 4: { 0: [[0, 1]] } } });
    expect(shapes.vowelPairs).toEqual({ 2: { 1: { "": 2 } }, 3: { 1: { 2: 1 } } });
    expect(() => countRootShapes(rows, { rootLengths: { 3: { 1: 1, 3: 1 } } })).toThrow("No solved share for roots of 2 syllables.");
  });
});

it("ships tables fitted from the pinned sources and from one set of roots", async () => {
  const table = async (name: string) => JSON.parse(await readFile(new URL(`../../src/config/data/british/${name}.json`, import.meta.url), "utf8"));
  const [engine, suffixes, ...spelled] = await Promise.all([
    "e2-engine-tables-v2", "fitted-suffixes-v1", "fitted-pair-bigram-v2", "fitted-pair-trigram-v2", "fitted-pair-join-v1", "fitted-stress-v1",
  ].map(table));
  expect(suffixes.digest).toBe(engine.source.mappedRootsDigest);
  const { alignedDigest } = spelled[0].source;
  for (const { source } of spelled) {
    expect(source).toMatchObject({ ...AUDITED_ROOT_PINS, britfone: BRITFONE.sha256, varcon: VARCON.sha256, alignedDigest });
  }
});
