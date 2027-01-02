import { describe, expect, it } from "vitest";
import { britishEnglishConfig } from "../../config/british-english.js";
import { englishConfig } from "../../config/english.js";
import { affixJoiner, readSounds } from "../../test-support/sounds.js";
import { readFinalE } from "./final-e.js";

/**
 * What the English affix rules should do, as words: a root and how it sounds,
 * its affixes, and the whole word. How the word sounds comes last where the
 * affix changes the root, or might wrongly change it, and where the affix has
 * more than one sound. The rules in `config/english-suffixes.ts` say how; this
 * says whether that is English. Use a real word if there is one.
 */
type Rules = Record<string, string[]>;

const REAL_WORDS: Rules = {
  "a final consonant doubles after a stressed short vowel": [
    "stop ˈstɑp + ed = stopped ˈstɑpt", "commit kə.ˈmɪt + ed = committed kə.ˈmɪt.ɪd", "kidnap ˈkɪd.ˌnæp + ed = kidnapped",
    "prefer prɪ.ˈfɚ + ed = preferred", "star ˈstɑr + ing = starring", "regret rɪ.ˈgrɛt + able = regrettable", "big ˈbɪg + est = biggest",
    "rob ˈrɑb + ery = robbery ˈrɑb.ɚ.i:", "shrub ˈʃrʌb + ery = shrubbery", "gas ˈgæs + ed = gassed", "whiz ˈwɪz + ing = whizzing",
    "quit ˈkwɪt + ing = quitting", "equip ɪ.ˈkwɪp + ed = equipped", "quiz ˈkwɪz + er = quizzer", "up ˈʌp + ed = upped", "in ˈɪn + er = inner",
  ],
  "and stays single otherwise": [
    "visit ˈvɪ.zɪt + ed = visited", "gallop ˈgæ.ləp + ed = galloped", "offer ˈɔ.fɚ + ed = offered", "seat ˈsi:t + ing = seating",
    "banquet ˈbæŋ.kwət + ed = banqueted", "conquer ˈkɑŋ.kɚ + ing = conquering", "help ˈhɛlp + er = helper", "fix ˈfɪks + ed = fixed",
    "cat ˈkæt + s = cats ˈkæts", "ship ˈʃɪp + ment = shipment", "vandal ˈvæn.dəl + ism = vandalism", "guard ˈgɑrd + ian = guardian",
  ],
  "it also doubles before -al": [
    "rebut rɪ.ˈbʌt + al = rebuttal rɪ.ˈbʌt.əl", "acquit ə.ˈkwɪt + al = acquittal", "glot ˈglɑt + al = glottal", "mam ˈmæm + al = mammal",
    "colos kə.ˈlɑs + al = colossal",
  ],
  "but not after e before d or t, or where -al moves the stress away": [
    "med ˈmɛd + al = medal", "pet ˈpɛt + al = petal", "glob ˈgləʊb + al = global", "chor ˈkɔr + al = choral",
    "hexagon ˈhɛk.sɪ.ˌgɑn + al = hexagonal hɛk.ˈsɪ.gɑn.əl",
  ],
  "a silent e drops before a vowel, and stops the doubling": [
    "hope ˈhəʊp + ing = hoping", "come ˈkʌm + ing = coming", "rehearse rɪ.ˈhɚs + ing = rehearsing", "cure ˈkjɚ + ing = curing",
    "intrigue ɪn.ˈtri:g + ing = intriguing", "type ˈtaɪp + ist = typist", "bake ˈbeɪk + ery = bakery", "machine mə.ˈʃi:n + ery = machinery",
    "adventure əd.ˈvɛn.tʃɚ + ous = adventurous", "hope ˈhəʊp + ful = hopeful", "move ˈmuv + ment = movement", "exile ˈɛg.zaɪl + al = exilal",
  ],
  "an e that keeps c or g soft stays before a and o": [
    "change ˈtʃeɪndʒ + able = changeable", "courage ˈkʌ.rɪdʒ + ous = courageous", "notice ˈnəʊ.tɪs + able = noticeable",
    "change ˈtʃeɪndʒ + ing = changing", "notice ˈnəʊ.tɪs + ed = noticed", "race ˈreɪs + ial = racial",
  ],
  "an e that is part of a vowel merges only with another e": [
    "agree ə.ˈgri: + ed = agreed", "referee ˌrɛ.fɚ.ˈri: + ed = refereed", "free ˈfri: + er = freer", "die ˈdaɪ + ed = died",
    "agree ə.ˈgri: + ing = agreeing ə.ˈgri:.ɪŋ", "agree ə.ˈgri: + able = agreeable ə.ˈgri:.ə.bəl", "toe ˈtəʊ + ing = toeing", "dye ˈdaɪ + ing = dyeing",
  ],
  "y becomes i after a consonant, except before i": [
    "carry ˈkæ.ri: + ed = carried ˈkæ.ri:d", "mystify ˈmɪ.stɪ.ˌfaɪ + ed = mystified", "carry ˈkæ.ri: + s = carries ˈkæ.ri:z",
    "happy ˈhæ.pi: + ness = happiness", "glory ˈglɔ.ri: + ous = glorious", "try ˈtraɪ + al = trial", "carry ˈkæ.ri: + ing = carrying",
    "play ˈpleɪ + ed = played", "play ˈpleɪ + s = plays ˈpleɪz",
  ],
  "y for a stressed \"eye\" stays before a consonant": [
    "shy ˈʃaɪ + ness = shyness", "dry ˈdraɪ + ness = dryness", "sly ˈslaɪ + ly = slyly", "sky ˈskaɪ + less = skyless",
    "happy ˈhæ.pi: + ly = happily", "shy ˈʃaɪ + ed = shied", "dry ˈdraɪ + er = drier", "sky ˈskaɪ + s = skies",
  ],
  "plural -s": [
    "dog ˈdɔg + s = dogs ˈdɔgz", "make ˈmeɪk + s = makes ˈmeɪks", "bus ˈbʌs + s = buses ˈbʌs.ɪz", "box ˈbɑks + s = boxes", "botch ˈbɔtʃ + s = botches ˈbɔtʃ.ɪz",
    "change ˈtʃeɪndʒ + s = changes", "nose ˈnəʊz + s = noses", "prize ˈpraɪz + s = prizes", "tree ˈtri: + s = trees ˈtri:z",
  ],
  "-ed sounds like the end of the root": [
    "walk ˈwɔk + ed = walked ˈwɔkt", "beg ˈbɛg + ed = begged ˈbɛgd", "add ˈæd + ed = added ˈæd.ɪd", "start ˈstɑrt + ed = started ˈstɑrt.ɪd",
  ],
  "a hard c takes k before e, i and y": ["panic ˈpæ.nɪk + ed = panicked", "traffic ˈtræ.fɪk + er = trafficker", "medic ˈmɛ.dɪk + al = medical"],
  "a weak -ic softens before a Latin i, and other k sounds do not": [
    "critic ˈkrɪ.tɪk + ize = criticize ˈkrɪ.tɪs.aɪz", "critic ˈkrɪ.tɪk + ism = criticism ˈkrɪ.tɪs.ɪz.əm", "public ˈpʌ.blɪk + ist = publicist ˈpʌ.blɪs.ɪst",
    "monarch ˈmɑ.ˌnɑrk + ist = monarchist ˈmɑ.ˌnɑrk.ɪst",
  ],
  "a root's double letter never makes three": [
    "full ˈfʊl + ly = fully", "full ˈfʊl + ness = fullness", "cool ˈkul + ly = coolly", "thin ˈθɪn + ness = thinness",
  ],
  "-le becomes -ul before -ous and -al": [
    "fable ˈfeɪ.bəl + ous = fabulous", "fable ˈfeɪ.bəl + al = fabulal", "miracle ˈmɪ.rə.kəl + ous = miraculous",
    "carnivel ˈkɑr.nɪ.vəl + al = carnivelal", "carnivel ˈkɑr.nɪ.vəl + ous = carnivelous", "cycle ˈsaɪ.kəl + ist = cyclist", "stable ˈsteɪ.bəl + ize = stablize",
  ],
  "-le after a consonant drops before -ly": [
    "gentle ˈdʒɛn.təl + ly = gently", "simple ˈsɪm.pəl + ly = simply", "terrible ˈtɛ.rə.bəl + ly = terribly", "sole ˈsəʊl + ly = solely",
    "agile ˈæ.dʒəl + ly = agilely", "settle ˈsɛ.təl + ment = settlement",
  ],
  "a weak -ic takes -al before -ly": [
    "basic ˈbeɪ.sɪk + ly = basically", "frantic ˈfræn.tɪk + ly = frantically", "chic ˈʃi:k + ly = chicly", "sick ˈsɪk + ly = sickly",
  ],
  "a k sound is written c before -tion": ["suck ˈsʌk + tion = suction ˈsʌk.ʃən"],
  "-ity softens k and shortens a long vowel": [
    "public ˈpʌ.blɪk + ity = publicity ˌpʌ.ˈblɪs.ɪ.ti:", "opaque əʊ.ˈpeɪk + ity = opacity əʊ.ˈpæs.ɪ.ti:", "divine dɪ.ˈvaɪn + ity = divinity dɪ.ˈvɪn.ɪ.ti:",
    "vain ˈveɪn + ity = vanity ˈvæn.ɪ.ti:", "grave ˈgreɪv + ity = gravity ˈgræv.ɪ.ti:", "chaste ˈtʃeɪst + ity = chastity ˈtʃæst.ɪ.ti:",
    "serene sə.ˈri:n + ity = serenity sə.ˈrɛn.ɪ.ti:", "verbose vɚ.ˈbəʊs + ity = verbosity vɚ.ˈbɑs.ɪ.ti:", "immune ɪ.ˈmjun + ity = immunity ɪ.ˈmjun.ɪ.ti:",
    "active ˈæk.tɪv + ity = activity ˌæk.ˈtɪv.ɪ.ti:",
  ],
  "but leaves the k of sk, which has no soft form": ["bask ˈbæsk + ity = baskity ˈbæsk.ɪ.ti:"],
  "-al and -ous stress the syllable before them, or the one before a light one": [
    "person ˈpɚ.sən + al = personal ˈpɚ.sən.əl", "parent ˈpɛ.rɛnt + al = parental ˌpɛ.ˈrɛnt.əl", "primeve ˈpraɪ.mi:v + al = primeval ˌpraɪ.ˈmi:v.əl",
    "extern ˈɛk.stɚn + al = external ˌɛk.ˈstɚn.əl", "gener ˈdʒɛ.nɚ + al = general ˈdʒɛ.nɚ.əl",
  ],
  "and leave no stress beside it": ["pitipan ˈpɪ.tɪ.ˌpæn + al = pitipanal pɪ.ˈtɪ.pæn.əl", "pitipipan ˈpɪ.tɪ.pɪ.ˌpæn + al = pitipipanal ˌpɪ.tɪ.ˈpɪ.pæn.əl"],
  "and never move it onto a prefix": ["re + chor ˈkɔr + al = rechoral ˌrɪ.ˈkɔr.əl", "un + natur ˈnæ.tʃɚ + al = unnatural ˌʌn.ˈnæ.tʃɚ.əl"],
  "-ary and -ory keep a full vowel after a weak syllable": [
    "milit ˈmɪ.lɪt + ary = military ˈmɪ.lɪt.ˌɛr.i:", "moment ˈməʊ.mɛnt + ary = momentary ˈməʊ.mɛnt.ˌɛr.i:", "audit ˈɔ.dɪt + ory = auditory ˈɔ.dɪt.ˌɔr.i:",
  ],
  "and not after a stressed one": [
    "bine ˈbaɪn + ary = binary ˈbaɪn.ɚ.i:", "fact ˈfækt + ory = factory ˈfækt.ɚ.i:", "catteg ˈkæ.ˌtɛg + ary = cattegary ˈkæ.ˌtɛg.ɚ.i:",
  ],
  "a stress more than two syllables before -ary moves into the root's last two": [
    "document ˈdɑ.kjə.mɛnt + ary = documentary ˌdɑ.kjə.ˈmɛnt.ɚ.i:", "heredit ˈhɛ.rɛ.dɪt + ary = hereditary hɛ.ˈrɛ.dɪt.ˌɛr.i:",
    "pitinat ˈpɪ.tɪ.ˌnæt + ary = pitinatary pɪ.ˈtɪ.næt.ˌɛr.i:", "out + milit mɪ.lɪt + ary = outmilitary ˌaʊt.ˈmɪ.lɪt.ˌɛr.i:",
  ],
  "a prefix takes the lesser stress, but for over- and out-": [
    "un + tie ˈtaɪ = untie ˌʌn.ˈtaɪ", "over + load ˈləʊd = overload ˈəʊ.vɚ.ˌləʊd", "un + kind ˈkaɪnd + ness = unkindness ˌʌn.ˈkaɪnd.nəs",
  ],
  "in- is im- before p, b and m": [
    "in + balance ˈbæ.ləns = imbalance ˌɪm.ˈbæ.ləns", "in + perfect ˈpɚ.fɪkt = imperfect", "in + mortal ˈmɔr.təl = immortal",
    "in + direct dɪ.ˈrɛkt = indirect ˌɪn.dɪ.ˈrɛkt",
  ],
};

