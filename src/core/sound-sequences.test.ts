import { describe, expect, it } from "vitest";
import { englishConfig, generateWords } from "../index.js";
import { soundChecker, type RefusedPart } from "../test-support/sound-checker.js";
import { readSounds } from "../test-support/suffix-joiner.js";

/**
 * Which sounds can sit together in an English root, as words: real ones that
 * the rules must allow, and impossible ones that they must refuse. The rules
 * in `config/english-roots.ts` say how; this says whether that is English.
 */
type Row = [word: string, sounds: string];

const REAL_WORDS: Record<string, Row[]> = {
  "one sound at the start": [
    ["pig", "ˈpɪg"], ["bat", "ˈbæt"], ["ten", "ˈtɛn"], ["dog", "ˈdɔg"], ["cat", "ˈkæt"], ["go", "ˈgəʊ"],
    ["fish", "ˈfɪʃ"], ["van", "ˈvæn"], ["think", "ˈθɪŋk"], ["sun", "ˈsʌn"], ["zoo", "ˈzu"], ["ship", "ˈʃɪp"],
    ["chin", "ˈtʃɪn"], ["jam", "ˈdʒæm"], ["hat", "ˈhæt"], ["map", "ˈmæp"], ["nut", "ˈnʌt"], ["leg", "ˈlɛg"],
    ["red", "ˈrɛd"], ["yes", "ˈjɛs"], ["win", "ˈwɪn"], ["egg", "ˈɛg"],
  ],
  "two or three sounds at the start": [
    ["play", "ˈpleɪ"], ["press", "ˈprɛs"], ["blue", "ˈblu"], ["brown", "ˈbraʊn"], ["tree", "ˈtri:"], ["dry", "ˈdraɪ"],
    ["clay", "ˈkleɪ"], ["cry", "ˈkraɪ"], ["glue", "ˈglu"], ["grow", "ˈgrəʊ"], ["fly", "ˈflaɪ"], ["free", "ˈfri:"],
    ["three", "ˈθri:"], ["shrimp", "ˈʃrɪmp"], ["twin", "ˈtwɪn"], ["queen", "ˈkwi:n"], ["swim", "ˈswɪm"],
    ["sleep", "ˈsli:p"], ["small", "ˈsmɔl"], ["snow", "ˈsnəʊ"], ["spin", "ˈspɪn"], ["stop", "ˈstɑp"], ["skin", "ˈskɪn"],
    ["splash", "ˈsplæʃ"], ["spring", "ˈsprɪŋ"], ["street", "ˈstri:t"], ["screen", "ˈskri:n"], ["squid", "ˈskwɪd"],
  ],
  "a consonant and y at the start, before the vowels of cute, cure and document": [
    ["cute", "ˈkjut"], ["few", "ˈfju"], ["music", "ˈmju.zɪk"], ["pure", "ˈpjʊr"], ["huge", "ˈhjudʒ"], ["beauty", "ˈbju.ti:"],
    ["view", "ˈvju"], ["cure", "ˈkjɚ"], ["document", "ˈdɑ.kjə.mənt"], ["popular", "ˈpɑ.pjə.lɚ"], ["occupy", "ˈɑ.kjə.paɪ"],
  ],
  "gw after ng, between the vowels of language, penguin and linguine": [
    ["language", "ˈlæŋ.gwɪdʒ"], ["penguin", "ˈpɛŋ.gwɪn"], ["linguist", "ˈlɪŋ.gwɪst"], ["bilingual", "baɪ.ˈlɪŋ.gwəl"], ["linguine", "lɪŋ.ˈgwi:.ni:"],
  ],
  "any vowel after y alone": [["yard", "ˈjɑrd"], ["yell", "ˈjɛl"], ["youth", "ˈjuθ"]],
  "one sound at the end": [
    ["cup", "ˈkʌp"], ["web", "ˈwɛb"], ["foot", "ˈfʊt"], ["bed", "ˈbɛd"], ["book", "ˈbʊk"], ["bag", "ˈbæg"],
    ["leaf", "ˈli:f"], ["love", "ˈlʌv"], ["bus", "ˈbʌs"], ["nose", "ˈnəʊz"], ["dish", "ˈdɪʃ"],
    ["watch", "ˈwɑtʃ"], ["bridge", "ˈbrɪdʒ"], ["moth", "ˈmɔθ"], ["bathe", "ˈbeɪð"], ["smooth", "ˈsmuð"], ["with", "ˈwɪð"],
    ["beige", "ˈbeɪʒ"], ["garage", "gə.ˈrɑʒ"], ["rouge", "ˈruʒ"], ["ham", "ˈhæm"], ["pin", "ˈpɪn"], ["bell", "ˈbɛl"], ["car", "ˈkɑr"],
  ],
  "more sounds at the end": [
    ["jump", "ˈdʒʌmp"], ["hand", "ˈhænd"], ["tent", "ˈtɛnt"], ["bank", "ˈbæŋk"], ["lunch", "ˈlʌntʃ"], ["sponge", "ˈspʌndʒ"],
    ["month", "ˈmʌnθ"], ["bronze", "ˈbrɑnz"], ["help", "ˈhɛlp"], ["bulb", "ˈbʌlb"], ["film", "ˈfɪlm"], ["valve", "ˈvælv"],
    ["wealth", "ˈwɛlθ"], ["bark", "ˈbɑrk"], ["barn", "ˈbɑrn"], ["desk", "ˈdɛsk"], ["wasp", "ˈwɑsp"], ["nest", "ˈnɛst"],
    ["gift", "ˈgɪft"], ["act", "ˈækt"], ["lapse", "ˈlæps"], ["fox", "ˈfɑks"], ["quartz", "ˈkwɔrts"], ["adze", "ˈædz"],
    ["text", "ˈtɛkst"], ["glimpse", "ˈglɪmps"], ["prompt", "ˈprɑmpt"], ["lynx", "ˈlɪŋks"], ["sculpt", "ˈskʌlpt"],
    ["sixth", "ˈsɪksθ"], ["warmth", "ˈwɔrmθ"], ["twelfth", "ˈtwɛlfθ"],
  ],
  "more sounds at the end of an earlier syllable": [
    ["pumpkin", "ˈpʌmp.kɪn"], ["antler", "ˈænt.lɚ"], ["anxious", "ˈæŋk.ʃəs"], ["partner", "ˈpɑrt.nɚ"], ["sculpture", "ˈskʌlp.tʃɚ"],
    ["harpsichord", "ˈhɑrp.sə.kɔrd"], ["landlord", "ˈlænd.lɔrd"], ["translate", "ˈtræns.leɪt"],
  ],
  "sounds that start only a later syllable": [["father", "ˈfɑ.ðɚ"], ["vision", "ˈvɪ.ʒən"]],
  "consonants that meet between syllables": [
    ["finger", "ˈfɪŋ.gɚ"], ["anchor", "ˈæŋ.kɚ"], ["doctor", "ˈdɑk.tɚ"], ["chapter", "ˈtʃæp.tɚ"], ["napkin", "ˈnæp.kɪn"],
    ["after", "ˈæf.tɚ"], ["number", "ˈnʌm.bɚ"], ["rainbow", "ˈreɪn.bəʊ"], ["temper", "ˈtɛm.pɚ"], ["comfort", "ˈkʌm.fɚt"], ["anvil", "ˈæn.vəl"],
    ["pencil", "ˈpɛn.səl"], ["silver", "ˈsɪl.vɚ"], ["publish", "ˈpʌb.lɪʃ"], ["magnet", "ˈmæg.nət"], ["kidney", "ˈkɪd.ni:"],
    ["object", "ˈɑb.dʒɛkt"], ["advice", "əd.ˈvaɪs"], ["husband", "ˈhʌz.bənd"], ["wisdom", "ˈwɪz.dəm"], ["athlete", "ˈæθ.li:t"],
    ["master", "ˈmæs.tɚ"], ["basket", "ˈbæs.kɪt"], ["enhance", "ɛn.ˈhæns"], ["inherit", "ɪn.ˈhɛ.rɪt"],
    ["atlas", "ˈæt.ləs"], ["ethnic", "ˈɛθ.nɪk"], ["frenzy", "ˈfrɛn.zi:"],
  ],
  "a voiced and a voiceless sound that may meet": [
    ["asbestos", "æs.ˈbɛs.təs"], ["disdain", "dɪs.ˈdeɪn"], ["disgust", "dɪs.ˈgʌst"],
    ["absent", "ˈæb.sənt"], ["adsorb", "æd.ˈsɔrb"], ["exact", "ɪg.ˈzækt"],
  ],
  "h after a vowel": [
    ["mahogany", "mə.ˈhɑ.gə.ni:"], ["behave", "bi:.ˈheɪv"], ["cohort", "ˈkəʊ.hɔrt"],
  ],
  "a short vowel before ng": [
    ["sing", "ˈsɪŋ"], ["bang", "ˈbæŋ"], ["lung", "ˈlʌŋ"], ["song", "ˈsɔŋ"], ["length", "ˈlɛŋθ"],
  ],
  "the vowels of fur and foot": [
    ["fur", "ˈfɚ"], ["nerve", "ˈnɚv"], ["person", "ˈpɚ.sən"], ["runner", "ˈrʌ.nɚ"], ["river", "ˈrɪ.vɚ"], ["woman", "ˈwʊ.mən"], ["wolf", "ˈwʊlf"],
  ],
  "a vowel at the end": [
    ["bee", "ˈbi:"], ["day", "ˈdeɪ"], ["pie", "ˈpaɪ"], ["toe", "ˈtəʊ"], ["cow", "ˈkaʊ"], ["toy", "ˈtɔɪ"],
    ["law", "ˈlɔ"], ["spa", "ˈspɑ"], ["shoe", "ˈʃu"], ["sofa", "ˈsəʊ.fə"],
  ],
};

