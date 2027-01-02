import { describe, expect, it } from "vitest";
import { codaLegality } from "../core/engines/fitted-rimes.js";
import { allowedRootVowel } from "../core/nucleus-repair.js";
import { buildPhonology, dropsOnset, isBannedJoin, isLegalCluster } from "../core/phonology.js";
import { createGenerator } from "../index.js";
import { readSounds } from "../test-support/sounds.js";
import type { Syllable } from "../types.js";
import { britishEnglishConfig } from "./british-english.js";

/**
 * Which sounds a British root may have, as words, and what its speakers drop. A root's sounds are its dictionary form, so
 * *star* has the "r" that a speaker drops. The rules every variety shares have their tables in `core/sound-sequences.test.ts`,
 * and British spellings at a suffix have theirs in `core/morphology/suffix-words.test.ts`.
 */
type Sounds = [word: string, sounds: string][];
/** The part of a root that breaks a rule. A join is where one syllable meets the next. */
type RefusedPart = "start" | "end" | "join" | "vowel";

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

const phonology = buildPhonology(britishEnglishConfig);
const isLegalCoda = codaLegality(britishEnglishConfig.root, phonology);

/** The first part of a root that breaks a rule, by the generator's own code. */
function refusedPart(root: readonly Syllable[]): RefusedPart | undefined {
  const { rimes, config: { stressBans } } = phonology;
  const breaks: Record<RefusedPart, (syllable: Syllable, i: number) => boolean> = {
    start: ({ onset }, i) => !isLegalCluster(phonology, "onset", onset, i === 0) || !rimes.onsetFitsAfter(onset, root[i - 1]),
    end: ({ coda }, i) => !isLegalCoda(coda, i === root.length - 1),
    join: ({ onset }, i) => i > 0 && (isBannedJoin(phonology, root[i - 1].coda, onset) || dropsOnset(phonology, root[i - 1], onset)),
    vowel: (syllable, i) => !rimes.syllableFits(syllable) || !allowedRootVowel(phonology, root, i, syllable.nucleus[0].sound)
      || (syllable.stress === "ˈ" && (stressBans?.primaryBan?.includes(syllable.nucleus[0].sound) ?? false)),
  };
  return (["start", "end", "join", "vowel"] as const).find((part) => root.some(breaks[part]));
}
const read = (sounds: string) => readSounds(britishEnglishConfig, sounds);

describe.each(Object.entries(ALLOWED))("allows %s", (_rule, rows) => {
  it.each(rows)("%s /%s/", (_word, sounds) => expect(refusedPart(read(sounds))).toBeUndefined());
});

describe.each(Object.entries(REFUSED))("refuses %s", (_rule, [part, rows]) => {
  it.each(rows)("%s /%s/", (_word, sounds) => expect(refusedPart(read(sounds))).toBe(part));
});

describe("generated words", () => {
  const words = createGenerator(britishEnglishConfig).generateWords(10_000, { seed: 1 })
    .map(({ lexical, ...word }) => ({ ...word, root: lexical?.root ?? [], dictionary: lexical?.syllables ?? [] }));

  it("have only roots that these rules allow", () => {
    expect(words.filter(({ root }) => !root.length || refusedPart(root)).map(({ written }) => written.clean)).toEqual([]);
  });

  it("are spoken as the dictionary form is written, but for an r that no vowel follows", () => {
    const vowels = new Set(phonology.inventory.nucleus.map(({ sound }) => sound));
    const soundsOf = (syllables: readonly Syllable[]) => syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda].map(({ sound }) => sound));
    let dropped = 0;
    for (const { written, dictionary, syllables } of words) {
      const all = soundsOf(dictionary);
      const heard = all.filter((sound, i) => sound !== "r" || vowels.has(all[i + 1]));
      expect(soundsOf(syllables), written.clean).toEqual(heard);
      dropped += all.length - heard.length;
    }
    expect(dropped).toBeGreaterThan(1_000);
  });

  it("never end in a short vowel, spoken or not", () => {
    const endsShort = (syllables: readonly Syllable[]) =>
      syllables.slice(-1).some(({ nucleus, coda }) => !coda.length && ["ɪ", "ɛ", "æ", "ʌ", "ʊ", "ɒ"].includes(nucleus[0].sound));
    expect(words.filter(({ dictionary, syllables }) => endsShort(syllables) || endsShort(dictionary))).toEqual([]);
  });
});
