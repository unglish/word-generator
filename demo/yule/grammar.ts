import * as generator from "../../dist/index.js";
import { toNarrowPhones } from "../../dist/index.js";
import { checkGrammar, createLexicon, write, type Lexicon } from "../grammar/index.js";
import type { Segment, Syllable as ChimeraSyllable } from "../vocal/chimera/wasm/types.ts";

export interface FunctionWordSyllable {
  readonly text: string;
  readonly onset: readonly string[];
  readonly nucleus: string;
  readonly coda: readonly string[];
}

export interface FunctionWordPhonetic {
  readonly ipa: string;
  readonly syllables: readonly FunctionWordSyllable[];
}

export interface GrammarToken {
  readonly text: string;
  readonly before: string;
  readonly kind: "punctuation" | "function" | "invented" | "borrowed";
  readonly upos?: string;
  readonly feats?: string;
  readonly stress?: string;
  readonly entry?: string;
  readonly form?: string;
  readonly sounds?: readonly (readonly [readonly string[], readonly string[]])[];
}

export interface GrammarWriteResult {
  readonly text: string;
  readonly tokens: readonly GrammarToken[];
  readonly names: Readonly<Record<string, string>>;
  readonly seed?: number;
}

export type GrammarRules = Readonly<Record<string, string | readonly string[]>>;

const VOWEL_START_RE = /^[aeiouyɑɒæɛɜɝɚəɪʊɔʌ]+/;

function mono(
  text: string,
  ipa: string,
  onset: readonly string[],
  nucleus: string,
  coda: readonly string[],
): FunctionWordPhonetic {
  return { ipa, syllables: [{ text, onset, nucleus, coda }] };
}