/** Spellings the generator writes that no English root shows. */
const INVENTED_WORDS: Rules = {
  "a final s for a z sound doubles as zz": ["tres ˈtrɛz + ed = trezzed", "tres ˈtrɛz + s = trezzes", "pos ˈpəʊz + ed = posed", "tabis ˈtæ.bɪz + ed = tabised"],
  "spelling and sound both decide the doubling": ["bat ˈbeɪt + ed = bated", "tac ˈteɪk + ed = taked", "beas ˈbɛs + ed = beased"],
  "a final c takes k, or ck after one short vowel letter": [
    "tac ˈtæk + ing = tacking", "ac ˈæk + ing = acking", "tac ˈtæk + able = tackable", "chic ˈʃi:k + ism = chikism", "moce ˈməʊk + ing = mocing",
    "miereac ˈmi:.rɛk + ed = miereaked", "zinc ˈzɪŋk + er = zinker", "fac ˈfeɪs + ing = facing",
  ],
  "-re for a final r sound": ["temre ˈtɛ.mɚ + est = temerest", "mabre mə.ˈbɚ + ing = maberring", "acre ˈeɪ.kɚ + ed = acred", "acre ˈeɪ.kɚ + ing = acreing"],
  "double letters before -tion, -sion, -ful and -less": [
    "puppapp ˈpʌ.pæp + tion = puppaption", "mannell ˈmæ.nəl + sion = mannelsion", "press ˈprɛs + sion = pression", "staff ˈstæf + ful = stafful",
    "skill ˈskɪl + less = skilless",
  ],
  "other k sounds before a Latin i": [
    "rack ˈreɪk + ity = racity ˈræs.ɪ.ti:", "rakh ˈreɪk + ity = racity ˈræs.ɪ.ti:", "brick ˈbrɪk + ize = brickize ˈbrɪk.aɪz",
  ],
};

