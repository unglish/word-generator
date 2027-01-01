import { describe, expect, it } from "vitest";
import { englishConfig } from "../../config/english.js";
import { suffixJoiner } from "../../test-support/suffix-joiner.js";

/**
 * What the English suffix rules should do, as words: a root, how it sounds, a
 * suffix and the whole word. Where the suffix changes the root's sounds or main
 * stress, or might wrongly change them, the root as it sounds in that word
 * comes last. The rules in `config/english-suffixes.ts` say how; this says
 * whether that is English. Use a real word if there is one.
 */
type Row = [root: string, sounds: string, suffix: string, word: string, joined?: string];

const REAL_WORDS: Record<string, Row[]> = {
  "a final consonant doubles after a stressed short vowel": [
    ["stop", "ˈstɑp", "ed", "stopped"],
    ["commit", "kə.ˈmɪt", "ed", "committed"],
    ["kidnap", "ˈkɪd.ˌnæp", "ed", "kidnapped"],
    ["prefer", "prɪ.ˈfɚ", "ed", "preferred"],
    ["star", "ˈstɑr", "ing", "starring"],
    ["regret", "rɪ.ˈgrɛt", "able", "regrettable"],
    ["big", "ˈbɪg", "est", "biggest"],
    ["rob", "ˈrɑb", "ery", "robbery"],
    ["shrub", "ˈʃrʌb", "ery", "shrubbery"],
    ["gas", "ˈgæs", "ed", "gassed"],
    ["whiz", "ˈwɪz", "ing", "whizzing"],
    ["quit", "ˈkwɪt", "ing", "quitting"],
    ["equip", "ɪ.ˈkwɪp", "ed", "equipped"],
    ["quiz", "ˈkwɪz", "er", "quizzer"],
    ["up", "ˈʌp", "ed", "upped"],
    ["in", "ˈɪn", "er", "inner"],
  ],
  "and stays single otherwise": [
    ["visit", "ˈvɪ.zɪt", "ed", "visited"],
    ["gallop", "ˈgæ.ləp", "ed", "galloped"],
    ["offer", "ˈɔ.fɚ", "ed", "offered"],
    ["seat", "ˈsi:t", "ing", "seating"],
    ["banquet", "ˈbæŋ.kwət", "ed", "banqueted"],
    ["conquer", "ˈkɑŋ.kɚ", "ing", "conquering"],
    ["help", "ˈhɛlp", "er", "helper"],
    ["fix", "ˈfɪks", "ed", "fixed"],
    ["cat", "ˈkæt", "s", "cats"],
    ["ship", "ˈʃɪp", "ment", "shipment"],
    ["vandal", "ˈvæn.dəl", "ism", "vandalism"],
    ["guard", "ˈgɑrd", "ian", "guardian"],
  ],
  "it also doubles before -al": [
    ["rebut", "rɪ.ˈbʌt", "al", "rebuttal"],
    ["acquit", "ə.ˈkwɪt", "al", "acquittal"],
    ["glot", "ˈglɑt", "al", "glottal"],
    ["mam", "ˈmæm", "al", "mammal"],
    ["colos", "kə.ˈlɑs", "al", "colossal"],
  ],
  "but not after e before d or t, or where -al moves the stress away": [
    ["med", "ˈmɛd", "al", "medal"],
    ["pet", "ˈpɛt", "al", "petal"],
    ["glob", "ˈgləʊb", "al", "global"],
    ["chor", "ˈkɔr", "al", "choral"],
    ["hexagon", "ˈhɛk.sə.ˌgɑn", "al", "hexagonal", "hɛk.ˈsə.gɑn"],
  ],
  "a silent e drops before a vowel, and stops the doubling": [
    ["hope", "ˈhəʊp", "ing", "hoping"],
    ["come", "ˈkʌm", "ing", "coming"],
    ["rehearse", "rɪ.ˈhɚs", "ing", "rehearsing"],
    ["cure", "ˈkjɚ", "ing", "curing"],
    ["intrigue", "ɪn.ˈtri:g", "ing", "intriguing"],
    ["type", "ˈtaɪp", "ist", "typist"],
    ["bake", "ˈbeɪk", "ery", "bakery"],
    ["machine", "mə.ˈʃi:n", "ery", "machinery"],
    ["adventure", "əd.ˈvɛn.tʃɚ", "ous", "adventurous"],
    ["hope", "ˈhəʊp", "ful", "hopeful"],
    ["move", "ˈmuv", "ment", "movement"],
  ],
  "an e that keeps c or g soft stays before a and o": [
    ["change", "ˈtʃeɪndʒ", "able", "changeable"],
    ["courage", "ˈkʌ.rɪdʒ", "ous", "courageous"],
    ["notice", "ˈnəʊ.tɪs", "able", "noticeable"],
    ["change", "ˈtʃeɪndʒ", "ing", "changing"],
    ["notice", "ˈnəʊ.tɪs", "ed", "noticed"],
    ["race", "ˈreɪs", "ial", "racial"],
  ],
  "an e that is part of a vowel merges only with another e": [
    ["agree", "ə.ˈgri:", "ed", "agreed"],
    ["referee", "ˌrɛ.fɚ.ˈri:", "ed", "refereed"],
    ["free", "ˈfri:", "er", "freer"],
    ["die", "ˈdaɪ", "ed", "died"],
    ["agree", "ə.ˈgri:", "ing", "agreeing"],
    ["agree", "ə.ˈgri:", "able", "agreeable"],
    ["toe", "ˈtəʊ", "ing", "toeing"],
    ["dye", "ˈdaɪ", "ing", "dyeing"],
  ],
  "y becomes i after a consonant, except before i": [
    ["carry", "ˈkæ.ri:", "ed", "carried"],
    ["mystify", "ˈmɪ.stɪ.ˌfaɪ", "ed", "mystified"],
    ["carry", "ˈkæ.ri:", "s", "carries"],
    ["happy", "ˈhæ.pi:", "ness", "happiness"],
    ["glory", "ˈglɔ.ri:", "ous", "glorious"],
    ["try", "ˈtraɪ", "al", "trial"],
    ["carry", "ˈkæ.ri:", "ing", "carrying"],
    ["play", "ˈpleɪ", "ed", "played"],
    ["play", "ˈpleɪ", "s", "plays"],
  ],
  "y for a stressed \"eye\" stays before a consonant": [
    ["shy", "ˈʃaɪ", "ness", "shyness"],
    ["dry", "ˈdraɪ", "ness", "dryness"],
    ["sly", "ˈslaɪ", "ly", "slyly"],
    ["sky", "ˈskaɪ", "less", "skyless"],
    ["happy", "ˈhæ.pi:", "ly", "happily"],
    ["shy", "ˈʃaɪ", "ed", "shied"],
    ["dry", "ˈdraɪ", "er", "drier"],
    ["sky", "ˈskaɪ", "s", "skies"],
  ],
  "plural -s": [
    ["dog", "ˈdɔg", "s", "dogs"],
    ["make", "ˈmeɪk", "s", "makes"],
    ["bus", "ˈbʌs", "s", "buses"],
    ["box", "ˈbɑks", "s", "boxes"],
    ["change", "ˈtʃeɪndʒ", "s", "changes"],
    ["nose", "ˈnəʊz", "s", "noses"],
    ["prize", "ˈpraɪz", "s", "prizes"],
    ["tree", "ˈtri:", "s", "trees"],
  ],
  "a hard c takes k before e, i and y": [
    ["panic", "ˈpæ.nɪk", "ed", "panicked"],
    ["traffic", "ˈtræ.fɪk", "er", "trafficker"],
    ["medic", "ˈmɛ.dɪk", "al", "medical"],
  ],
  "a weak -ic softens before a Latin i, and other k sounds do not": [
    ["critic", "ˈkrɪ.tɪk", "ize", "criticize", "ˈkrɪ.tɪs"],
    ["critic", "ˈkrɪ.tɪk", "ism", "criticism", "ˈkrɪ.tɪs"],
    ["public", "ˈpʌ.blɪk", "ist", "publicist", "ˈpʌ.blɪs"],
    ["monarch", "ˈmɑ.ˌnɑrk", "ist", "monarchist", "ˈmɑ.nɑrk"],
  ],
  "a root's double letter never makes three": [
    ["full", "ˈfʊl", "ly", "fully"],
    ["full", "ˈfʊl", "ness", "fullness"],
    ["cool", "ˈkul", "ly", "coolly"],
    ["thin", "ˈθɪn", "ness", "thinness"],
  ],
  "-le becomes -ul before -ous": [
    ["fable", "ˈfeɪ.bəl", "ous", "fabulous"],
    ["miracle", "ˈmɪ.rə.kəl", "ous", "miraculous"],
    ["cycle", "ˈsaɪ.kəl", "ist", "cyclist"],
  ],
  "-le after a consonant drops before -ly": [
    ["gentle", "ˈdʒɛn.təl", "ly", "gently"],
    ["simple", "ˈsɪm.pəl", "ly", "simply"],
    ["terrible", "ˈtɛ.rə.bəl", "ly", "terribly"],
    ["sole", "ˈsəʊl", "ly", "solely"],
    ["agile", "ˈæ.dʒəl", "ly", "agilely"],
    ["settle", "ˈsɛ.təl", "ment", "settlement"],
  ],
  "a weak -ic takes -al before -ly": [
    ["basic", "ˈbeɪ.sɪk", "ly", "basically"],
    ["frantic", "ˈfræn.tɪk", "ly", "frantically"],
    ["chic", "ˈʃi:k", "ly", "chicly"],
    ["sick", "ˈsɪk", "ly", "sickly"],
  ],
  "a k sound is written c before -tion": [
    ["suck", "ˈsʌk", "tion", "suction"],
  ],
  "-ity softens k and shortens a long vowel": [
    ["public", "ˈpʌ.blɪk", "ity", "publicity", "pʌ.ˈblɪs"],
    ["opaque", "əʊ.ˈpeɪk", "ity", "opacity", "əʊ.ˈpæs"],
    ["divine", "dɪ.ˈvaɪn", "ity", "divinity", "dɪ.ˈvɪn"],
    ["vain", "ˈveɪn", "ity", "vanity", "ˈvæn"],
    ["grave", "ˈgreɪv", "ity", "gravity", "ˈgræv"],
    ["chaste", "ˈtʃeɪst", "ity", "chastity", "ˈtʃæst"],
    ["serene", "sə.ˈri:n", "ity", "serenity", "sə.ˈrɛn"],
    ["verbose", "vɚ.ˈbəʊs", "ity", "verbosity", "vɚ.ˈbɑs"],
    ["immune", "ɪ.ˈmjun", "ity", "immunity", "ɪ.ˈmjun"],
    ["active", "ˈæk.tɪv", "ity", "activity", "æk.ˈtɪv"],
  ],
};