export const FUNCTION_WORD_PHONETICS: Readonly<Record<string, FunctionWordPhonetic>> = {
  the: mono("the", "ðə", ["ð"], "ə", []),
  a: mono("a", "ə", [], "ə", []),
  an: mono("an", "æn", [], "æ", ["n"]),
  of: mono("of", "ʌv", [], "ʌ", ["v"]),
  with: mono("with", "wɪð", ["w"], "ɪ", ["ð"]),
  in: mono("in", "ɪn", [], "ɪ", ["n"]),
  on: mono("on", "ɑn", [], "ɑ", ["n"]),
  to: mono("to", "tu", ["t"], "u", []),
  for: mono("for", "fɔɹ", ["f"], "ɔ", ["ɹ"]),
  by: mono("by", "baɪ", ["b"], "aɪ", []),
  from: mono("from", "fɹʌm", ["f", "ɹ"], "ʌ", ["m"]),
  at: mono("at", "æt", [], "æ", ["t"]),
  and: mono("and", "ænd", [], "æ", ["n", "d"]),
  or: mono("or", "ɔɹ", [], "ɔ", ["ɹ"]),
  but: mono("but", "bʌt", ["b"], "ʌ", ["t"]),
  all: mono("all", "ɔl", [], "ɔ", ["l"]),
  our: mono("our", "aʊɹ", [], "aʊ", ["ɹ"]),
  your: mono("your", "jɔɹ", ["j"], "ɔ", ["ɹ"]),
  their: mono("their", "ðɛɹ", ["ð"], "ɛ", ["ɹ"]),
  his: mono("his", "hɪz", ["h"], "ɪ", ["z"]),
  her: mono("her", "hɝ", ["h"], "ɝ", []),
  its: mono("its", "ɪts", [], "ɪ", ["t", "s"]),
  we: mono("we", "wi", ["w"], "i", []),
  they: mono("they", "ðeɪ", ["ð"], "eɪ", []),
  you: mono("you", "ju", ["j"], "u", []),
  it: mono("it", "ɪt", [], "ɪ", ["t"]),
  now: mono("now", "naʊ", ["n"], "aʊ", []),
  then: mono("then", "ðɛn", ["ð"], "ɛ", ["n"]),
  so: mono("so", "soʊ", ["s"], "oʊ", []),
  still: mono("still", "stɪl", ["s", "t"], "ɪ", ["l"]),
  here: mono("here", "hɪɹ", ["h"], "ɪ", ["ɹ"]),
  there: mono("there", "ðɛɹ", ["ð"], "ɛ", ["ɹ"]),
  where: mono("where", "wɛɹ", ["w"], "ɛ", ["ɹ"]),
  when: mono("when", "wɛn", ["w"], "ɛ", ["n"]),
  while: mono("while", "waɪl", ["w"], "aɪ", ["l"]),
  how: mono("how", "haʊ", ["h"], "aʊ", []),
  is: mono("is", "ɪz", [], "ɪ", ["z"]),
  are: mono("are", "ɑɹ", [], "ɑ", ["ɹ"]),
  was: mono("was", "wʌz", ["w"], "ʌ", ["z"]),
  were: mono("were", "wɝ", ["w"], "ɝ", []),
  be: mono("be", "bi", ["b"], "i", []),
  shall: mono("shall", "ʃæl", ["ʃ"], "æ", ["l"]),
  will: mono("will", "wɪl", ["w"], "ɪ", ["l"]),
  may: mono("may", "meɪ", ["m"], "eɪ", []),
  no: mono("no", "noʊ", ["n"], "oʊ", []),
  not: mono("not", "nɑt", ["n"], "ɑ", ["t"]),
  near: mono("near", "nɪɹ", ["n"], "ɪ", ["ɹ"]),
  through: mono("through", "θɹu", ["θ", "ɹ"], "u", []),
  this: mono("this", "ðɪs", ["ð"], "ɪ", ["s"]),
  that: mono("that", "ðæt", ["ð"], "æ", ["t"]),
  these: mono("these", "ðiz", ["ð"], "i", ["z"]),
  those: mono("those", "ðoʊz", ["ð"], "oʊ", ["z"]),
  more: mono("more", "mɔɹ", ["m"], "ɔ", ["ɹ"]),
  most: mono("most", "moʊst", ["m"], "oʊ", ["s", "t"]),
  as: mono("as", "æz", [], "æ", ["z"]),
  if: mono("if", "ɪf", [], "ɪ", ["f"]),
  both: mono("both", "boʊθ", ["b"], "oʊ", ["θ"]),
  each: mono("each", "itʃ", [], "i", ["tʃ"]),
  once: mono("once", "wʌns", ["w"], "ʌ", ["n", "s"]),
  under: {
    ipa: "ˈʌn.dɚ",
    syllables: [
      { text: "un", onset: [], nucleus: "ʌ", coda: ["n"] },
      { text: "der", onset: ["d"], nucleus: "ɝ", coda: [] },
    ],
  },
  over: {
    ipa: "ˈoʊ.vɚ",
    syllables: [
      { text: "o", onset: [], nucleus: "oʊ", coda: [] },
      { text: "ver", onset: ["v"], nucleus: "ɝ", coda: [] },
    ],
  },
  beneath: {
    ipa: "bɪ.ˈniθ",
    syllables: [
      { text: "be", onset: ["b"], nucleus: "ɪ", coda: [] },
      { text: "neath", onset: ["n"], nucleus: "i", coda: ["θ"] },
    ],
  },
  upon: {
    ipa: "ə.ˈpɑn",
    syllables: [
      { text: "up", onset: [], nucleus: "ə", coda: [] },
      { text: "on", onset: ["p"], nucleus: "ɑ", coda: ["n"] },
    ],
  },
  every: {
    ipa: "ˈɛv.ɹi",
    syllables: [
      { text: "ev", onset: [], nucleus: "ɛ", coda: ["v"] },
      { text: "ery", onset: ["ɹ"], nucleus: "i", coda: [] },
    ],
  },
  very: {
    ipa: "ˈvɛ.ɹi",
    syllables: [
      { text: "ve", onset: ["v"], nucleus: "ɛ", coda: [] },
      { text: "ry", onset: ["ɹ"], nucleus: "i", coda: [] },
    ],
  },
  into: {
    ipa: "ˈɪn.tu",
    syllables: [
      { text: "in", onset: [], nucleus: "ɪ", coda: ["n"] },
      { text: "to", onset: ["t"], nucleus: "u", coda: [] },
    ],
  },
  until: {
    ipa: "ʌn.ˈtɪl",
    syllables: [
      { text: "un", onset: [], nucleus: "ʌ", coda: ["n"] },
      { text: "til", onset: ["t"], nucleus: "ɪ", coda: ["l"] },
    ],
  },
  without: {
    ipa: "wɪ.ˈðaʊt",
    syllables: [
      { text: "with", onset: ["w"], nucleus: "ɪ", coda: [] },
      { text: "out", onset: ["ð"], nucleus: "aʊ", coda: ["t"] },
    ],
  },
};

