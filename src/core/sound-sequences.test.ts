import { describe, expect, it } from "vitest";
import { britishEnglishConfig } from "../config/british-english.js";
import type { LanguageConfig } from "../config/language.js";
import { englishConfig, generateWords } from "../index.js";
import { readSounds, writeSounds } from "../test-support/sounds.js";
import type { Phoneme, Syllable } from "../types.js";
import { codaLegality } from "./engines/fitted-rimes.js";
import { allowedRootVowel, repairRootVowels, repairStressedVowels } from "./nucleus-repair.js";
import { buildPhonology, isLegalCluster } from "./phonology.js";
import { dropBannedSounds } from "./syllable-joins.js";
import { WordHarmony } from "./vowel-harmony.js";

/**
 * Which sounds can sit together in an English root, as words: real ones that
 * the rules must allow, and impossible ones that they must refuse. The rules
 * in `config/english-roots.ts` say how; this says whether that is English.
 * Each word comes before its sounds.
 */
const REAL_WORDS: Readonly<Record<string, string>> = {
  "one sound at the start":
    "pig ˈpɪg, bat ˈbæt, ten ˈtɛn, dog ˈdɔg, cat ˈkæt, go ˈgəʊ, fish ˈfɪʃ, van ˈvæn, think ˈθɪŋk, sun ˈsʌn, zoo ˈzu, ship ˈʃɪp, chin ˈtʃɪn, jam ˈdʒæm, " +
    "hat ˈhæt, map ˈmæp, nut ˈnʌt, leg ˈlɛg, red ˈrɛd, yes ˈjɛs, win ˈwɪn, egg ˈɛg",
  "two or three sounds at the start":
    "play ˈpleɪ, press ˈprɛs, blue ˈblu, brown ˈbraʊn, tree ˈtri:, dry ˈdraɪ, clay ˈkleɪ, cry ˈkraɪ, glue ˈglu, grow ˈgrəʊ, fly ˈflaɪ, free ˈfri:, " +
    "three ˈθri:, shrimp ˈʃrɪmp, twin ˈtwɪn, queen ˈkwi:n, swim ˈswɪm, sleep ˈsli:p, small ˈsmɔl, snow ˈsnəʊ, spin ˈspɪn, stop ˈstɑp, skin ˈskɪn, " +
    "splash ˈsplæʃ, spring ˈsprɪŋ, street ˈstri:t, screen ˈskri:n, squid ˈskwɪd",
  "a consonant and y at the start, before the vowels of cute, cure and document":
    "cute ˈkjut, few ˈfju, music ˈmju.zɪk, pure ˈpjʊr, huge ˈhjudʒ, beauty ˈbju.ti:, view ˈvju, cure ˈkjɚ, document ˈdɑ.kjə.mənt, popular ˈpɑ.pjə.lɚ, " +
    "occupy ˈɑ.kjə.paɪ",
  "gw after ng, between the vowels of language, penguin and linguine": "language ˈlæŋ.gwɪdʒ, penguin ˈpɛŋ.gwɪn, linguist ˈlɪŋ.gwɪst, bilingual baɪ.ˈlɪŋ.gwəl, linguine lɪŋ.ˈgwi:.ni:",
  "any vowel after y alone": "yard ˈjɑrd, yell ˈjɛl, youth ˈjuθ",
  "one sound at the end":
    "cup ˈkʌp, web ˈwɛb, foot ˈfʊt, bed ˈbɛd, book ˈbʊk, bag ˈbæg, leaf ˈli:f, love ˈlʌv, bus ˈbʌs, nose ˈnəʊz, dish ˈdɪʃ, watch ˈwɑtʃ, bridge ˈbrɪdʒ, " +
    "moth ˈmɔθ, bathe ˈbeɪð, smooth ˈsmuð, with ˈwɪð, beige ˈbeɪʒ, garage gə.ˈrɑʒ, rouge ˈruʒ, ham ˈhæm, pin ˈpɪn, bell ˈbɛl, car ˈkɑr",
  "more sounds at the end":
    "jump ˈdʒʌmp, hand ˈhænd, tent ˈtɛnt, bank ˈbæŋk, lunch ˈlʌntʃ, sponge ˈspʌndʒ, month ˈmʌnθ, bronze ˈbrɑnz, help ˈhɛlp, bulb ˈbʌlb, film ˈfɪlm, " +
    "valve ˈvælv, wealth ˈwɛlθ, bark ˈbɑrk, barn ˈbɑrn, desk ˈdɛsk, wasp ˈwɑsp, nest ˈnɛst, gift ˈgɪft, act ˈækt, lapse ˈlæps, fox ˈfɑks, quartz ˈkwɔrts, " +
    "adze ˈædz, text ˈtɛkst, glimpse ˈglɪmps, prompt ˈprɑmpt, lynx ˈlɪŋks, sculpt ˈskʌlpt, sixth ˈsɪksθ, warmth ˈwɔrmθ, twelfth ˈtwɛlfθ",
  "more sounds at the end of an earlier syllable":
    "pumpkin ˈpʌmp.kɪn, antler ˈænt.lɚ, anxious ˈæŋk.ʃəs, partner ˈpɑrt.nɚ, sculpture ˈskʌlp.tʃɚ, harpsichord ˈhɑrp.sə.kɔrd, landlord ˈlænd.lɔrd, " +
    "translate ˈtræns.leɪt",
  "sounds that start only a later syllable": "father ˈfɑ.ðɚ, vision ˈvɪ.ʒən",
  "consonants that meet between syllables":
    "finger ˈfɪŋ.gɚ, anchor ˈæŋ.kɚ, doctor ˈdɑk.tɚ, chapter ˈtʃæp.tɚ, napkin ˈnæp.kɪn, after ˈæf.tɚ, number ˈnʌm.bɚ, rainbow ˈreɪn.bəʊ, temper ˈtɛm.pɚ, " +
    "comfort ˈkʌm.fɚt, anvil ˈæn.vəl, pencil ˈpɛn.səl, silver ˈsɪl.vɚ, publish ˈpʌb.lɪʃ, magnet ˈmæg.nət, kidney ˈkɪd.ni:, object ˈɑb.dʒɛkt, " +
    "advice əd.ˈvaɪs, husband ˈhʌz.bənd, wisdom ˈwɪz.dəm, athlete ˈæθ.li:t, master ˈmæs.tɚ, basket ˈbæs.kɪt, enhance ɛn.ˈhæns, inherit ɪn.ˈhɛ.rɪt, " +
    "atlas ˈæt.ləs, ethnic ˈɛθ.nɪk, frenzy ˈfrɛn.zi:",
  "a voiced and a voiceless sound that may meet": "asbestos æs.ˈbɛs.təs, disdain dɪs.ˈdeɪn, disgust dɪs.ˈgʌst, absent ˈæb.sənt, adsorb æd.ˈsɔrb, exact ɪg.ˈzækt",
  "h after a vowel": "mahogany mə.ˈhɑ.gə.ni:, behave bi:.ˈheɪv, cohort ˈkəʊ.hɔrt",
  "a short vowel before ng": "sing ˈsɪŋ, bang ˈbæŋ, lung ˈlʌŋ, song ˈsɔŋ, length ˈlɛŋθ",
  "the vowels of fur and foot": "fur ˈfɚ, nerve ˈnɚv, person ˈpɚ.sən, runner ˈrʌ.nɚ, river ˈrɪ.vɚ, woman ˈwʊ.mən, wolf ˈwʊlf",
  "a vowel at the end": "bee ˈbi:, day ˈdeɪ, pie ˈpaɪ, toe ˈtəʊ, cow ˈkaʊ, toy ˈtɔɪ, law ˈlɔ, spa ˈspɑ, shoe ˈʃu, sofa ˈsəʊ.fə",
};