/** Spellings the generator writes that no English root shows. */
const INVENTED_WORDS: Record<string, Row[]> = {
  "a final s for a z sound doubles as zz": [
    ["tres", "ˈtrɛz", "ed", "trezzed"],
    ["tres", "ˈtrɛz", "s", "trezzes"],
    ["pos", "ˈpəʊz", "ed", "posed"],
    ["tabis", "ˈtæ.bɪz", "ed", "tabised"],
  ],
  "spelling and sound both decide the doubling": [
    ["bat", "ˈbeɪt", "ed", "bated"],
    ["tac", "ˈteɪk", "ed", "taked"],
    ["beas", "ˈbɛs", "ed", "beased"],
  ],
  "a final c takes k, or ck after one short vowel letter": [
    ["tac", "ˈtæk", "ing", "tacking"],
    ["ac", "ˈæk", "ing", "acking"],
    ["tac", "ˈtæk", "able", "tackable"],
    ["chic", "ˈʃi:k", "ism", "chikism"],
    ["moce", "ˈməʊk", "ing", "mocing"],
    ["miereac", "ˈmi:.rɛk", "ed", "miereaked"],
    ["zinc", "ˈzɪŋk", "er", "zinker"],
    ["fac", "ˈfeɪs", "ing", "facing"],
  ],
  "-re for a final r sound": [
    ["temre", "ˈtɛ.mɚ", "est", "temerest"],
    ["mabre", "mə.ˈbɚ", "ing", "maberring"],
    ["acre", "ˈeɪ.kɚ", "ed", "acred"],
    ["acre", "ˈeɪ.kɚ", "ing", "acreing"],
  ],
  "double letters before -tion, -sion, -ful and -less": [
    ["puppapp", "ˈpʌ.pæp", "tion", "puppaption"],
    ["mannell", "ˈmæ.nəl", "sion", "mannelsion"],
    ["press", "ˈprɛs", "sion", "pression"],
    ["staff", "ˈstæf", "ful", "stafful"],
    ["skill", "ˈskɪl", "less", "skilless"],
  ],
  "other k sounds before a Latin i": [
    ["rack", "ˈreɪk", "ity", "racity", "ˈræs"],
    ["rakh", "ˈreɪk", "ity", "racity", "ˈræs"],
    ["brick", "ˈbrɪk", "ize", "brickize", "ˈbrɪk"],
  ],
};

const join = suffixJoiner(englishConfig);

describe.each([...Object.entries(REAL_WORDS), ...Object.entries(INVENTED_WORDS)])("%s", (_rule, rows) => {
  it.each(rows)("%s /%s/ + %s = %s", (root, sounds, suffix, word, joined) => {
    expect(join(root, sounds, suffix)).toMatchObject(joined ? { word, joined } : { word });
  });
});
