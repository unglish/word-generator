/** The two published word lists behind the British data, pinned, and how to read them. */
import type { SpokenSound } from "./british-sounds.js";
import { ensure } from "./tallies.js";

/** MIT, copyright 2017 Jose Llarena. */
export const BRITFONE = {
  repository: "JoseLlarena/Britfone",
  revision: "1062be14adc96c358f2087ac5449d72130c7a6f4",
  file: "britfone.main.3.0.1.csv",
  sha256: "59f197e98520856d1cc88e380beb54e4314d8712efc4d588b6778819c502d920",
} as const;

/** Copyright 2000-2020 Kevin Atkinson and others. Its README allows any use that keeps the notice. */
export const VARCON = {
  repository: "en-wl/wordlist",
  revision: "5ef55f9c42730ebe4394a78b77855468a6f15dd2",
  file: "varcon/varcon.txt",
  sha256: "340858b990255ec409adcf7faaf2b992aa2a76a16f30b4b9e2663863191dba33",
} as const;

/** The generator's sound for each Britfone symbol: those it writes another way, then those it writes the same way. */
const BRITFONE_SOUNDS = new Map([
  ["iː", "i:"], ["i", "i:"], ["ɐ", "ʌ"], ["ɑː", "ɑ"], ["ɔː", "ɔ"], ["uː", "u"], ["ɜː", "ɜ"], ["ɹ", "r"],
  ..."ɪ ɛ æ ɒ ʊ ə eɪ aɪ ɔɪ aʊ əʊ ɪə ɛə ʊə b d dʒ f g h j k l m n p s t tʃ v w z ð ŋ ʃ ʒ θ".split(" ")
    .map((symbol): [string, string] => [symbol, symbol]),
]);

function parseSound(symbol: string): SpokenSound {
  const stress = symbol.startsWith("ˈ") ? 1 : symbol.startsWith("ˌ") ? 2 : 0;
  const sound = BRITFONE_SOUNDS.get(stress ? symbol.slice(1) : symbol);
  if (!sound) throw new Error(`Unknown Britfone symbol "${symbol}".`);
  return { sound, stress };
}

/** Every pronunciation of each word, by its lowercase spelling. Lines look like `LEISURE(1), l ˈɛ ʒ ə`. */
export function parseBritfone(text: string): Map<string, SpokenSound[][]> {
  const words = new Map<string, SpokenSound[][]>();
  for (const line of text.split("\n")) {
    if (!line) continue;
    const [, word, sounds] = /^(.+?)(?:\(\d+\))?, (.+)$/.exec(line.trimEnd()) ?? [];
    if (!word) throw new Error(`Unreadable Britfone line: ${line}`);
    ensure(words, word.toLowerCase(), () => []).push(sounds.split(" ").map(parseSound));
  }
  return words;
}

/**
 * Pairs left out. *Preformative* is a typing error in VarCon. The other British
 * words, such as *flautist*, *titbit* and *oestrogen*, do not sound like their
 * American ones, and Britfone lacks them.
 */
const LEFT_OUT = new Set([
  "performative",
  "airfoil", "anesthetist", "behoove", "carburetor", "estrogen", "flutist", "furor", "hematite", "hematology",
  "ischemia", "ischemic", "pedophile", "pedophilia", "sweepstakes", "tidbit", "unbeknownst",
]);

/**
 * British spellings by American spelling, only where the two differ in every
 * sense of the word: "colour" for "color", but nothing for "program", which
 * British English keeps for computers.
 *
 * Lines look like `A Bv C: abettor / Av B: abetter | :1`. A letter with no mark
 * after it is the usual spelling: A in America, B in Britain. "B." is just as
 * usual, so "among" stays beside "amongst". A "#" starts a comment.
 */
export function parseVarcon(text: string): Map<string, string> {
  const british = new Map<string, Set<string>>();
  for (const line of text.split("\n")) {
    const [entries] = line.split("#");
    // "(-)" marks a rare sense, such as *gray* the unit of radiation.
    if (!entries || entries.includes("(-)")) continue;
    const spellings = entries.split(" | ")[0].split(" / ").map(entry => {
      const colon = entry.lastIndexOf(": ");
      return { tags: entry.slice(0, colon).split(" "), word: entry.slice(colon + 2).trim() };
    });
    const usual = (tag: string) => spellings.find(({ tags }) => tags.includes(tag));
    const american = usual("A"), other = usual("B");
    if (!american || !other) continue;
    const { word } = american.tags.includes("B.") ? american : other;
    ensure(british, american.word, () => new Set<string>()).add(word);
  }
  return new Map([...british].flatMap(([american, senses]) => {
    const [word] = senses;
    return senses.size === 1 && word !== american && !LEFT_OUT.has(american) ? [[american, word] as const] : [];
  }));
}