/** What sets British English apart. A root's sounds are its dictionary form, so *star* has the "r" that a speaker drops. */
const BRITISH_WORDS: Rules = {
  "a final l doubles after a weak vowel": [
    "travel ˈtræ.vəl + ing = travelling", "cancel ˈkæn.səl + ed = cancelled", "dial ˈdaɪ.əl + ed = dialled", "initial ɪ.ˈnɪ.ʃəl + ed = initialled",
    "stencil ˈstɛn.sɪl + ed = stencilled", "signal ˈsɪg.nəl + er = signaller", "cruel ˈkru.əl + est = cruellest", "cancel ˈkæn.səl + able = cancellable",
    "jewel ˈdʒu.əl + ery = jewellery",
  ],
  "but not before -ist, -ise, -ism or -ity": [
    "vandal ˈvæn.dəl + ism = vandalism", "special ˈspɛ.ʃəl + ist = specialist", "special ˈspɛ.ʃəl + ise = specialise", "equal ˈi:.kwəl + ity = equality",
  ],
  "nor in a word that ends in -eal": ["real ˈri:.əl + er = realer", "real ˈri:.əl + est = realest"],
  // With the weak ending that the root tables give *docile* and *tactile*.
  "nor where a silent e was dropped": ["docile ˈdɒ.səl + er = dociler", "docile ˈdɒ.səl + est = docilest"],
  "before -ous it doubles after e alone": [
    "marvel ˈmɑr.vəl + ous = marvellous", "libel ˈlaɪ.bəl + ous = libellous", "scandal ˈskæn.dəl + ous = scandalous", "peril ˈpɛ.rəl + ous = perilous",
  ],
  "-our loses its u before -ous, -ise and -ary": [
    "humour ˈhju.mər + ous = humorous", "vigour ˈvɪ.gər + ous = vigorous", "vapour ˈveɪ.pər + ise = vaporise", "glamour ˈglæ.mər + ise = glamorise",
    "honour ˈɒ.nər + ary = honorary",
  ],
  "and keeps it before the rest": [
    "colour ˈkʌ.lər + ful = colourful", "favour ˈfeɪ.vər + able = favourable", "labour ˈleɪ.bər + er = labourer", "savour ˈseɪ.vər + ing = savouring",
  ],
  "a double l is single before -ful and -ment": [
    "skill ˈskɪl + ful = skilful", "will ˈwɪl + ful = wilful", "install ɪn.ˈstɔl + ment = instalment", "skill ˈskɪl + ed = skilled", "tall ˈtɔl + er = taller",
  ],
  "-re loses its e before a vowel": ["centre ˈsɛn.tər + ing = centring", "centre ˈsɛn.tər + ed = centred", "massacre ˈmæ.sə.kər + ing = massacring"],
  "a final r doubles after the vowels of car, war and fur, and stays single after the rest": [
    "star ˈstɑr + ing = starring", "war ˈwɔr + ing = warring", "prefer prɪ.ˈfɜr + ed = preferred", "enter ˈɛn.tər + ed = entered", "hear ˈhɪər + ing = hearing",
    "pour ˈpɔr + ed = poured", "share ˈʃɛər + ing = sharing", "cure ˈkjʊər + able = curable",
  ],
  "a final l doubles after the same long vowels": ["appal ə.ˈpɔl + ing = appalling", "corral kə.ˈrɑl + ed = corralled"],
  "a soft c stays soft": ["critic ˈkrɪ.tɪk + ise = criticise"],
  "-ary and -ory are always weak": [
    "moment ˈməʊ.mənt + ary = momentary ˈməʊ.mənt.ər.i:", "legend ˈlɛ.dʒənd + ary = legendary ˈlɛ.dʒənd.ər.i:", "direct dɪ.ˈrɛkt + ory = directory dɪ.ˈrɛkt.ər.i:",
  ],
};