/** Real words the rules refuse on purpose. */
const REFUSED_REAL_WORDS: Readonly<Record<string, readonly [RefusedPart, string]>> = {
  "the first sound of this, which only small grammar words have": ["start", "this ˈðɪs, that ˈðæt"],
  "starts that few roots have": ["start", "sphere ˈsfɪr, dwell ˈdwɛl, thwart ˈθwɔrt, guava ˈgwɑ.və, iguana ɪ.ˈgwɑ.nə, jaguar ˈdʒæ.gwɑr"],
  "consonants that meet only where a prefix or another word joins": ["join", "mishap ˈmɪs.hæp, hothouse ˈhɑt.haʊs, uphill ˈʌp.hɪl, football ˈfʊt.bɔl, tomcat ˈtɑm.kæt, popgun ˈpɑp.gʌn"],
  "h after a consonant other than n, which few roots have": ["join", "adhere əd.ˈhɪr, abhor əb.ˈhɔr"],
  "k before ch, which loses a letter when it is spelled": ["join", "picture ˈpɪk.tʃɚ"],
  "a voiced sound before a voiceless one, which few roots have": ["join", "vodka ˈvɑd.kə"],
  "endings that only a suffix makes": ["end", "cabs ˈkæbz, bugs ˈbʌgz, width ˈwɪdθ"],
  "r twice around a vowel, which few roots have": ["vowel", "mirror ˈmɪ.rɚ, terror ˈtɛ.rɚ, rear ˈrɪr, roar ˈrɔr"],
  "the vowel of fur before another r": ["vowel", "furry ˈfɚ.ri:, stirring ˈstɚ.rɪŋ"],
};

