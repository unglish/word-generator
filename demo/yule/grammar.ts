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
  should: mono("should", "ʃʊd", ["ʃ"], "ʊ", ["d"]),
  have: mono("have", "hæv", ["h"], "æ", ["v"]),
  two: mono("two", "tu", ["t"], "u", []),
  since: mono("since", "sɪns", ["s"], "ɪ", ["n", "s"]),
  than: mono("than", "ðæn", ["ð"], "æ", ["n"]),
  us: mono("us", "ʌs", [], "ʌ", ["s"]),
  my: mono("my", "maɪ", ["m"], "aɪ", []),
  ours: mono("ours", "aʊɹz", [], "aʊ", ["ɹ", "z"]),
  yours: mono("yours", "jɔɹz", ["j"], "ɔ", ["ɹ", "z"]),
  yet: mono("yet", "jɛt", ["j"], "ɛ", ["t"]),
  once: mono("once", "wʌns", ["w"], "ʌ", ["n", "s"]),
  never: {
    ipa: "ˈnɛ.vɚ",
    syllables: [
      { text: "ne", onset: ["n"], nucleus: "ɛ", coda: [] },
      { text: "ver", onset: ["v"], nucleus: "ɝ", coda: [] },
    ],
  },
  about: {
    ipa: "ə.ˈbaʊt",
    syllables: [
      { text: "a", onset: [], nucleus: "ə", coda: [] },
      { text: "bout", onset: ["b"], nucleus: "aʊ", coda: ["t"] },
    ],
  },
  between: {
    ipa: "bɪ.ˈtwin",
    syllables: [
      { text: "be", onset: ["b"], nucleus: "ɪ", coda: [] },
      { text: "tween", onset: ["t", "w"], nucleus: "i", coda: ["n"] },
    ],
  },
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
  // Each carol starts from its own rule. A rule written #name# is one verse
  // or chorus; the carols in carols.ts repeat a chorus with the same words,
  // so a chorus appears here once. Every line has as many syllables as its
  // phrase has notes, which the tests check for every choice of rule.
  deck: [
    "#deckHall#\n#deckBough#\n#deckBerry#",
    "#deckBough#\n#deckBerry#\n#deckHall#",
    "#deckBerry#\n#deckHall#\n#deckBough#",
  ],
  deckHall:
    "{verb:deck transitive 1} the {noun:hall 1} with {noun:bough plural 1} of {noun:holly 2}\nnow we {deck 1} our {hall 1} with {holly 2}\nin our {adjective:jolly 2} {noun:garb 1} we {verb:gather intransitive 1} near\nby the {hall 1} we {gather 1} with {holly 2}",
  deckBough:
    "in our {adjective:jolly 2} {noun:hall 1} of {noun:holly 2}\nwe shall {verb:deck transitive 1} the {jolly 2} {holly 2}\nall our {noun:bough plural 1} and {noun:cloak plural 1} are {jolly 2}\nwe still {deck 1} the {hall 1} with {holly 2}",
  deckBerry:
    "by the {noun:hall 1} the {adjective:jolly 2} {noun:berry 1} {verb:shine present intransitive 1}\nnow the {jolly 2} {hall 1} shall {verb:ring intransitive 1} here\nwith our {noun:bough plural 1} we {verb:gather intransitive 1} in the {hall 1}\nstill the {jolly 2} {berry 1} {shine present 1} for all",
  jingle: ["#jingleDash#\n#jingleChorus#\n#jingleFrost#", "#jingleFrost#\n#jingleChorus#\n#jingleDash#"],
  jingleDash:
    "{verb:dash intransitive 2} through the {noun:snow 1}\nin a {adjective:bright 1} and {adjective:jolly 2} {noun:sleigh 1}\nby the {noun:field plural 1} we {verb:go intransitive 1}\n{verb:laugh intransitive 2} all the {noun:way 1}\n{noun:bell plural 1} on {noun:harness 2} {verb:ring intransitive 1}\nand our {noun:heart plural 1} are {bright 1}\nhow {adjective:merry 2} it is to {verb:ride intransitive 1} and {verb:sing intransitive 1}\n{adjective:sleighing 2} {noun:song 1} {adverb:tonight 2}",
  jingleFrost:
    "through {adjective:cold 1} {noun:frost 1} we {verb:ride intransitive 1}\nin this {adjective:jolly 2} {noun:sleigh 1} so {adjective:fine 1}\nnear the {noun:field plural 1} we {ride 1}\nso {cold 1} all the {noun:way 1}\nall the {noun:bell plural 1} now {verb:ring intransitive 1}\non this {cold 1} {noun:night 1} here\nwe will {ride 1} and {verb:sing intransitive 1} so {adjective:merry 2} now\non our {jolly 2} {sleigh 1}",
  jingleChorus: [
    "{verb:chime intransitive 2} {noun:bell plural 1}, {chime 2} {bell plural 1}\n{chime 2} all the {noun:way 1}\nhow {adjective:merry 2} it is to {verb:ride intransitive 1} in a\n{merry 2} {adjective:jolly 2} {noun:sleigh 1} now\nin our {jolly 2} {sleigh 1}",
    "{verb:jingle intransitive 2} {noun:bell plural 1}, {jingle 2} {bell plural 1}\n{jingle 2} through the {noun:snow 1}\nso {adjective:merry 2} it is to {verb:ride intransitive 1} in a\n{adjective:bright 1} {adjective:jolly 2} {noun:sleigh 1} {adverb 2}\nin the {jolly 2} {sleigh 1}",
  ],
  bells: [
    "#bellsRing#\n#bellsHark#\n#bellsGay#\n#bellsMerry#\n#bellsSend#\n#bellsDing#",
    "#bellsClear#\n#bellsHark#\n#bellsGay#\n#bellsMerry#\n#bellsSend#\n#bellsDing#",
  ],
  bellsRing:
    "the {adjective:bright 1} {noun:bell plural 1} {verb:ring intransitive 1}, {adjective:sweet 2} {bell plural 1} {ring 1}\nall {noun:hall plural 1} are {bright 1} while {bell plural 1} still {ring 1}\n{sweet 2} and {bright 1}, near the {bright 1} {noun:spire 1}\nfrom {hall plural 1} they {ring 1}, in {noun:frost 1} they {ring 1}\nhow {sweet 2} now, by {spire 1} and {hall 1}\nstill {bright 1}, still {adjective 1}, all {bell plural 1} now {ring 1}\n{verb:chime intransitive 2} {adverb 2}, the {bell plural 1} {chime 2}\n{sweet 2} and {adjective:clear 1}, they {ring 1} for all",
  bellsClear:
    "{adjective:sweet 2} {noun:bell plural 1} {verb:ring intransitive 1}, so {adjective:clear 1} they {ring 1}\nthey {ring 1} for all, through {noun:hall plural 1} so {clear 1}\nthe {noun:frost 1} is {adjective:bright 1}, the {noun:spire 1} is {bright 1}\nwith {bell plural 1} so {sweet 2}, they {ring 1} here\nby {spire 1} and {hall 1} the {bell plural 1} still {ring 1}\nso {bright 1}, so {clear 1}, as {bell plural 1} still {ring 1}\nthrough {frost 1} and {noun:snow 1}, the {bell plural 1} {verb:chime intransitive 2}\n{sweet 2} {bell plural 1} {chime 2} for the {hall 1}",
  bellsHark:
    "now {verb:hark intransitive 1} the {noun:bell plural 1}, they {verb:ring intransitive 1} for all\nthrough {noun:hill plural 1} and {noun:dale plural 1} the {bell plural 1} now {ring 1}",
  bellsGay:
    "so {adjective:gay 2} they {verb:ring intransitive 1} while the {noun:folk plural 2} {verb:sing intransitive 1}\nall {noun:song plural 1} of {adjective:good 1} {noun:cheer 1}, {noun:yule 2} is here",
  bellsMerry: "{adjective:merry 2} {merry 2} {merry 2}, {merry 2} {noun:yule 2}",
  bellsSend:
    "on, on they {verb:send intransitive 1}, on without {noun:end 1}\ntheir {adjective:joyful 2} {noun:tone 1} to every {noun:home 1}",
  bellsDing: "{noun:ding 1}\n{ding 1} {noun:dong 1} {ding 1} {dong 1}",
  faithful: [
    "#faithfulCome#\n#faithfulRefrain#\n#faithfulSing#",
    "#faithfulSing#\n#faithfulRefrain#\n#faithfulCome#",
  ],
  faithfulCome:
    "{verb:come intransitive 1}, all you {adjective:true 2} {noun:host plural 1}\n{adjective:glad 1} and {true 2} we {come 1}\n{come 1} you, {come 1} you, now to the {glad 1} {noun:city 2} here\n{come 1} and {verb:behold transitive 2} it\nall the {noun:king 1} of all the {host plural 1}",
  faithfulSing:
    "{verb:sing intransitive 1}, all you {adjective:bright 2} {noun:choir plural 1}\n{sing 1} now in {adjective:glad 1} {noun:joy 2}\n{sing 1}, all you {noun:host plural 1}, now in the {noun:hall plural 1} of {noun:heaven 2}\n{verb:glory intransitive 2} in the {noun:height 1}\n{glory 2} to the {noun:king 1} {adverb:above 2}",
  faithfulRefrain: [
    "now {verb:come intransitive 1}, we will {verb:adore transitive 2} it\nour {adjective:true 2} {noun:lord 1}",
    "we {verb:come intransitive 1} to {verb:adore transitive 2} the {noun:king 1}\nthe {adjective:holy 2} {noun:lord 1}",
  ],
  silent: [
    "#silentCalm#\n#silentHush#\n#silentDawn#",
    "#silentHush#\n#silentDawn#\n#silentCalm#",
    "#silentDawn#\n#silentCalm#\n#silentHush#",
  ],
  silentCalm:
    "{adjective:calm 2} the {noun:night 1}\n{adjective:bright 2} the {night 1}\nall is {adjective:still 1}\nall is {adjective:warm 1}\nby the {calm 2} {noun:hearth 1}, in the {warm 1} {night 1}\nunder {bright 2} {noun:star plural 1}, {still 1} and so {warm 1}\n{verb:rest intransitive 1} in our {bright 2} {still 1} {noun:peace 1}\n{rest 1} in this {calm 2} {warm 1} {peace 1}",
  silentHush:
    "this {adjective:hush 1} {noun:eve 2}\nso {hush 1}, so {adjective:clear 1}\nall is {hush 1}\nall is {clear 1}\nby our {adjective:mild 2} {noun:hearth 1}, through this {eve 2}\nbeneath the {clear 1} {noun:light 1}, in this {eve 2}\n{verb:rest intransitive 1} near our {mild 2} {hush 1} {noun:peace 1}\n{rest 1} in this {mild 2} {clear 1} {peace 1}",
  silentDawn:
    "{adjective:holy 2} the {noun:dawn 1}\n{adjective:gentle 2} the {dawn 1}\nall is {adjective:soft 1}\nall is {adjective:new 1}\nfrom the {gentle 2} {noun:sky 1}, with the {soft 1} {noun:snow 1}\n{holy 2} {noun:glow plural 1} {verb:shine present intransitive 1} so {new 1} and so {soft 1}\n{verb:sleep intransitive 1} in our {holy 2} {new 1} {noun:peace 1}\n{sleep 1} in this {gentle 2} {soft 1} {peace 1}",
  // Days one to five, then the twelfth. A gift keeps its words each day.
  twelve:
    "on the {adjective:first 1} {noun:day 1} of {noun:yule 2}\nour {adjective:true 1} {noun:kin plural 1} {verb:bring intransitive 1} for all\na {noun:bird 2} in a {noun:tree 2} here\non the {adjective:second 2} {day 1} of {yule 2}\nboth {adjective:soft 2} {noun:dove plural 1}\nand a {bird 2} in a {tree 2} here\non the {adjective:third 1} {day 1} of {yule 2}\n{adjective:fine 2} {noun:hen plural 1} here\non the {adjective:fourth 1} {day 1} of {yule 2}\n{adjective:loud 2} {noun:fowl plural 1} near\non the {adjective:fifth 1} {day 1} of {yule 2}\nall {adjective:gold 2} {noun:ring plural 1}\nand {loud 2} {fowl plural 1} near\n{fine 2} {hen plural 1}\nboth {soft 2} {dove plural 1} here\non the {adjective:twelfth 1} {day 1} of {yule 2}\n{noun:drummer plural 2} {verb:drum present intransitive 2} now\n{noun:piper plural 2} {verb:pipe present intransitive 2} here\nall {noun:lord plural 1} {verb:leap present intransitive 2} here\n{noun:lady plural 2} {verb:dance present intransitive 2} near\n{noun:maid plural 2} {verb:milk present intransitive 2} still\n{noun:swan plural 2} {verb:swim present intransitive 2} there\n{noun:goose plural 2} {verb:lay present intransitive 2} now",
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