/** Read "un + tie ˈtaɪ = untie ˌʌn.ˈtaɪ". The root is the part that has its sounds. */
function readRow(row: string) {
  const [parts, whole] = row.split(" = ");
  const pieces = parts.split(" + ");
  const at = pieces.findIndex((piece) => piece.includes(" "));
  const [spelled, sounds] = pieces[at].split(" ");
  const [word, said] = whole.split(" ");
  return { spelled, sounds, affixes: { prefix: pieces[at - 1], suffix: pieces[at + 1] }, expected: said ? { word, whole: said } : { word } };
}

describe.each([
  ["American", englishConfig, { ...REAL_WORDS, ...INVENTED_WORDS }], ["British", britishEnglishConfig, BRITISH_WORDS],
] as const)("%s English", (_variety, config, rules) => {
  // The generator gives *glory* another suffix than -ous, which needs a consonant before it. The join is still tested.
  const { prefixes = [], suffixes = [] } = config.morphology ?? {};
  const join = affixJoiner({ ...config, morphology: {
    prefixes, suffixes: suffixes.map((suffix) => ({ ...suffix, hostCondition: undefined })), templateWeights: { bare: 1, suffixed: 0, prefixed: 0, both: 0 },
  } });
  describe.each(Object.entries(rules))("%s", (_rule, rows) => {
    it.each(rows)("%s", (row) => {
      const { spelled, sounds, affixes, expected } = readRow(row);
      expect(join(spelled, sounds, affixes)).toMatchObject(expected);
    });
  });
});

it.each([
  ["make", "meɪk", "silent"], ["foce", "fəʊk", "silent"], ["cure", "kjɚ", "silent"], ["awe", "ɔ", "silent"],
  ["notice", "nəʊ.tɪs", "softening"], ["change", "tʃeɪndʒ", "softening"],
  ["agree", "ə.gri:", "vowel"], ["dye", "daɪ", "vowel"], ["subte", "sʌb.teɪ", "vowel"], ["lare", "lɑ.reɪ", "vowel"], ["acre", "eɪ.kɚ", "vowel"],
  ["centre", "sɛn.tɚ", "rhotic"], ["stop", "stɑp", undefined],
])("reads the final e of %s /%s/ as %s", (root, sounds, role) => {
  const syllables = readSounds(englishConfig, sounds);
  expect(readFinalE(root, syllables[syllables.length - 1])).toBe(role);
});