/** Real words the rules refuse on purpose. */
const REFUSED_REAL_WORDS: Record<string, [RefusedPart, Row[]]> = {
  "the first sound of this, which only small grammar words have": ["start", [["this", "ˈðɪs"], ["that", "ˈðæt"]]],
  "starts that few roots have": ["start", [
    ["sphere", "ˈsfɪr"], ["dwell", "ˈdwɛl"], ["thwart", "ˈθwɔrt"], ["guava", "ˈgwɑ.və"], ["iguana", "ɪ.ˈgwɑ.nə"], ["jaguar", "ˈdʒæ.gwɑr"],
  ]],
  "consonants that meet only where a prefix or another word joins": ["join", [
    ["mishap", "ˈmɪs.hæp"], ["hothouse", "ˈhɑt.haʊs"], ["uphill", "ˈʌp.hɪl"],
    ["football", "ˈfʊt.bɔl"], ["tomcat", "ˈtɑm.kæt"], ["popgun", "ˈpɑp.gʌn"],
  ]],
  "h after a consonant other than n, which few roots have": ["join", [["adhere", "əd.ˈhɪr"], ["abhor", "əb.ˈhɔr"]]],
  "k before ch, which loses a letter when it is spelled": ["join", [["picture", "ˈpɪk.tʃɚ"]]],
  "a voiced sound before a voiceless one, which few roots have": ["join", [["vodka", "ˈvɑd.kə"]]],
  "endings that only a suffix makes": ["end", [["cabs", "ˈkæbz"], ["bugs", "ˈbʌgz"], ["width", "ˈwɪdθ"]]],
  "r twice around a vowel, which few roots have": ["vowel", [
    ["mirror", "ˈmɪ.rɚ"], ["terror", "ˈtɛ.rɚ"], ["rear", "ˈrɪr"], ["roar", "ˈrɔr"],
  ]],
  "the vowel of fur before another r": ["vowel", [["furry", "ˈfɚ.ri:"], ["stirring", "ˈstɚ.rɪŋ"]]],
};

