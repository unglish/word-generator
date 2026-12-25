/** The two published word lists behind the British data, pinned, and how to read them. */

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

/** A sound of a pronunciation. Only a vowel has stress: 1 primary, 2 secondary. */
export interface SpokenSound {
  sound: string;
  stress: 0 | 1 | 2;
}

/** Britfone's symbols for the generator's sounds. A `null` is written the same way. */
const BRITFONE_SOUNDS: Readonly<Record<string, string | null>> = {
  "iː": "i:", i: "i:", "ɪ": null, "ɛ": null, "æ": null, "ɐ": "ʌ", "ɒ": null, "ɑː": "ɑ", "ɔː": "ɔ", "ʊ": null, "uː": "u",
  "ɜː": "ɜ", "ə": null, "eɪ": null, "aɪ": null, "ɔɪ": null, "aʊ": null, "əʊ": null, "ɪə": null, "ɛə": null, "ʊə": null,
  "ɹ": "r", b: null, d: null, "dʒ": null, f: null, g: null, h: null, j: null, k: null, l: null, m: null, n: null, p: null,
  s: null, t: null, "tʃ": null, v: null, w: null, z: null, "ð": null, "ŋ": null, "ʃ": null, "ʒ": null, "θ": null,
};

function parseSound(symbol: string): SpokenSound {
  const stress = symbol.startsWith("ˈ") ? 1 : symbol.startsWith("ˌ") ? 2 : 0;
  const bare = stress ? symbol.slice(1) : symbol;
  const sound = BRITFONE_SOUNDS[bare];
  if (sound === undefined) throw new Error(`Unknown Britfone symbol "${symbol}".`);
  return { sound: sound ?? bare, stress };
}

/** Every pronunciation of each word, by its lowercase spelling. Lines look like `LEISURE(1), l ˈɛ ʒ ə`. */
export function parseBritfone(text: string): Map<string, SpokenSound[][]> {
  const words = new Map<string, SpokenSound[][]>();
  for (const line of text.split("\n")) {
    if (!line) continue;
    const [, word, sounds] = /^(.+?)(?:\(\d+\))?, (.+)$/.exec(line.trimEnd()) ?? [];
    if (!word) throw new Error(`Unreadable Britfone line: ${line}`);
    const spelling = word.toLowerCase();
    words.set(spelling, [...words.get(spelling) ?? [], sounds.split(" ").map(parseSound)]);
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
    british.set(american.word, (british.get(american.word) ?? new Set()).add(word));
  }
  return new Map([...british].flatMap(([american, senses]) => {
    const [word] = senses;
    return senses.size === 1 && word !== american && !LEFT_OUT.has(american) ? [[american, word] as const] : [];
  }));
}