const IMPOSSIBLE_WORDS: typeof REFUSED_REAL_WORDS = {
  "sounds no word starts with": ["start",
    "tlip ˈtlɪp, dlog ˈdlɔg, bnick ˈbnɪk, srip ˈsrɪp, vlim ˈvlɪm, rtak ˈrtæk, mgla ˈmglɑ, zdram ˈzdræm, stlap ˈstlæp, psplit ˈpsplɪt, lyoot ˈljut, " +
    "ngat ˈŋæt, zhat ˈʒæt, atlas split as a-tlas ˈæ.tləs, banger split as ba-nger ˈbæ.ŋɚ"],
  "gw after another vowel or consonant": ["start", "kongwid ˈkɔŋ.gwɪd, lungwin ˈlʌŋ.gwɪn, tangwin with an n ˈtæn.gwɪn, tagwin ˈtæ.gwɪn"],
  "sounds no word ends with": ["end",
    "pah ˈpæh, fidk ˈfɪdk, bemk ˈbɛmk, tasg ˈtæsg, lampb ˈlæmpb, smipk ˈsmɪpk, batl ˈbætl, kipm ˈkɪpm, wefp ˈwɛfp, raltk ˈræltk, tekstsk ˈtɛkstsk, " +
    "pabs ˈpæbs, pags ˈpægs"],
  "nor any earlier syllable": ["end", "fidknee ˈfɪdk.ni:, bemklo ˈbɛmk.ləʊ, batlna ˈbætl.nə, pahto ˈpæh.təʊ"],
  "ng before anything but k or g": ["join", "dingta ˈdɪŋ.tə, songlo ˈsɔŋ.ləʊ, bangma ˈbæŋ.mə, lungsa ˈlʌŋ.sə, ringho ˈrɪŋ.həʊ"],
  "m before k, g, v or j": ["join", "bamko ˈbæm.kəʊ, bamgo ˈbæm.gəʊ, semvo ˈsɛm.vəʊ, lamjo ˈlæm.dʒəʊ"],
  "a voiceless sound before a voiced one": ["join", "tikga ˈtɪk.gə, lepdo ˈlɛp.dəʊ, mifbo ˈmɪf.bəʊ, patvo ˈpæt.vəʊ, reszo ˈrɛs.zəʊ, dishja ˈdɪʃ.dʒə, lachgo ˈlætʃ.gəʊ, bethdo ˈbɛθ.dəʊ"],
  "a voiced sound before a voiceless one": ["join",
    "gudto ˈgʌd.təʊ, libpo ˈlɪb.pəʊ, wigka ˈwɪg.kə, madpo ˈmæd.pəʊ, bigto ˈbɪg.təʊ, sudko ˈsʌd.kəʊ, sevfo ˈsɛv.fəʊ, nazsho ˈnæz.ʃəʊ, bijcha ˈbɪdʒ.tʃə, " +
    "luvtha ˈlʌv.θə, mizso ˈmɪz.səʊ"],
  "two buzzing sounds": ["join", "wigvo ˈwɪg.vəʊ, tegjo ˈtɛg.dʒəʊ, luvzo ˈlʌv.zəʊ, nazvo ˈnæz.vəʊ, bijzo ˈbɪdʒ.zəʊ, lathevo ˈlæð.vəʊ, vizhvo ˈvɪʒ.vəʊ"],
  "zh, or the th of this, beside another consonant": ["join", "bezhda ˈbɛʒ.də, withga ˈwɪð.gə, talzha ˈtæl.ʒə, banthe ˈbæn.ðə"],
  "h after any consonant but n": ["join",
    "dishho ˈdɪʃ.həʊ, wizho ˈwɪz.həʊ, bigho ˈbɪg.həʊ, bakho ˈbæk.həʊ, methho ˈmɛθ.həʊ, lachho ˈlætʃ.həʊ, vizhho ˈvɪʒ.həʊ, bidho ˈbɪd.həʊ, melho ˈmɛl.həʊ, " +
    "garho ˈgɑr.həʊ, tibho ˈtɪb.həʊ, lamho ˈlæm.həʊ, lufho ˈlʌf.həʊ, bijho ˈbɪdʒ.həʊ, nevho ˈnɛv.həʊ"],
  "h after the vowel of cup or foot": ["join", "buhut ˈbʌ.hʌt, loohat ˈlʊ.hæt"],
  "any other vowel before ng": ["vowel", "feeng ˈfi:ŋ, shoong ˈʃuŋ, bayng ˈbeɪŋ, tiyng ˈtaɪŋ, cowng ˈkaʊŋ, bohng ˈbəʊŋ, coyng ˈkɔɪŋ, durng ˈdɜŋ, perng ˈpɚŋ, foong ˈfʊŋ"],
  "the vowel of foot before a final n or m, or at the start": ["vowel", "boon with the vowel of foot ˈbʊn, loom with the vowel of foot ˈlʊm, ooftah ˈʊf.tə"],
  "the vowel of fur beside an r": ["vowel", "burr ˈbɚr, drur ˈdrɚ, brurt ˈbrɚt"],
  "another vowel after a consonant and y": ["vowel", "kyit ˈkjɪt, myay ˈmjeɪ, fyosh ˈfjɑʃ, pyell ˈpjɛl, hyat ˈhjæt, byee ˈbji:, vyoe ˈvjəʊ, cyung kjəŋ"],
  "another vowel after ngg and w": ["vowel", "langwoss ˈlæŋ.gwɑs, pengwoo ˈpɛŋ.gwu"],
  "a short vowel at the very end": ["vowel", "bih ˈbɪ, teh ˈtɛ, blah with the vowel of cat ˈblæ, duh ˈdʌ, puh ˈpʊ"],
  "the vowel of the second syllable of sofa under the main stress": ["vowel", "but as buht ˈbət, sofa as so-FUH səʊ.ˈfə"],
};

