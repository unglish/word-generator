import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createGenerator } from "../index.js";
import { findExample } from "../test-support/find-example.js";
import { soundChecker, type RefusedPart } from "../test-support/sound-checker.js";
import { readSounds, suffixJoiner } from "../test-support/suffix-joiner.js";
import { wreck } from "../test-support/wreck.js";
import type { Syllable } from "../types.js";
import { britishEnglishConfig } from "./british-english.js";

/**
 * What sets British English apart, as words. The rules every variety shares
 * have their tables in `core/morphology/suffix-words.test.ts` and
 * `core/sound-sequences.test.ts`. A root's sounds are its dictionary form, so
 * *star* has the "r" that a speaker drops.
 */
const SUFFIXED_WORDS: Record<string, [root: string, sounds: string, suffix: string, word: string][]> = {
  "a final l doubles after a weak vowel": [
    ["travel", "ˈtræ.vəl", "ing", "travelling"],
    ["cancel", "ˈkæn.səl", "ed", "cancelled"],
    ["dial", "ˈdaɪ.əl", "ed", "dialled"],
    ["initial", "ɪ.ˈnɪ.ʃəl", "ed", "initialled"],
    ["stencil", "ˈstɛn.sɪl", "ed", "stencilled"],
    ["signal", "ˈsɪg.nəl", "er", "signaller"],
    ["cruel", "ˈkru.əl", "est", "cruellest"],
    ["cancel", "ˈkæn.səl", "able", "cancellable"],
    ["jewel", "ˈdʒu.əl", "ery", "jewellery"],
  ],
  "but not before -ist, -ise, -ism or -ity": [
    ["vandal", "ˈvæn.dəl", "ism", "vandalism"],
    ["special", "ˈspɛ.ʃəl", "ist", "specialist"],
    ["special", "ˈspɛ.ʃəl", "ise", "specialise"],
    ["equal", "ˈi:.kwəl", "ity", "equality"],
  ],
  "nor in a word that ends in -eal": [
    ["real", "ˈri:.əl", "er", "realer"],
    ["real", "ˈri:.əl", "est", "realest"],
  ],
  // With the weak ending that the root tables give *docile* and *tactile*.
  "nor where a silent e was dropped": [
    ["docile", "ˈdɒ.səl", "er", "dociler"],
    ["docile", "ˈdɒ.səl", "est", "docilest"],
  ],
  "before -ous it doubles after e alone": [
    ["marvel", "ˈmɑr.vəl", "ous", "marvellous"],
    ["libel", "ˈlaɪ.bəl", "ous", "libellous"],
    ["scandal", "ˈskæn.dəl", "ous", "scandalous"],
    ["peril", "ˈpɛ.rəl", "ous", "perilous"],
  ],
  "-our loses its u before -ous, -ise and -ary": [
    ["humour", "ˈhju.mər", "ous", "humorous"],
    ["vigour", "ˈvɪ.gər", "ous", "vigorous"],
    ["vapour", "ˈveɪ.pər", "ise", "vaporise"],
    ["glamour", "ˈglæ.mər", "ise", "glamorise"],
    ["honour", "ˈɒ.nər", "ary", "honorary"],
  ],
  "and keeps it before the rest": [
    ["colour", "ˈkʌ.lər", "ful", "colourful"],
    ["favour", "ˈfeɪ.vər", "able", "favourable"],
    ["labour", "ˈleɪ.bər", "er", "labourer"],
    ["savour", "ˈseɪ.vər", "ing", "savouring"],
  ],
  "a double l is single before -ful and -ment": [
    ["skill", "ˈskɪl", "ful", "skilful"],
    ["will", "ˈwɪl", "ful", "wilful"],
    ["install", "ɪn.ˈstɔl", "ment", "instalment"],
    ["skill", "ˈskɪl", "ed", "skilled"],
    ["tall", "ˈtɔl", "er", "taller"],
  ],
  "-re loses its e before a vowel": [
    ["centre", "ˈsɛn.tər", "ing", "centring"],
    ["centre", "ˈsɛn.tər", "ed", "centred"],
    ["massacre", "ˈmæ.sə.kər", "ing", "massacring"],
  ],
  "a final r doubles after the vowels of car, war and fur, and stays single after the rest": [
    ["star", "ˈstɑr", "ing", "starring"],
    ["war", "ˈwɔr", "ing", "warring"],
    ["prefer", "prɪ.ˈfɜr", "ed", "preferred"],
    ["enter", "ˈɛn.tər", "ed", "entered"],
    ["hear", "ˈhɪər", "ing", "hearing"],
    ["pour", "ˈpɔr", "ed", "poured"],
    ["share", "ˈʃɛər", "ing", "sharing"],
    ["cure", "ˈkjʊər", "able", "curable"],
  ],
  "a final l doubles after the same long vowels": [
    ["appal", "ə.ˈpɔl", "ing", "appalling"],
    ["corral", "kə.ˈrɑl", "ed", "corralled"],
  ],
  "a soft c stays soft": [
    ["critic", "ˈkrɪ.tɪk", "ise", "criticise"],
  ],
};