export const YULE_GRAMMAR: GrammarRules = {
  deck: [
    "{verb:deck transitive 1} the {noun:hall 1} with {noun:bough plural 1} of {noun:holly 2}\nnow we {deck 1} our {hall 1} with {holly 2}\nin our {adjective:jolly 2} {noun:garb 1} we {verb:gather intransitive 1} near\nby the {hall 1} we {gather 1} with {holly 2}",
    "in our {adjective:jolly 2} {noun:hall 1} of {noun:holly 2}\nwe shall {verb:deck transitive 1} the {jolly 2} {holly 2}\nall our {noun:bough plural 1} and {noun:garb plural 1} are {jolly 2}\nwe still {deck 1} the {hall 1} with {holly 2}",
    "by the {noun:hall 1} the {adjective:jolly 2} {noun:holly 1} {verb:deck present intransitive 1}\nnow the {jolly 2} {hall 1} shall {deck 1} here\nwith our {noun:bough plural 1} we {verb:gather intransitive 1} in the {hall 1}\nstill the {jolly 2} {holly 1} {deck present 1} for all",
  ],
  jingle: [
    "{verb:dash intransitive 2} through the {noun:snow 1}\nin our {adjective:bright 1} {adjective:jolly 2} {noun:sleigh 1}\nby the {noun:field plural 1} we {verb:go intransitive 1}\n{verb:laugh intransitive 2} all the {noun:way 1}\n{noun:bell plural 1} on {noun:harness 2} {verb:ring intransitive 1}\nthis {bright 1} {noun:night 1} is {adjective 1}\nso {bright 1} to {go 1} through {snow 1}\nin our {jolly 2} {sleigh 1}\n{jolly 2} {bell plural 1}, {jolly 2} {bell plural 1}\n{jolly 2} all the {way 1}\nhow {bright 1} to {go 1} in our {bright 1} {sleigh 1}\nwith the {jolly 2} {bell plural 1}",
    "through {adjective:cold 1} {noun:snow 1} we {verb:ride intransitive 1}\nin this {adjective:jolly 2} {noun:sleigh 1} now\nnear the {noun:field plural 1} we {ride 1}\nso {cold 1} all the {noun:way 1}\nall the {noun:bell plural 1} now {verb:ring intransitive 1}\non this {cold 1} {noun:night 1} here\nwe {ride 1} in our {cold 1} {sleigh 1}\nwith {bell plural 1} on the {sleigh 1}\n{verb:chime intransitive 2} {bell plural 1}, {chime 2} {bell plural 1}\n{chime 2} through the {sleigh 1}\nwe {ride 1} in the {jolly 2} {sleigh 1} here\non this {jolly 2} {night 1}",
  ],
  bells: [
    "the {adjective:bright 1} {noun:bell plural 1} {verb:ring intransitive 1}\n{adjective:sweet 2} {bell plural 1} {ring 1}\nall {noun:hall plural 1} are {bright 1}\nwhile {bell plural 1} still {ring 1}\n{sweet 2} and {bright 1}\nnear the {bright 1} {noun:spire 1}\nfrom {hall plural 1} they {ring 1}\nin {noun:frost 1} they {ring 1}\nhow {sweet 2} now\nby {spire 1} and {hall 1}\nstill {bright 1}, still {adjective 1}\nall {bell plural 1} now {ring 1}",
    "in the {adjective:bright 1} {noun:hall 1}\n{noun:bell plural 1} {verb:ring intransitive 1} for all\nso {bright 1}, so {adjective:clear 1}\nas {bell plural 1} still {ring 1}\nthrough the {bright 1} {hall 1}\nthey {ring 1} {adverb 2}\nwith {noun:frost 2} near\nby {hall 1} and {noun:spire 1}\nso {clear 1} they {ring 1}\nthrough {frost 2} still\nfor all the {hall 1}\nthe {bell plural 1} all {ring 1}",
  ],
  faithful: [
    "{verb:come intransitive 1}, all you {adjective:true 2} {noun:host plural 1}\n{adjective:glad 1} and {true 2} we {come 1}\n{come 1} to the {glad 1} {noun:star 1}\nwith {true 2} {host plural 1} near\nnow {come 1} to {verb:praise transitive 2} the {star 1}\nall {come 1} to {praise 2} the {star 1}\nwe {come 1} to {praise 2} our {star 1}\nour {true 2} {noun:king 1}",
    "{verb:come intransitive 1} to the {adjective:true 1} {noun:hall 2}\nwhere {noun:star plural 1} and {noun:host 2} {come 1}\nall {star plural 1} are {true 1} here\nwe {come 1} in {true 1} {noun:light 1}\n{come 1} now to {verb:hail transitive 1} our {hall 2}\n{come 1} all to {hail 1} this {hall 2}\nwith {light 1} we {hail 1} our {hall 2}\nin {true 1} {hall 2}",
  ],
  silent: [
    "{adjective:calm 2} the {noun:night 1}\n{adjective:bright 2} the {night 1}\nall is {adjective:still 1}\nall is {adjective:warm 1}\nby the {calm 2} {noun:hearth 1}, in the {warm 1} {night 1}\nunder {bright 2} {noun:star plural 1}, {still 1} and so {warm 1}\n{verb:rest intransitive 1} in our {bright 2} {still 1} {noun:peace 1}\n{rest 1} in this {calm 2} {warm 1} {peace 1}",
    "this {adjective:calm 1} {noun:night 2}\nso {calm 1}, so {adjective:bright 1}\nall is {calm 1}\nall is {bright 1}\nby our {adjective:warm 2} {noun:hearth 1}, through this {night 2}\nbeneath the {bright 1} {noun:star 1}, in this {night 2}\n{verb:rest intransitive 1} near our {warm 2} {calm 1} {noun:peace 1}\n{rest 1} in this {warm 2} {bright 1} {peace 1}",
  ],
  twelve: [
    "on the {adjective:first 1} {noun:day 1} of {noun:yule 2}\nour {adjective:true 1} {noun:kin plural 1} {verb:bring transitive 1} for all\na {noun:bird 2} in a {noun:tree 2}\non the {adjective:fifth 1} {day 1} of {yule 2}\nour {true 1} {kin plural 1} {bring 1} for all\nall {adjective:gold 2} {noun:ring plural 1}\n{adjective:loud 2} {noun:fowl plural 1} here\n{adjective:fine 2} {noun:hen plural 1}\nboth {adjective:soft 2} {noun:dove plural 1}\nand a {bird 2} in a {tree 2}",
    "by this {adjective:first 1} {noun:day 1} of {noun:yule 2}\nthey {verb:bring transitive 1} their {adjective:true 1} {noun:gift plural 1} here\na {noun:bird 2} near our {noun:tree 2}\nby this {adjective:fifth 1} {day 1} of {yule 2}\nthey {bring 1} their {true 1} {gift plural 1} here\nso {adjective:gold 2} {noun:ring plural 1}\nmore {adjective:loud 2} {noun:fowl plural 1}\nour {adjective:fine 1} {noun:hen plural 1}\nboth {adjective:soft 2} {noun:dove plural 1}\nand a {bird 2} near our {tree 2}",
  ],
  frosty: [
    "{adjective:frosty 2} the {noun:snowman 2}\nwas a {adjective:jolly 2} {adjective:happy 2} {noun:soul 1}\nwith a {adjective:corncob 2} {noun:pipe 1} and a {noun:button 2}\nand both {noun:eye plural 1} in {adjective:dark 2} {noun:coal 1}\nthere may be more {noun:magic 2} in this\nthat {adjective:old 1} {noun:silk 1} {noun:hat 1} they {verb:find intransitive 1}\nwhen they {verb:set transitive 1} it on his {adjective:bright 1} {noun:brow 1}\nit shall {verb:dance intransitive 2} in the {noun:snow 1}",
    "{adjective:frosty 2} our {noun:snowman 2}\nis a {adjective:jolly 2} {noun:fellow 2} here\nwith his {noun:pipe 1} and {adjective:corncob 2} {noun:button 2} now\nand his {noun:eye plural 1} of {adjective:dark 2} {noun:coal 1}\nthere was still this {noun:magic 2} in it\nthe {adjective:old 1} {noun:hat 2} they {verb:find intransitive 1}\nwhile they {verb:set transitive 1} it on his {adjective:bright 1} {noun:brow 1}\nthey will {verb:dance intransitive 2} through our {noun:snow 1}",
  ],
  rudolph: [
    "{noun:rudolph 2} the {adjective:red 2} {noun:reindeer 2}\nwith a very {adjective:shiny 2} {noun:nose 1}\nand if you {adverb:ever 2} {verb:see transitive 1} it\nyou may {adverb:even 2} {verb:say intransitive 1} it {verb:glow present intransitive 1}\nthen once in the {adjective:foggy 2} {noun:eve 1}\nour {noun:santa 2} will {verb:call intransitive 1}\n{rudolph 2} with your {nose 1} so {adjective:bright 1}\nyou will {verb:guide transitive 1} our {noun:sleigh 1} {adverb:tonight 2}",
    "{noun:rudolph 2} this {adjective:red 2} {noun:reindeer 2}\nby his very {adjective:shiny 2} {noun:nose 1}\nwhen we {adverb:ever 2} {verb:see transitive 1} it near\nall will {adverb:even 2} {verb:say intransitive 1} it {verb:glow present intransitive 1}\nthen on this {adjective:foggy 2} {noun:eve 1} here\nthe {noun:santa 2} shall {verb:call intransitive 1}\n{rudolph 2} with your {nose 1} so {adjective:bright 1}\nwe shall {verb:guide transitive 1} this {noun:sleigh 1} {adverb:tonight 2}",
  ],
};