const IMPOSSIBLE_WORDS: Record<string, [RefusedPart, Row[]]> = {
  "sounds no word starts with": ["start", [
    ["tlip", "ˈtlɪp"], ["dlog", "ˈdlɔg"], ["bnick", "ˈbnɪk"], ["srip", "ˈsrɪp"], ["vlim", "ˈvlɪm"], ["rtak", "ˈrtæk"],
    ["mgla", "ˈmglɑ"], ["zdram", "ˈzdræm"], ["stlap", "ˈstlæp"], ["psplit", "ˈpsplɪt"], ["lyoot", "ˈljut"], ["ngat", "ˈŋæt"], ["zhat", "ˈʒæt"],
    ["atlas split as a-tlas", "ˈæ.tləs"], ["banger split as ba-nger", "ˈbæ.ŋɚ"],
  ]],
  "gw after another vowel or consonant": ["start", [
    ["kongwid", "ˈkɔŋ.gwɪd"], ["lungwin", "ˈlʌŋ.gwɪn"], ["tangwin with an n", "ˈtæn.gwɪn"], ["tagwin", "ˈtæ.gwɪn"],
  ]],
  "sounds no word ends with": ["end", [
    ["pah", "ˈpæh"], ["fidk", "ˈfɪdk"], ["bemk", "ˈbɛmk"], ["tasg", "ˈtæsg"], ["lampb", "ˈlæmpb"], ["smipk", "ˈsmɪpk"],
    ["batl", "ˈbætl"], ["kipm", "ˈkɪpm"], ["wefp", "ˈwɛfp"], ["raltk", "ˈræltk"], ["tekstsk", "ˈtɛkstsk"], ["pabs", "ˈpæbs"], ["pags", "ˈpægs"],
  ]],
  "nor any earlier syllable": ["end", [
    ["fidknee", "ˈfɪdk.ni:"], ["bemklo", "ˈbɛmk.ləʊ"], ["batlna", "ˈbætl.nə"], ["pahto", "ˈpæh.təʊ"],
  ]],
  "ng before anything but k or g": ["join", [
    ["dingta", "ˈdɪŋ.tə"], ["songlo", "ˈsɔŋ.ləʊ"], ["bangma", "ˈbæŋ.mə"], ["lungsa", "ˈlʌŋ.sə"], ["ringho", "ˈrɪŋ.həʊ"],
  ]],
  "m before k, g, v or j": ["join", [
    ["bamko", "ˈbæm.kəʊ"], ["bamgo", "ˈbæm.gəʊ"], ["semvo", "ˈsɛm.vəʊ"], ["lamjo", "ˈlæm.dʒəʊ"],
  ]],
  "a voiceless sound before a voiced one": ["join", [
    ["tikga", "ˈtɪk.gə"], ["lepdo", "ˈlɛp.dəʊ"], ["mifbo", "ˈmɪf.bəʊ"], ["patvo", "ˈpæt.vəʊ"], ["reszo", "ˈrɛs.zəʊ"],
    ["dishja", "ˈdɪʃ.dʒə"], ["lachgo", "ˈlætʃ.gəʊ"], ["bethdo", "ˈbɛθ.dəʊ"],
  ]],
  "a voiced sound before a voiceless one": ["join", [
    ["gudto", "ˈgʌd.təʊ"], ["libpo", "ˈlɪb.pəʊ"], ["wigka", "ˈwɪg.kə"],
    ["madpo", "ˈmæd.pəʊ"], ["bigto", "ˈbɪg.təʊ"], ["sudko", "ˈsʌd.kəʊ"], ["sevfo", "ˈsɛv.fəʊ"], ["nazsho", "ˈnæz.ʃəʊ"],
    ["bijcha", "ˈbɪdʒ.tʃə"], ["luvtha", "ˈlʌv.θə"], ["mizso", "ˈmɪz.səʊ"],
  ]],
  "two buzzing sounds": ["join", [
    ["wigvo", "ˈwɪg.vəʊ"], ["tegjo", "ˈtɛg.dʒəʊ"], ["luvzo", "ˈlʌv.zəʊ"], ["nazvo", "ˈnæz.vəʊ"], ["bijzo", "ˈbɪdʒ.zəʊ"],
    ["lathevo", "ˈlæð.vəʊ"], ["vizhvo", "ˈvɪʒ.vəʊ"],
  ]],
  "zh, or the th of this, beside another consonant": ["join", [
    ["bezhda", "ˈbɛʒ.də"], ["withga", "ˈwɪð.gə"], ["talzha", "ˈtæl.ʒə"], ["banthe", "ˈbæn.ðə"],
  ]],
  "h after any consonant but n": ["join", [
    ["dishho", "ˈdɪʃ.həʊ"], ["wizho", "ˈwɪz.həʊ"], ["bigho", "ˈbɪg.həʊ"], ["bakho", "ˈbæk.həʊ"], ["methho", "ˈmɛθ.həʊ"],
    ["lachho", "ˈlætʃ.həʊ"], ["vizhho", "ˈvɪʒ.həʊ"],
    ["bidho", "ˈbɪd.həʊ"], ["melho", "ˈmɛl.həʊ"], ["garho", "ˈgɑr.həʊ"], ["tibho", "ˈtɪb.həʊ"], ["lamho", "ˈlæm.həʊ"],
    ["lufho", "ˈlʌf.həʊ"], ["bijho", "ˈbɪdʒ.həʊ"], ["nevho", "ˈnɛv.həʊ"],
  ]],
  "h after the vowel of cup or foot": ["join", [["buhut", "ˈbʌ.hʌt"], ["loohat", "ˈlʊ.hæt"]]],
  "any other vowel before ng": ["vowel", [
    ["feeng", "ˈfi:ŋ"], ["shoong", "ˈʃuŋ"], ["bayng", "ˈbeɪŋ"], ["tiyng", "ˈtaɪŋ"], ["cowng", "ˈkaʊŋ"], ["bohng", "ˈbəʊŋ"],
    ["coyng", "ˈkɔɪŋ"], ["durng", "ˈdɜŋ"], ["perng", "ˈpɚŋ"], ["foong", "ˈfʊŋ"],
  ]],
  "the vowel of foot before a final n or m, or at the start": ["vowel", [
    ["boon with the vowel of foot", "ˈbʊn"], ["loom with the vowel of foot", "ˈlʊm"], ["ooftah", "ˈʊf.tə"],
  ]],
  "the vowel of fur beside an r": ["vowel", [["burr", "ˈbɚr"], ["drur", "ˈdrɚ"], ["brurt", "ˈbrɚt"]]],
  "another vowel after a consonant and y": ["vowel", [
    ["kyit", "ˈkjɪt"], ["myay", "ˈmjeɪ"], ["fyosh", "ˈfjɑʃ"], ["pyell", "ˈpjɛl"], ["hyat", "ˈhjæt"], ["byee", "ˈbji:"], ["vyoe", "ˈvjəʊ"], ["cyung", "kjəŋ"],
  ]],
  "another vowel after ngg and w": ["vowel", [["langwoss", "ˈlæŋ.gwɑs"], ["pengwoo", "ˈpɛŋ.gwu"]]],
  "a short vowel at the very end": ["vowel", [
    ["bih", "ˈbɪ"], ["teh", "ˈtɛ"], ["blah with the vowel of cat", "ˈblæ"], ["duh", "ˈdʌ"], ["puh", "ˈpʊ"],
  ]],
  "the vowel of the second syllable of sofa under the main stress": ["vowel", [["but as buht", "ˈbət"], ["sofa as so-FUH", "səʊ.ˈfə"]]],
};

const check = soundChecker(englishConfig);
const refusedPart = (sounds: string) => check(readSounds(englishConfig, sounds));

describe.each(Object.entries(REAL_WORDS))("allows %s", (_rule, rows) => {
  it.each(rows)("%s /%s/", (_word, sounds) => expect(refusedPart(sounds)).toBeUndefined());
});

describe.each([...Object.entries(REFUSED_REAL_WORDS), ...Object.entries(IMPOSSIBLE_WORDS)])("refuses %s", (_rule, [part, rows]) => {
  it.each(rows)("%s /%s/", (_word, sounds) => expect(refusedPart(sounds)).toBe(part));
});

it("generates only roots that these rules allow", () => {
  const broken = generateWords(10_000, { seed: 1 })
    .flatMap(({ written, lexical }) => check(lexical!.root) ? [written.clean] : []);
  expect(broken).toEqual([]);
});