type Sounds = [word: string, sounds: string][];

const ALLOWED: Record<string, Sounds> = {
  "the vowels of lot, start, north and nurse": [
    ["lot", "ˈlɒt"], ["dog", "ˈdɒg"], ["cloth", "ˈklɒθ"], ["bath", "ˈbɑθ"], ["start", "ˈstɑrt"], ["north", "ˈnɔrθ"],
    ["law", "ˈlɔ"], ["spa", "ˈspɑ"], ["nurse", "ˈnɜrs"], ["first", "ˈfɜrst"], ["world", "ˈwɜrld"],
  ],
  "the vowels of near, square and cure before an r": [
    ["near", "ˈnɪər"], ["beard", "ˈbɪərd"], ["fierce", "ˈfɪərs"], ["period", "ˈpɪə.ri:.əd"], ["hero", "ˈhɪə.rəʊ"],
    ["square", "ˈskwɛər"], ["scarce", "ˈskɛərs"], ["area", "ˈɛə.ri:.ə"], ["cure", "ˈkjʊər"], ["during", "ˈdjʊə.rɪŋ"],
  ],
  "the vowel of nurse before an r that starts a syllable": [["blurry", "ˈblɜ.ri:"], ["furry", "ˈfɜ.ri:"]],
  "a short vowel before an r that starts a syllable": [
    ["sorry", "ˈsɒ.ri:"], ["hurry", "ˈhʌ.ri:"], ["merry", "ˈmɛ.ri:"], ["carry", "ˈkæ.ri:"], ["squirrel", "ˈskwɪ.rəl"],
  ],
  "h, th and zh after an r": [
    ["perhaps", "pər.ˈhæps"], ["forehead", "ˈfɔr.hɛd"], ["worthy", "ˈwɜr.ði:"], ["northern", "ˈnɔr.ðərn"], ["version", "ˈvɜrʒ.ən"],
  ],
  "y after t, d, n, l and s": [
    ["tune", "ˈtjun"], ["duty", "ˈdju.ti:"], ["new", "ˈnju"], ["value", "ˈvæ.lju"], ["assume", "ə.ˈsjum"],
    ["student", "ˈstju.dənt"], ["spew", "ˈspju"], ["document", "ˈdɒ.kjʊ.mɛnt"],
  ],
};

const REFUSED: Record<string, [RefusedPart, Sounds]> = {
  "a short vowel before a closing r": ["vowel", [
    ["beer with the vowel of bit", "ˈbɪr"], ["bear with the vowel of bet", "ˈbɛr"], ["star with the vowel of cat", "ˈstær"],
    ["hurt with the vowel of cup", "ˈhʌrt"], ["poor with the vowel of put", "ˈpʊr"], ["sport with the vowel of lot", "ˈspɒrt"],
  ]],
  "the vowels of near, square, cure and nurse before any other sound": ["vowel", [
    ["neat with the vowel of near", "ˈnɪət"], ["dated with the vowel of square", "ˈdɛə.tɪd"], ["lunar with the vowel of cure", "ˈlʊə.nər"],
    ["nut with the vowel of nurse", "ˈnɜt"], ["money with the vowel of nurse", "ˈmɜ.ni:"],
  ]],
  "nor at the end": ["vowel", [["idea in two syllables", "aɪ.ˈdɪə"], ["yeah", "ˈjɛə"], ["duh", "ˈdɜ"]]],
  "a short vowel at the end": ["vowel", [["bah with the vowel of lot", "ˈbɒ"], ["bee with the vowel of bit", "ˈbɪ"]]],
  "h after a short back vowel": ["join", [["mahogany with a stressed first syllable", "ˈmɒ.hɒg"]]],
  "y after r, ch or a consonant and l": ["start", [["rude", "ˈrjud"], ["chew", "ˈtʃju"], ["blue", "ˈblju"]]],
};

const join = suffixJoiner(britishEnglishConfig);
const check = soundChecker(britishEnglishConfig);
const refusedPart = (sounds: string) => check(readSounds(britishEnglishConfig, sounds));