/** The part of a root that breaks a rule. A join is where one syllable meets the next. */
type RefusedPart = "start" | "end" | "join" | "vowel";

/** Gives the first part of a root that breaks a rule, or undefined if none does. */
function soundChecker(config: LanguageConfig) {
  const phonology = buildPhonology(config);
  const { rimes } = phonology;
  if (config.root.engine !== "joint-rime-onset") throw new Error("English is fitted.");
  const isLegalCoda = codaLegality(config.root, phonology);
  return (syllables: readonly Syllable[]): RefusedPart | undefined => {
    const copy = () => structuredClone([...syllables]);
    if (!syllables.every(({ onset }, i) => isLegalCluster(phonology, "onset", onset, i === 0) && rimes.onsetFitsAfter(onset, syllables[i - 1]))) return "start";
    if (!syllables.every(({ coda }, i) => isLegalCoda(coda, i === syllables.length - 1))) return "end";
    const joined = copy();
    dropBannedSounds(phonology, joined, undefined);
    if (writeSounds(joined) !== writeSounds(syllables)) return "join";
    let replacesVowel = false;
    const stage = { rand: () => { replacesVowel = true; return 0; }, trace: undefined };
    const spoken = copy();
    const root = { syllables: spoken, start: 0, harmony: new WordHarmony(undefined) };
    repairStressedVowels(phonology, spoken, root, "repairStressedNuclei", stage);
    repairRootVowels(phonology, spoken, root, stage);
    return replacesVowel || !syllables.every(rimes.syllableFits) ? "vowel" : undefined;
  };
}

const check = soundChecker(englishConfig);
const refusedParts = (words: string, checker = check) => words.split(", ").map((entry) => {
  const space = entry.lastIndexOf(" ");
  return [entry.slice(0, space), checker(readSounds(englishConfig, entry.slice(space + 1)))];
});

