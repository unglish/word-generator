/** The dictionary's symbol for each of the generator's sounds. Some of its symbols stand for two of them. */
const ARPABET: Readonly<Partial<Record<string, string>>> = {
  "i:": "IY", "ɪ": "IH", e: "EH", "ɛ": "EH", "ə": "AH", "ʌ": "AH", "ɜ": "ER", "ɚ": "ER", "æ": "AE", "ɑ": "AA", "ɔ": "AO", "ʊ": "UH", u: "UW",
  o: "OW", "eɪ": "EY", "aɪ": "AY", "əʊ": "OW", "ɔɪ": "OY", "aʊ": "AW",
  j: "Y", w: "W", l: "L", r: "R", m: "M", n: "N", "ŋ": "NG", f: "F", "θ": "TH", h: "HH", v: "V", "ð": "DH", z: "Z", "ʒ": "ZH", s: "S", "ʃ": "SH",
  "tʃ": "CH", "dʒ": "JH", p: "P", t: "T", k: "K", b: "B", d: "D", g: "G",
};

/** Nothing for a sound that the dictionary has no symbol for. A puff of air makes no difference to it. */
export const ipaToArpabet = (sound: string): string | undefined => ARPABET[sound.replace(/ʰ/g, "")];