describe.each(Object.entries(SUFFIXED_WORDS))("%s", (_rule, rows) => {
  it.each(rows)("%s /%s/ + %s = %s", (root, sounds, suffix, word) => {
    expect(join(root, sounds, suffix).word).toBe(word);
  });
});

it.each([
  ["moment", "ˈməʊ.mənt", "ary", "momentary", "ˈməʊ.mənt.ər.i:"],
  ["legend", "ˈlɛ.dʒənd", "ary", "legendary", "ˈlɛ.dʒənd.ər.i:"],
  ["direct", "dɪ.ˈrɛkt", "ory", "directory", "dɪ.ˈrɛkt.ər.i:"],
])("says %s /%s/ + %s = %s with a weak vowel in the suffix", (root, sounds, suffix, word, whole) => {
  expect(join(root, sounds, suffix)).toMatchObject({ word, whole });
});

describe.each(Object.entries(ALLOWED))("allows %s", (_rule, rows) => {
  it.each(rows)("%s /%s/", (_word, sounds) => expect(refusedPart(sounds)).toBeUndefined());
});

describe.each(Object.entries(REFUSED))("refuses %s", (_rule, [part, rows]) => {
  it.each(rows)("%s /%s/", (_word, sounds) => expect(refusedPart(sounds)).toBe(part));
});

describe("a final open vowel before -ing", () => {
  const { suffixes, ...morphology } = britishEnglishConfig.morphology!;
  const onlyIng = createGenerator({
    ...britishEnglishConfig,
    morphology: {
      ...morphology,
      fittedSuffixes: undefined,
      templateWeights: { bare: 0, prefixed: 0, suffixed: 1, both: 0 },
      suffixes: suffixes.filter(({ written }) => written === "ing"),
    },
  });

  it.each([
    ["weak", "ə", "ə r", 0],
    ["stressed", "ɑ", "ɜ r", 5_600], // rare, so the search starts just before the first one
  ])("can become a %s \"er\", which has an r in British English", (_stress, before, after, firstSeed) => {
    const { word } = findExample(
      ({ trace }) => trace!.repairs.some((repair) =>
        repair.rule === "repairAffixBoundaryNucleus" && repair.before === before && repair.after === after),
      { property: `a final /${before}/ that became /${after}/`, firstSeed, limit: 20_000, generator: onlyIng },
    );
    expect(word.written.clean).toMatch(/r+ing$/);
    expect(word.pronunciation).toMatch(/r\.?ɪŋ$/);
  });
});

describe("generated words", () => {
  const words = createGenerator(britishEnglishConfig).generateWords(10_000, { seed: 1 });

  it("have only roots that these rules allow", () => {
    expect(words.flatMap(({ written, lexical }) => check(lexical!.root) ? [written.clean] : [])).toEqual([]);
  });

  it("are spoken as the dictionary form is written, but for an r that no vowel follows", () => {
    const vowels = new Set(britishEnglishConfig.phonology.phonemes.filter(({ nucleus }) => nucleus).map(({ sound }) => sound));
    const sounds = (syllables: readonly Syllable[]) =>
      syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda].map(({ sound }) => sound));
    let dropped = 0;
    for (const { written, lexical, syllables } of words) {
      const all = sounds(lexical!.syllables);
      const heard = all.filter((sound, i) => sound !== "r" || vowels.has(all[i + 1]));
      expect(sounds(syllables), written.clean).toEqual(heard);
      dropped += all.length - heard.length;
    }
    expect(dropped).toBeGreaterThan(1_000);
  });

  it("never end in a short vowel, spoken or not", () => {
    const short = new Set(["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɒ"]);
    const endsShort = ({ nucleus, coda }: { nucleus: readonly { sound: string }[]; coda: readonly unknown[] }) =>
      !coda.length && short.has(nucleus.at(-1)!.sound);
    expect(words.filter(({ lexical, syllables }) => endsShort(syllables.at(-1)!) || endsShort(lexical!.syllables.at(-1)!))).toEqual([]);
  });
});

describe("an edit to one variety's config", () => {
  it.each([["American", "British"], ["British", "American"]] as const)("%s, leaves %s words alone", async (edited, other) => {
    vi.resetModules();
    onTestFinished(() => { vi.resetModules(); }); // Later test files must not load the wrecked config.
    const { createGenerator, englishConfig } = await import("../index.js");
    const { britishEnglishConfig } = await import("./british-english.js");
    const configs = { American: englishConfig, British: britishEnglishConfig };
    const words = () => createGenerator(configs[other]).generateWords(300, { seed: 1 });
    const before = words();
    wreck(configs[edited]);
    expect(words()).toEqual(before);
  });
});