export const YULE_FOLKLORE_GRAMMAR: GrammarRules = {
  feast: [
    "The Feast of St. {noun:patron 2} of {noun:parish 2}",
    "The Vigil of the {adjective:patronAdj 2} {noun:parish 2}",
    "The Twelfth {noun:patron 2} of {noun:parish 2}",
    "The Winter Convocation of {adjective:patronAdj 2} {noun:parish plural 2}",
    "The Solemnity of Great {noun:patron 2} ({noun:parish 2} Rite)",
  ],
  honorific: [
    "High {noun:office 2} of the {noun:order 2}",
    "Arch-Warden of the {adjective:officeAdj 2} {noun:order 2}",
    "First {noun:office 2} of the Winter {noun:order 2}",
    "Keeper of the {adjective:officeAdj 1} {noun:order 2}",
    "Provisional {noun:office 2} of {noun:order 2} Hall",
  ],
  dish: [
    "Boiled {noun:mainDish 2} in {adjective:glaze 1} {noun:broth 1} suet",
    "Potted {noun:mainDish 2} with pickled {noun:broth plural 1}",
    "Spiced {noun:mainDish 2} pudding, flamed in {noun:broth 1}",
    "Salted {noun:mainDish 2} loaf and {adjective:glaze 1} {noun:broth 1} gravy",
    "Cold {noun:mainDish 2} pie with {noun:broth 1} crust",
  ],
  dishNote: [
    "Served lukewarm in pewter after the third {emblem}; politely declined twice before tasting.",
    "Prepared three days in advance and kept beside the {emblem} until frost sets the {adjective 2} glaze.",
    "Portioned strictly by seniority; the eldest guest retains a {adjective 1} {emblem} skewer as a keepsake.",
    "Traditionally eaten standing near the hearth while a junior clerk {verb present intransitive 2} over the parish almanac.",
    "Considered unlucky to finish before midnight or to {verb transitive 2} before strangers.",
  ],
  decreeOpener: [
    "By winter ordinance",
    "By parish statute of the solstice",
    "Under seal of the hearth committee",
    "By unanimous resolution of the choir loft",
  ],
  decreeCloser: [
    "shall {verb transitive 1} the {emblem} with modest cheer and adequate gravy.",
    "shall sing in strict three-part harmony until every {emblem} fails.",
    "shall inspect every {adjective 1} lantern before supper.",
    "shall keep the {adjective 2} vigil with full ceremonial gravity and no further explanation.",
  ],
};

