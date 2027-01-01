import { hymnMeter, buildPhrases, type ScoreLine } from "../yule/carolScore.ts";
import type { CarolDef } from "../yule/carols.ts";
import type { GrammarRules } from "../yule/grammar.ts";

// The traditional pentatonic tune, as first printed with these words by George
// Thomson in 1799. Every line starts on its pickup note.
const VERSE: readonly ScoreLine[] = [
  { melody: "[F] C4:1 | F4:1.5 F4:.5 F4:1 A4 | [C7] G4:1.5 F4:.5 G4:1", section: "verse", pickup: 1 },
  { melody: "[F] A4:1 | F4:1.5 F4:.5 A4:1 C5 | [Bb] D5:3", section: "verse", pickup: 1 },
  { melody: "[Bb] D5:1 | [F] C5:1.5 A4:.5 A4:1 F4 | [C7] G4:1.5 F4:.5 G4:1", section: "verse", pickup: 1 },
  { melody: "[F] A4:1 | [Bb] F4:1.5 D4:.5 D4:1 [C7] C4 | [F] F4:3", section: "verse", pickup: 1 },
];

const CHORUS: readonly ScoreLine[] = [
  { melody: "[Bb] D5:1 | [F] C5:1.5 A4:.5 A4:1 F4 | [C7] G4:1.5 F4:.5 G4:1", section: "chorus", pickup: 1 },
  { melody: "[Bb] D5:1 | [F] C5:1.5 A4:.5 A4:1 C5 | [Bb] D5:3", section: "chorus", pickup: 1 },
  { melody: "[Bb] D5:1 | [F] C5:1.5 A4:.5 A4:1 F4 | [C7] G4:1.5 F4:.5 G4:1", section: "chorus", pickup: 1 },
  { melody: "[F] A4:1 | [Bb] F4:1.5 D4:.5 D4:1 [C7] C4 | [F] F4:3", section: "chorus", pickup: 1 },
];

export const AULD_LANG_SYNE: CarolDef = {
  id: "auld",
  hymnNo: "31 Dec",
  title: "Auld Lang Syne",
  tuneName: "SCOTS TRADITIONAL",
  meter: hymnMeter(VERSE),
  bpm: 100,
  vibrato: 0.32,
  backing: {
    keyRootMidi: 53,
    beatsPerBar: 4,
    vampChords: [
      [53, 57, 60, 65],
      [58, 62, 65],
      [60, 64, 67],
      [53, 57, 60, 65],
    ],
    feel: "hymn",
  },
  phrases: buildPhrases([VERSE, CHORUS, VERSE, { again: CHORUS }, VERSE, { again: CHORUS }], {
    key: { tonic: 5, mode: "major" },
    beatsPerBar: 4,
    breath: 0.5,
  }),
};

// Each line follows a line of Burns, and each slot keeps the grammar of the word
// it stands for: "forgotten" is a participle, "kindness" is made from "kind".
// The names without a word class come from the families in families.ts.
// Notes alternate weak and strong, so a word stressed on its first syllable
// starts on an even-numbered syllable of its line.
export const AULD_LANG_SYNE_GRAMMAR: GrammarRules = {
  auld: "#acquaintance#\n#chorus#\n#middle#\n#hand#",
  acquaintance:
    "should {friend plural 2} {adjective:old 1} be all {forget participle 2}\nand never {verb:bring participle transitive 1} to {noun:mind 1}\nshould {friend plural 2} {old 1} be all {forget participle 2}\nand {noun:day plural 1} of {old 1} {adjective:long 1} {noun:since 1}",
  chorus:
    "for {old 1} {long 1} {since 1}, my {adjective:dear superlative 2} {noun:mate 1}\nfor {old 1} {long 1} {since 1} so {kind 1}\nwe {verb:share transitive 1} a {noun:cup 1} of {kindness 2} yet\nfor {day plural 1} of {old 1} {long 1} {since 1}",
  middle: ["#fill#", "#roam#", "#swim#"],
  fill:
    "and {adverb:surely 2} you have {verb:fill participle transitive 1} your {cup 1}\nand {surely 2} we {fill 1} ours\nand {fill gerund 2} {cup plural 1} with {kindness 2} still\nfor {day plural 1} of {old 1} {long 1} {since 1}",
  roam:
    "we two have {roam participle 1} about the {noun:hill plural 1}\nand {verb:pick participle transitive 1} the {flower plural 2} {adjective:fine 1}\nbut still the {roamer plural 2} {roam 1} and {roam 1}\nsince {day plural 1} of {old 1} {long 1} {since 1}",
  swim:
    "we two have {verb:swim participle intransitive 1} from {noun:dawn 1} to {noun:dusk 1}\nin {adjective:warm comparative 2} {noun:stream plural 1} than these\nbut {noun:sea plural 1} between us {verb:roar past intransitive 1} and {roar past 1}\nsince {day plural 1} of {old 1} {long 1} {since 1}",
  hand:
    "so {verb:give transitive 1} a {noun:hand 1}, my {trustful 2} {mate 1}\nin {trust 1} this {hand 1} is yours\nthe {kind superlative 2} {hand plural 1} are {verb:hold gerund intransitive 2} still\nfor {day plural 1} of {old 1} {long 1} {since 1}",
};

/** The word class of every name that the families give to the grammar. */
export const FAMILY_NAMES = {
  friend: "noun",
  forget: "verb",
  flower: "noun",
  kind: "adjective",
  kindness: "noun",
  roam: "verb",
  roamer: "noun",
  trust: "noun",
  trustful: "adjective",
} as const;