it.each(Object.entries(REAL_WORDS))("the English rules allow %s", (_, words) => {
  expect(refusedParts(words).filter(([, part]) => part)).toEqual([]);
});

it.each(Object.entries({ ...REFUSED_REAL_WORDS, ...IMPOSSIBLE_WORDS }))("the English rules refuse %s", (_, [refused, words]) => {
  expect(refusedParts(words).filter(([, part]) => part !== refused)).toEqual([]);
});

it("generates only roots that these rules allow", () => {
  const broken = generateWords(10_000, { seed: 1 }).filter(({ lexical }) => lexical && check(lexical.root));
  expect(broken.map(({ written }) => written.clean)).toEqual([]);
});

it.each([
  ["right after the vowel", true, { tent: undefined, penny: undefined, petty: "vowel", pest: "vowel" }],
  ["anywhere in its coda", false, { tent: "vowel", penny: undefined, petty: undefined, pest: "vowel" }],
])("a rule can ban sounds %s", (_, followingOnset, expected) => {
  const { codaConstraints } = englishConfig.phonology;
  const coda = codaConstraints?.allowedFinal?.filter((sound) => sound !== "n") ?? [];
  const onlyN = soundChecker({ ...englishConfig, phonology: { ...englishConfig.phonology, codaConstraints: {
    ...codaConstraints, bannedNucleusCodaCombinations: [{ nucleus: ["ɛ"], coda, followingOnset }],
  } } });
  expect(Object.fromEntries(refusedParts("tent ˈtɛnt, penny ˈpɛ.ni:, petty ˈpɛ.ti:, pest ˈpɛst", onlyN))).toEqual(expected);
});

describe.each([englishConfig, britishEnglishConfig])("the rime rules of $name", (config) => {
  const phonology = buildPhonology(config);
  const { inventory: { onset: onsets, coda: codas }, phonemeBySound, rimes } = phonology;
  const phonemesOf = (sounds: readonly string[]): Phoneme[] => sounds.flatMap((sound) => phonemeBySound.get(sound) ?? []);

  it("name only sounds that the language has, since any other could never match", () => {
    const { bannedNucleusCodaCombinations = [], bannedOnsetRimeCombinations = [], wholeOnsetRimes = [] } = phonology.codaConstraints;
    const named = [
      ...bannedNucleusCodaCombinations.flatMap(({ nucleus, coda }) => [...nucleus, ...coda]),
      ...bannedOnsetRimeCombinations.flatMap(({ onsetFinal, nucleus = [], coda = [] }) => [...onsetFinal, ...nucleus, ...coda]),
      ...wholeOnsetRimes.flatMap(({ onsets, nuclei, bannedCoda = [], after }) => [...onsets.flat(), ...nuclei, ...bannedCoda, ...after?.nuclei ?? [], ...after?.codaFinal ?? []]),
    ];
    expect(named.length).toBeGreaterThan(20);
    expect(named.filter((sound) => !phonemeBySound.has(sound))).toEqual([]);
  });

  // Stress repair throws when no vowel is left.
  it("leave a vowel to stress after every onset, at the end of a root and before every coda sound the onset allows", () => {
    const { primaryBan = [] } = config.phonology.stressBans ?? {};
    const vowels = phonology.inventory.nucleus.map(({ sound }) => sound).filter((sound) => !primaryBan.includes(sound));
    const listed = [...config.phonology.clusterLimits.attestedOnsets ?? [], ...onsets.map(({ sound }) => [sound])];
    const stuck = listed.flatMap((sounds) => {
      const onset = phonemesOf(sounds);
      const banned = rimes.bannedCodaAfter(onset);
      const endings = [[], ...codas.filter(({ sound }) => !banned.has(sound)).map((coda) => [coda])];
      const fits = (vowel: string, coda: Phoneme[]) => coda.length
        ? rimes.nucleusFits(vowel, { onset, nucleus: [], coda }, undefined)
        : allowedRootVowel(phonology, [{ onset, nucleus: phonemesOf([vowel]), coda }], 0, vowel);
      return endings.filter((coda) => !vowels.some((vowel) => fits(vowel, coda))).map(([coda]) => `${sounds.join("")}-${coda?.sound ?? ""}`);
    });
    expect(stuck).toEqual([]);
  });
});