const MAX_LEXICON_CACHE = 12;
const lexiconCache = new Map<string, Lexicon>();

export function getYuleLexicon(seed: number, morph: boolean, size: "standard" | "expanded" = "standard"): Lexicon {
  const key = `${seed}:${morph ? "some" : "few"}:${size}`;
  const existing = lexiconCache.get(key);
  if (existing) {
    lexiconCache.delete(key);
    lexiconCache.set(key, existing);
    return existing;
  }

  const lexicon = createLexicon({
    seed,
    generator,
    sizes: size === "standard"
      ? { noun: 30, verb: 24, adjective: 22, adverb: 8 }
      : { noun: 90, verb: 72, adjective: 66, adverb: 24 },
    suffixes: morph ? "some" : "few",
  });

  lexiconCache.set(key, lexicon);
  if (lexiconCache.size > MAX_LEXICON_CACHE) {
    const oldest = lexiconCache.keys().next().value;
    if (oldest !== undefined) lexiconCache.delete(oldest);
  }
  return lexicon;
}

export function writeYuleGrammar(
  lexicon: Lexicon,
  grammar: GrammarRules,
  options: {
    readonly seed: number;
    readonly start: string;
    readonly names?: Readonly<Record<string, string>>;
  },
): GrammarWriteResult {
  return write(lexicon, grammar, options) as GrammarWriteResult;
}

export function checkYuleGrammar(
  grammar: GrammarRules = YULE_GRAMMAR,
  start: readonly string[] = [
    "deck",
    "jingle",
    "bells",
    "faithful",
    "silent",
    "twelve",
    "frosty",
    "rudolph",
  ],
) {
  return checkGrammar(grammar, { start: [...start] });
}

export function soundToChimeraSyllable(
  onset: readonly string[],
  rime: readonly string[],
  text: string,
  wordEnd: boolean,
  phraseEnd: boolean,
): ChimeraSyllable {
  const narrowOnset = toNarrowPhones(onset.map((sound) => ({ sound, slot: "onset" })));
  const narrowRime = toNarrowPhones(
    rime.map((sound) => ({ sound, slot: VOWEL_START_RE.test(sound) ? "nucleus" : "coda" })),
  );

  const nucleusParts: string[] = [];
  const codaPhones: string[] = [];
  let inNucleus = true;
  for (const phone of narrowRime) {
    if (inNucleus && VOWEL_START_RE.test(phone.sound)) {
      nucleusParts.push(phone.sound);
    } else {
      inNucleus = false;
      codaPhones.push(phone.sound);
    }
  }

  const onsetSegs: Segment[] = narrowOnset.map((phone) => ({ ipa: phone.sound }));
  const nucleusSeg: Segment = { ipa: nucleusParts.join("") || "ə" };
  const codaSegs: Segment[] = codaPhones.map((ipa) => ({ ipa }));

  return {
    text,
    onset: onsetSegs,
    nucleus: nucleusSeg,
    coda: codaSegs,
    wordEnd,
    phraseEnd,
  };
}

export function functionWordToChimeraSyllable(
  syl: FunctionWordSyllable,
  text: string,
  wordEnd: boolean,
  phraseEnd: boolean,
): ChimeraSyllable {
  return {
    text,
    onset: syl.onset.map((ipa) => ({ ipa })),
    nucleus: { ipa: syl.nucleus || "ə" },
    coda: syl.coda.map((ipa) => ({ ipa })),
    wordEnd,
    phraseEnd,
  };
}
