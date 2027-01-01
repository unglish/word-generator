import type { BodyMix, VoiceSource } from "../vocal/chimera/wasm/types.ts";
import { AULD_LANG_SYNE } from "../nye/auldLangSyne.ts";
import { buildPhrases, hymnMeter, type ScoreLine } from "./carolScore.ts";

export type CarolId =
  | "deck"
  | "jingle"
  | "bells"
  | "faithful"
  | "silent"
  | "twelve"
  | "frosty"
  | "rudolph"
  | "auld";
export type VoiceId = "alto" | "baritone" | "chorister" | "ghost" | "feral";
export type ChoirSize = "solo" | "duet" | "trio";
export type VoicePartId = "treble" | "lead" | "bass";
export type ColorSpot = "gold" | "red" | "green";
export type HeadpieceId = "choir" | "cap" | "antlers" | "crown" | "party" | "tophat" | "glasses" | "none";
export type ConcreteHeadpieceId = Exclude<HeadpieceId, "choir">;
export type CarolSection = "verse" | "chorus" | "bridge" | "coda";
export type BackingFeel = "oompah" | "waltz" | "sleigh" | "carillon" | "hymn";

export type CarolNote = readonly [midi: number, beats: number];

export interface CarolBackingDef {
  readonly keyRootMidi: number;
  readonly beatsPerBar: 3 | 4;
  readonly vampChords: readonly (readonly number[])[];
  readonly feel: BackingFeel;
}

export interface CarolPhraseSpec {
  readonly notes: readonly CarolNote[];
  readonly upper: readonly CarolNote[];
  readonly bass: readonly CarolNote[];
  readonly restAfterBeats?: number;
  readonly refrain?: boolean;
  readonly section?: CarolSection;
  /** Beats of the first notes sung before the phrase's first bar line. */
  readonly pickupBeats?: number;
  /** Lengths of the bars that start in this phrase, when not the carol's own. */
  readonly bars?: readonly number[];
  /** The earlier phrase whose words this phrase sings again. */
  readonly repeatsLine?: number;
}

export interface CarolDef {
  readonly id: CarolId;
  readonly hymnNo: string;
  readonly title: string;
  readonly tuneName: string;
  readonly meter: string;
  readonly bpm: number;
  readonly vibrato: number;
  readonly backing: CarolBackingDef;
  readonly phrases: readonly CarolPhraseSpec[];
}

export interface VoicePreset {
  readonly id: VoiceId;
  readonly label: string;
  readonly note: string;
  readonly body: BodyMix;
  readonly octaveShift: number;
  readonly tempoScale: number;
  readonly vibratoScale: number;
  readonly f0: number;
  readonly source: Partial<VoiceSource>;
}

export interface HeadpieceDef {
  readonly id: HeadpieceId;
  readonly label: string;
}

export interface ChoirPartDef {
  readonly id: VoicePartId;
  readonly label: string;
  readonly colorSpot: ColorSpot;
  readonly defaultHat: ConcreteHeadpieceId;
  readonly pan: number;
  readonly gain: number;
  readonly body: BodyMix;
  readonly octaveShift: number;
  readonly f0: number;
  readonly source: Partial<VoiceSource>;
}

export interface ChoirSizeDef {
  readonly id: ChoirSize;
  readonly label: string;
  readonly shortLabel: string;
  readonly parts: readonly VoicePartId[];
}

// The public-domain carols follow published transcriptions of each tune:
// Paul Hardy's Xmas Tunebook (Deck the Halls, Jingle Bells, Adeste Fideles),
// the contemporary Stille Nacht, Colin Hume's setting of Frederic Austin's
// Twelve Days, and Leontovych's Shchedryk. Lengths are in beats, chords are
// for the harmonizer, and the backing reads the harmonized parts.

const DECK_VERSE: readonly ScoreLine[] = [
  { melody: "[F] C5:1.5 Bb4:.5 A4:1 G4 | F4 G4 A4 F4", section: "verse" },
  { melody: "[C7] G4:.5 A4 Bb4 G4 [F] A4:1.5 G4:.5 | [C] F4:1 E4 [F] F4:2", section: "verse", refrain: true },
  { melody: "[F] C5:1.5 Bb4:.5 A4:1 G4 | F4 G4 A4 F4", section: "verse" },
  { melody: "[C7] G4:.5 A4 Bb4 G4 [F] A4:1.5 G4:.5 | [C] F4:1 E4 [F] F4:2", section: "verse", refrain: true },
  { melody: "[C7] G4:1.5 A4:.5 Bb4:1 G4 | [F] A4:1.5 Bb4:.5 [C] C5:1 G4", section: "bridge" },
  { melody: "[F] A4:.5 B4 C5:1 [Dm] D5:.5 E5 F5:1 | [G7] E5 D5 [C] C5:2", section: "bridge", refrain: true },
  { melody: "[F] C5:1.5 Bb4:.5 A4:1 G4 | F4 G4 A4 F4", section: "verse" },
  { melody: "[Bb] D5:.5 D5 D5 D5 [F] C5:1.5 Bb4:.5 | [C] A4:1 G4 [F] F4:2", section: "coda", refrain: true },
];

const JINGLE_VERSE: readonly ScoreLine[] = [
  { melody: "[G] D4:1 B4 A4 G4 | D4:3", section: "verse" },
  { melody: "[G] D4:.5 D4 | D4:1 B4 A4 G4 | [C] E4:4", section: "verse", pickup: 1 },
  { melody: "[Am] E4:1 C5 B4 A4 | [D7] F#4:3", section: "verse" },
  { melody: "[D7] D5:1 D5 C5 A4 | [G] B4:3", section: "verse" },
  { melody: "[G] D4:1 B4 A4 G4 | D4:3", section: "verse" },
  { melody: "[G] D4:1 B4 A4 G4 | [C] E4:3", section: "verse" },
  { melody: "[C] E4:.5 | [Am] E4:1 C5 B4 A4 | [G] D5 D5 D5 D5", section: "verse", pickup: 0.5 },
  { melody: "[D7] E5:1 D5 C5 A4 | [G] G4:2", section: "verse" },
];

const JINGLE_CHORUS: readonly ScoreLine[] = [
  { melody: "[G] B4:1 B4 B4:2 | B4:1 B4 B4:2", section: "chorus", label: "bells" },
  { melody: "[G] B4:1 D5 G4:1.5 A4:.5 | B4:4", section: "chorus", label: "way" },
  { melody: "[C] C5:1 C5 C5:1.5 C5:.5 | [G] C5:1 B4 B4 B4:.5 B4", section: "chorus", label: "ride" },
  { melody: "[A7] B4:1 A4 A4 B4 | [D7] A4:2 D5", section: "chorus" },
  { melody: "[G] B4:1 B4 B4:2 | B4:1 B4 B4:2", section: "chorus", sameWordsAs: "bells" },
  { melody: "[G] B4:1 D5 G4:1.5 A4:.5 | B4:4", section: "chorus", sameWordsAs: "way" },
  { melody: "[C] C5:1 C5 C5:1.5 C5:.5 | [G] C5:1 B4 B4 B4:.5 B4", section: "chorus", sameWordsAs: "ride" },
  { melody: "[D7] D5:1 D5 C5 A4 | [G] G4:2", section: "chorus" },
];

// Shchedryk's four-note motif, one bar of three beats.
const bellsMotif = (first: string, second: string) =>
  `[${first}] G4:1 F#4:.5 G4 E4:1 | [${second}] G4:1 F#4:.5 G4 E4:1`;

const BELLS_OSTINATO: readonly ScoreLine[] = [
  { melody: bellsMotif("Em", "Em"), section: "verse" },
  { melody: bellsMotif("Em", "Em"), section: "verse" },
  { melody: bellsMotif("Em", "D"), section: "verse" },
  { melody: bellsMotif("C", "B"), section: "verse" },
  { melody: bellsMotif("C", "G"), section: "verse" },
  { melody: bellsMotif("Am", "Em"), section: "verse" },
  { melody: bellsMotif("C", "Em"), section: "verse" },
  { melody: bellsMotif("Am", "Em"), section: "verse" },
];

const BELLS_RISE: readonly ScoreLine[] = [
  { melody: "[Em] B4:1 A4:.5 B4 G4:1 | B4:1 A4:.5 B4 G4:1", section: "bridge" },
  { melody: "[Em] B4:1 A4:.5 B4 G4:1 | B4:1 A4:.5 B4 G4:1", section: "bridge" },
];

const BELLS_FALL: readonly ScoreLine[] = [
  { melody: "[C] E5:1 E5:.5 E5 D5 C5 | [G] B4:1 B4:.5 B4 A4 G4", section: "bridge" },
  { melody: "[Am] A4:1 A4:.5 A4 B4 A4 | [Em] E4:1 E4:.5 E4 E4:1", section: "bridge" },
];

const BELLS_RUN: readonly ScoreLine[] = [
  { melody: "[B7] B3:.5 C#4 D#4 E4 F#4 G4 | A4 B4 A4:1 G4", section: "chorus", label: "run" },
  { melody: "[B7] B3:.5 C#4 D#4 E4 F#4 G4 | A4 B4 A4:1 G4", section: "chorus", sameWordsAs: "run" },
];

const BELLS_TURN: readonly ScoreLine[] = [
  { melody: bellsMotif("G", "Am"), section: "verse" },
  { melody: bellsMotif("B7", "B7"), section: "verse" },
];

const BELLS_CLOSE: readonly ScoreLine[] = [
  { melody: "[Em] E4:9", section: "coda" },
  { melody: "[B7] B4:1 A4:.5 B4 [Em] E4:1", section: "coda" },
];

const FAITHFUL_VERSE: readonly ScoreLine[] = [
  { melody: "[G] G4:1 | G4:2 D4:1 G4 | [D] A4:2 D4", section: "verse", pickup: 1 },
  { melody: "[G] B4:1 A4 B4 [C] C5 | [G] B4:2 [D] A4:1", section: "verse" },
  {
    melody: "[D] G4:1 | [Em] G4:2 [A] F#4:1 E4 | [D] F#4 G4 A4 B4 | [A7] F#4:2 E4:1.5 [D] D4:3.5",
    section: "verse",
    pickup: 1,
  },
  { melody: "[G] D5:2 C5:1 B4 | [C] C5:2 [G] B4", section: "verse" },
  { melody: "[D] A4:1 B4 [A7] G4 A4 | [D] F#4:1.5 E4:.5 D4:1", section: "verse" },
];

const FAITHFUL_REFRAIN: readonly ScoreLine[] = [
  { melody: "[G] G4:1 | G4 [D] F#4 [G] G4 [D] A4 | [G] G4:2 D4:1", section: "chorus", pickup: 1, label: "adore" },
  { melody: "[G] B4:1 | B4 [D] A4 [G] B4 [D7] C5 | [G] B4:2 [D] A4:1", section: "chorus", pickup: 1, sameWordsAs: "adore" },
  { melody: "[G] B4:1 | [D7] C5 B4 [A7] A4 G4 | [D] F#4:2 [G] G4:1", section: "chorus", pickup: 1, sameWordsAs: "adore" },
  { melody: "[C] C5:1 | [G] B4:2 [D] A4:1.5 [G] G4:3.5", section: "chorus", pickup: 1 },
];

const SILENT_VERSE: readonly ScoreLine[] = [
  { melody: "[C] G4:1.5 A4:.5 G4:1 E4:3", section: "verse" },
  { melody: "[C] G4:1.5 A4:.5 G4:1 E4:3", section: "verse" },
  { melody: "[G] D5:2 D5:1 B4:3", section: "verse" },
  { melody: "[C] C5:2 C5:1 G4:3", section: "verse" },
  { melody: "[F] A4:2 A4:1 C5:1.5 B4:.5 A4:1 | [C] G4:1.5 A4:.5 G4:1 E4:3", section: "bridge" },
  { melody: "[F] A4:2 A4:1 C5:1.5 B4:.5 A4:1 | [C] G4:1.5 A4:.5 G4:1 E4:3", section: "bridge" },
  { melody: "[G7] D5:2 D5:1 F5:1.5 D5:.5 B4:1 | [C] C5:3 E5:3", section: "chorus" },
  { melody: "[C] C5:1.5 G4:.5 E4:1 [G7] G4:1.5 F4:.5 D4:1 | [C] C4:6", section: "coda" },
];

// Frederic Austin's 1909 tune, with its three-beat bars for most gifts.
const twelveCall = (label: string) =>
  ({ melody: "[C7] C4:.5 C4 | [F] C4:1 F4:.5 F4 | [Dm] F4:1 E4:.5", section: "verse", pickup: 1, label }) as const;
const TWELVE_TRUE_LOVE: ScoreLine = {
  melody: "[Dm] F4:.5 | [Gm] G4:.5 A4 [C7] Bb4 G4 | [F] A4:2",
  section: "verse",
  pickup: 0.5,
  sameWordsAs: "trueLove",
};
const TWELVE_PARTRIDGE: ScoreLine = {
  melody: "[C7] A4:.5 Bb4 | [F] C5:1 [Bb] D5:.5 Bb4 | [F] A4:.5 F4 [C7] G4:1 | [F] F4:3",
  section: "coda",
  pickup: 1,
  sameWordsAs: "partridge",
};
const twelveGift = (label: string): ScoreLine => ({
  melody: "[C7] C5:1 G4:.5 A4 Bb4 G4",
  section: "bridge",
  bars: [3],
  label,
});
const TWELVE_DOVES: ScoreLine = { melody: "[C7] C5:1 G4:.5 A4 | Bb4:1", section: "bridge", sameWordsAs: "doves" };
const TWELVE_HENS: ScoreLine = { melody: "[C7] C5:1 G4:.5 A4 Bb4:1", section: "bridge", bars: [3], sameWordsAs: "hens" };
const TWELVE_RINGS: ScoreLine = {
  melody: "[Am] C5:2 [G7] D5:1 B4 | [C7] C5:3",
  section: "chorus",
  bars: [4, 3],
  sameWordsAs: "rings",
};
const TWELVE_LATE_GIFTS: readonly ScoreLine[] = [
  TWELVE_RINGS,
  { melody: "[F] C5:.5 Bb4 A4 G4 F4:1", section: "bridge", bars: [3], sameWordsAs: "birdsLate" },
  { melody: "[Bb] Bb4:1 D4 F4", section: "bridge", bars: [3], sameWordsAs: "hensLate" },
  { melody: "[G7] G4:.5 F4 E4 D4 | [C7] C4:1", section: "bridge", sameWordsAs: "dovesLate" },
  TWELVE_PARTRIDGE,
];
const firstTime = (line: ScoreLine, label: string): ScoreLine => {
  const { sameWordsAs: _, ...rest } = line;
  return { ...rest, label };
};

const TWELVE_DAYS: readonly (readonly ScoreLine[])[] = [
  [
    twelveCall("first"),
    { ...firstTime(TWELVE_TRUE_LOVE, "trueLove"), melody: "[Dm] F4:.5 | [Gm] G4:.5 A4 [C7] Bb4 G4 | [F] A4:1.5" },
    { melody: "[C7] Bb4:.5 | [F] C5:1 [Bb] D5:.5 Bb4 | [F] A4:.5 F4 [C7] G4:1 | [F] F4:3", section: "coda", pickup: 0.5 },
  ],
  [
    { ...twelveCall("second"), melody: "[C7] C4:.5 C4 | [F] C4:.5 F4 F4 F4 | [Dm] F4:1 E4:.5" },
    TWELVE_TRUE_LOVE,
    firstTime(TWELVE_DOVES, "doves"),
    firstTime(TWELVE_PARTRIDGE, "partridge"),
  ],
  [twelveCall("third"), TWELVE_TRUE_LOVE, firstTime(TWELVE_HENS, "hens"), TWELVE_DOVES, TWELVE_PARTRIDGE],
  [
    twelveCall("fourth"),
    TWELVE_TRUE_LOVE,
    firstTime(TWELVE_HENS, "birds"),
    TWELVE_HENS,
    TWELVE_DOVES,
    TWELVE_PARTRIDGE,
  ],
  [
    twelveCall("fifth"),
    TWELVE_TRUE_LOVE,
    ...TWELVE_LATE_GIFTS.map((line, i) =>
      i < 4 ? firstTime(line, ["rings", "birdsLate", "hensLate", "dovesLate"][i]) : line,
    ),
  ],
  [
    twelveCall("twelfth"),
    TWELVE_TRUE_LOVE,
    ...["drummers", "pipers", "lords", "ladies", "maids", "swans", "geese"].map(twelveGift),
    ...TWELVE_LATE_GIFTS,
  ],
];

const DECK: CarolDef = {
  id: "deck",
  hymnNo: "No. 1",
  title: "Deck the Halls",
  tuneName: "NOS GALAN",
  meter: hymnMeter(DECK_VERSE),
  bpm: 132,
  vibrato: 0.28,
  backing: {
    keyRootMidi: 53,
    beatsPerBar: 4,
    vampChords: [
      [53, 57, 60, 65],
      [58, 62, 65],
      [60, 64, 67],
      [53, 57, 60, 65],
    ],
    feel: "oompah",
  },
  phrases: buildPhrases([DECK_VERSE, DECK_VERSE, DECK_VERSE], {
    key: { tonic: 5, mode: "major" },
    beatsPerBar: 4,
    breath: 0.25,
  }),
};

const JINGLE: CarolDef = {
  id: "jingle",
  hymnNo: "No. 2",
  title: "Jingle Bells",
  tuneName: "ONE HORSE OPEN SLEIGH",
  meter: hymnMeter(JINGLE_VERSE),
  bpm: 138,
  vibrato: 0.25,
  backing: {
    keyRootMidi: 55,
    beatsPerBar: 4,
    vampChords: [
      [55, 59, 62, 67],
      [60, 64, 67],
      [57, 62, 66],
      [55, 59, 62, 67],
    ],
    feel: "sleigh",
  },
  phrases: buildPhrases(
    [JINGLE_VERSE, JINGLE_CHORUS, JINGLE_VERSE, { again: JINGLE_CHORUS }],
    { key: { tonic: 7, mode: "major" }, beatsPerBar: 4, breath: 0.5 },
  ),
};

const BELLS: CarolDef = {
  id: "bells",
  hymnNo: "No. 3",
  title: "Carol of the Bells",
  tuneName: "SHCHEDRYK",
  meter: hymnMeter(BELLS_OSTINATO),
  bpm: 156,
  vibrato: 0.2,
  backing: {
    keyRootMidi: 52,
    beatsPerBar: 3,
    vampChords: [
      [52, 55, 59, 64],
      [54, 57, 62],
      [55, 60, 64],
      [54, 59, 62],
    ],
    feel: "carillon",
  },
  phrases: buildPhrases(
    [
      BELLS_OSTINATO,
      BELLS_RISE,
      BELLS_FALL,
      BELLS_RUN,
      BELLS_TURN,
      { again: BELLS_OSTINATO },
      { again: BELLS_RISE },
      { again: BELLS_FALL },
      { again: BELLS_RUN },
      { again: BELLS_TURN },
      BELLS_CLOSE,
    ],
    { key: { tonic: 4, mode: "minor" }, beatsPerBar: 3, breath: 0.25 },
  ),
};

const FAITHFUL: CarolDef = {
  id: "faithful",
  hymnNo: "No. 4",
  title: "O Come, All Ye Faithful",
  tuneName: "ADESTE FIDELES",
  meter: hymnMeter([...FAITHFUL_VERSE, ...FAITHFUL_REFRAIN]),
  bpm: 104,
  vibrato: 0.3,
  backing: {
    keyRootMidi: 55,
    beatsPerBar: 4,
    vampChords: [
      [55, 59, 62, 67],
      [55, 60, 64],
      [57, 62, 66],
      [55, 59, 62, 67],
    ],
    feel: "hymn",
  },
  phrases: buildPhrases(
    [FAITHFUL_VERSE, FAITHFUL_REFRAIN, FAITHFUL_VERSE, { again: FAITHFUL_REFRAIN }],
    { key: { tonic: 7, mode: "major" }, beatsPerBar: 4, breath: 0.5 },
  ),
};

const SILENT: CarolDef = {
  id: "silent",
  hymnNo: "No. 5",
  title: "Silent Night",
  tuneName: "STILLE NACHT",
  meter: hymnMeter(SILENT_VERSE),
  bpm: 108,
  vibrato: 0.45,
  backing: {
    keyRootMidi: 48,
    beatsPerBar: 3,
    vampChords: [
      [60, 64, 67],
      [57, 60, 65],
      [55, 59, 62, 67],
      [60, 64, 67],
    ],
    feel: "waltz",
  },
  phrases: buildPhrases([SILENT_VERSE, SILENT_VERSE, SILENT_VERSE], {
    key: { tonic: 0, mode: "major" },
    beatsPerBar: 3,
    breath: 0.75,
  }),
};

const TWELVE: CarolDef = {
  id: "twelve",
  hymnNo: "No. 6",
  title: "The Twelve Days of Christmas",
  tuneName: "TWELVE DAYS",
  meter: hymnMeter(TWELVE_DAYS[0]),
  bpm: 120,
  vibrato: 0.28,
  backing: {
    keyRootMidi: 53,
    beatsPerBar: 4,
    vampChords: [
      [53, 57, 60, 65],
      [58, 62, 65],
      [60, 64, 67],
      [53, 57, 60, 65],
    ],
    feel: "oompah",
  },
  phrases: buildPhrases(TWELVE_DAYS, {
    key: { tonic: 5, mode: "major" },
    beatsPerBar: 4,
    breath: 0.25,
  }),
};

/** The Christmas carols. Each edition of the card lists its own songs (edition.ts). */
export const CAROLS: readonly CarolDef[] = [
  DECK,
  JINGLE,
  BELLS,
  FAITHFUL,
  SILENT,
  TWELVE,
  {
    id: "frosty",
    hymnNo: "No. 7",
    title: "Frosty the Snowman",
    tuneName: "FROSTY",
    meter: "5.7.9.7.8.6.8.7",
    bpm: 132,
    vibrato: 0.25,
    backing: {
      keyRootMidi: 48,
      beatsPerBar: 4,
      vampChords: [
        [60, 64, 67],
        [57, 60, 65],
        [55, 59, 62, 67],
        [60, 64, 67],
      ],
      feel: "oompah",
    },
    phrases: [
      {
        notes: [
          [67, 2],
          [64, 1.5],
          [65, 0.5],
          [67, 1],
          [72, 2.25],
        ],
        upper: [
          [72, 2],
          [67, 1.5],
          [69, 0.5],
          [72, 1],
          [76, 2.25],
        ],
        bass: [
          [60, 2],
          [60, 1.5],
          [65, 0.5],
          [60, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [71, 0.5],
          [72, 0.5],
          [74, 1],
          [72, 1],
          [71, 1],
          [69, 1],
          [67, 2.25],
        ],
        upper: [
          [74, 0.5],
          [76, 0.5],
          [77, 1],
          [76, 1],
          [74, 1],
          [72, 1],
          [72, 2.25],
        ],
        bass: [
          [67, 0.5],
          [60, 0.5],
          [67, 1],
          [60, 1],
          [67, 1],
          [65, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [71, 0.5],
          [72, 0.5],
          [74, 1],
          [72, 1],
          [71, 0.5],
          [69, 0.5],
          [67, 1],
          [64, 1],
          [69, 1.25],
        ],
        upper: [
          [74, 0.5],
          [76, 0.5],
          [77, 1],
          [76, 1],
          [74, 0.5],
          [72, 0.5],
          [72, 1],
          [67, 1],
          [72, 1.25],
        ],
        bass: [
          [67, 0.5],
          [60, 0.5],
          [67, 1],
          [60, 1],
          [67, 0.5],
          [65, 0.5],
          [60, 1],
          [60, 1],
          [65, 1.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [67, 1],
          [67, 0.5],
          [65, 0.5],
          [64, 1],
          [65, 1],
          [62, 1],
          [60, 2.25],
        ],
        upper: [
          [72, 1],
          [71, 0.5],
          [69, 0.5],
          [67, 1],
          [69, 1],
          [67, 1],
          [64, 2.25],
        ],
        bass: [
          [60, 1],
          [67, 0.5],
          [65, 0.5],
          [60, 1],
          [65, 1],
          [67, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [69, 1],
          [69, 1],
          [72, 1],
          [72, 1],
          [71, 1],
          [69, 1],
          [67, 1],
          [64, 0.5],
        ],
        upper: [
          [72, 1],
          [72, 1],
          [77, 1],
          [76, 1],
          [74, 1],
          [72, 1],
          [72, 1],
          [67, 0.5],
        ],
        bass: [
          [65, 1],
          [65, 1],
          [65, 1],
          [60, 1],
          [67, 1],
          [65, 1],
          [60, 1],
          [60, 0.5],
        ],
        restAfterBeats: 0.5,
        section: "bridge",
      },
      {
        notes: [
          [65, 1],
          [69, 1],
          [67, 1],
          [65, 1],
          [64, 1],
          [62, 2.25],
        ],
        upper: [
          [69, 1],
          [72, 1],
          [72, 1],
          [69, 1],
          [67, 1],
          [67, 2.25],
        ],
        bass: [
          [65, 1],
          [65, 1],
          [60, 1],
          [62, 1],
          [60, 1],
          [67, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "bridge",
      },
      {
        notes: [
          [62, 1],
          [62, 1],
          [67, 1],
          [67, 1],
          [71, 1],
          [71, 1],
          [74, 1],
          [72, 0.5],
        ],
        upper: [
          [67, 1],
          [67, 1],
          [71, 1],
          [71, 1],
          [74, 1],
          [74, 1],
          [77, 1],
          [76, 0.5],
        ],
        bass: [
          [67, 1],
          [67, 1],
          [67, 1],
          [67, 1],
          [67, 1],
          [67, 1],
          [67, 1],
          [60, 0.5],
        ],
        restAfterBeats: 0.5,
        section: "chorus",
      },
      {
        notes: [
          [71, 1],
          [72, 0.5],
          [74, 0.5],
          [72, 1],
          [69, 1],
          [67, 1],
          [72, 2.25],
        ],
        upper: [
          [74, 1],
          [76, 0.5],
          [77, 0.5],
          [76, 1],
          [72, 1],
          [71, 1],
          [76, 2.25],
        ],
        bass: [
          [67, 1],
          [60, 0.5],
          [67, 0.5],
          [60, 1],
          [65, 1],
          [67, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "coda",
      },
    ],
  },
  {
    id: "rudolph",
    hymnNo: "No. 8",
    title: "Rudolph the Red-Nosed Reindeer",
    tuneName: "RUDOLPH",
    meter: "7.7.7.7.7.5.7.7",
    bpm: 136,
    vibrato: 0.24,
    backing: {
      keyRootMidi: 48,
      beatsPerBar: 4,
      vampChords: [
        [60, 64, 67],
        [55, 59, 62, 67],
        [57, 60, 65],
        [60, 64, 67],
      ],
      feel: "sleigh",
    },
    phrases: [
      {
        notes: [
          [67, 0.5],
          [69, 1],
          [67, 0.5],
          [64, 1],
          [72, 1],
          [69, 1],
          [67, 2.25],
        ],
        upper: [
          [72, 0.5],
          [72, 1],
          [72, 0.5],
          [67, 1],
          [76, 1],
          [72, 1],
          [72, 2.25],
        ],
        bass: [
          [60, 0.5],
          [65, 1],
          [60, 0.5],
          [60, 1],
          [60, 1],
          [65, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [67, 0.5],
          [69, 0.5],
          [67, 0.5],
          [69, 0.5],
          [67, 1],
          [72, 1],
          [71, 3],
        ],
        upper: [
          [72, 0.5],
          [72, 0.5],
          [72, 0.5],
          [72, 0.5],
          [72, 1],
          [76, 1],
          [74, 3],
        ],
        bass: [
          [60, 0.5],
          [65, 0.5],
          [60, 0.5],
          [65, 0.5],
          [60, 1],
          [60, 1],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [65, 0.5],
          [67, 1],
          [65, 0.5],
          [62, 1],
          [71, 1],
          [69, 1],
          [67, 2.25],
        ],
        upper: [
          [69, 0.5],
          [71, 1],
          [69, 0.5],
          [67, 1],
          [74, 1],
          [72, 1],
          [71, 2.25],
        ],
        bass: [
          [67, 0.5],
          [67, 1],
          [62, 0.5],
          [67, 1],
          [67, 1],
          [62, 1],
          [67, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [67, 0.5],
          [69, 0.5],
          [67, 0.5],
          [69, 0.5],
          [67, 1],
          [69, 1],
          [64, 3],
        ],
        upper: [
          [71, 0.5],
          [72, 0.5],
          [71, 0.5],
          [72, 0.5],
          [71, 1],
          [72, 1],
          [67, 3],
        ],
        bass: [
          [67, 0.5],
          [62, 0.5],
          [67, 0.5],
          [62, 0.5],
          [67, 1],
          [65, 1],
          [60, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [69, 1],
          [69, 1],
          [72, 1],
          [69, 1],
          [67, 1],
          [64, 1],
          [67, 1.25],
        ],
        upper: [
          [72, 1],
          [72, 1],
          [77, 1],
          [72, 1],
          [72, 1],
          [67, 1],
          [72, 1.25],
        ],
        bass: [
          [65, 1],
          [65, 1],
          [65, 1],
          [65, 1],
          [60, 1],
          [60, 1],
          [60, 1.25],
        ],
        restAfterBeats: 0.75,
        section: "bridge",
      },
      {
        notes: [
          [65, 1],
          [69, 1],
          [67, 1],
          [65, 1],
          [64, 3],
        ],
        upper: [
          [69, 1],
          [72, 1],
          [71, 1],
          [69, 1],
          [67, 3],
        ],
        bass: [
          [62, 1],
          [65, 1],
          [67, 1],
          [62, 1],
          [60, 3],
        ],
        restAfterBeats: 1,
        section: "bridge",
      },
      {
        notes: [
          [62, 1],
          [64, 1],
          [67, 1],
          [69, 1],
          [71, 1],
          [71, 1],
          [71, 1.25],
        ],
        upper: [
          [67, 1],
          [67, 1],
          [71, 1],
          [72, 1],
          [74, 1],
          [74, 1],
          [74, 1.25],
        ],
        bass: [
          [62, 1],
          [60, 1],
          [67, 1],
          [62, 1],
          [67, 1],
          [67, 1],
          [67, 1.25],
        ],
        restAfterBeats: 0.75,
        section: "chorus",
      },
      {
        notes: [
          [67, 0.5],
          [69, 0.5],
          [67, 0.5],
          [69, 0.5],
          [67, 1],
          [74, 1],
          [72, 3],
        ],
        upper: [
          [72, 0.5],
          [72, 0.5],
          [72, 0.5],
          [72, 0.5],
          [71, 1],
          [77, 1],
          [76, 3],
        ],
        bass: [
          [60, 0.5],
          [65, 0.5],
          [60, 0.5],
          [65, 0.5],
          [67, 1],
          [67, 1],
          [60, 3],
        ],
        restAfterBeats: 1,
        section: "coda",
      },
    ],
  },
];

export const VOICES: readonly VoicePreset[] = [
  {
    id: "baritone",
    label: "Cathedral baritone",
    note: "Low adult tract; measured choir tempo.",
    body: { female: 0, child: 0 },
    octaveShift: -12,
    tempoScale: 0.96,
    vibratoScale: 0.85,
    f0: 112,
    source: {
      breathiness: 0.08,
      fry: 0,
      drift: 0,
      tension: 0.35,
      roughness: 0.05,
      brightness: 0.25,
    },
  },
  {
    id: "alto",
    label: "Vesper alto",
    note: "Adult female tract with even choir vibrato.",
    body: { female: 1, child: 0 },
    octaveShift: 0,
    tempoScale: 1.0,
    vibratoScale: 0.9,
    f0: 210,
    source: {
      breathiness: 0.12,
      fry: 0,
      drift: 0,
      tension: 0.3,
      roughness: 0.02,
      brightness: 0.38,
    },
  },
  {
    id: "chorister",
    label: "Treble chorister",
    note: "Youthful airway; bright and slightly brisk.",
    body: { female: 0.35, child: 0.65 },
    octaveShift: 0,
    tempoScale: 1.04,
    vibratoScale: 0.65,
    f0: 275,
    source: {
      breathiness: 0.1,
      fry: 0,
      drift: 0,
      tension: 0.28,
      roughness: 0.01,
      brightness: 0.48,
    },
  },
  {
    id: "ghost",
    label: "Victorian specter",
    note: "Breathy, spectral phantom chorus.",
    body: { female: 0.55, child: 0.15 },
    octaveShift: 0,
    tempoScale: 0.84,
    vibratoScale: 1.35,
    f0: 176,
    source: {
      breathiness: 0.55,
      fry: 0,
      drift: 0,
      tension: 0.22,
      roughness: 0.14,
      brightness: 0.16,
    },
  },
  {
    id: "feral",
    label: "Feral wassailer",
    note: "Pressed, gravelly tavern baritone at speed.",
    body: { female: 0.15, child: 0 },
    octaveShift: -12,
    tempoScale: 1.12,
    vibratoScale: 0.45,
    f0: 124,
    source: {
      breathiness: 0.06,
      fry: 0,
      drift: 0,
      tension: 0.72,
      roughness: 0.32,
      brightness: 0.62,
    },
  },
];

export const HEADPIECES: readonly HeadpieceDef[] = [
  { id: "choir", label: "Trio mix" },
  { id: "cap", label: "Yule cap" },
  { id: "antlers", label: "Stag antlers" },
  { id: "crown", label: "Cracker crown" },
  { id: "party", label: "Party hat" },
  { id: "tophat", label: "Top hat" },
  { id: "glasses", label: "Year glasses" },
  { id: "none", label: "Bare skull" },
];

export const CHOIR_PART_DEFS: Readonly<Record<VoicePartId, ChoirPartDef>> = {
  treble: {
    id: "treble",
    label: "Treble",
    colorSpot: "gold",
    defaultHat: "crown",
    pan: -0.46,
    gain: 0.56,
    body: { female: 0.55, child: 0.45 },
    octaveShift: 0,
    f0: 265,
    source: {
      breathiness: 0.1,
      fry: 0,
      drift: 0,
      tension: 0.28,
      roughness: 0.02,
      brightness: 0.46,
    },
  },
  lead: {
    id: "lead",
    label: "Lead",
    colorSpot: "red",
    defaultHat: "cap",
    pan: 0,
    gain: 0.72,
    body: { female: 0, child: 0 },
    octaveShift: 0,
    f0: 112,
    source: {
      breathiness: 0.08,
      fry: 0,
      drift: 0,
      tension: 0.35,
      roughness: 0.05,
      brightness: 0.25,
    },
  },
  bass: {
    id: "bass",
    label: "Bass",
    colorSpot: "green",
    defaultHat: "antlers",
    pan: 0.46,
    gain: 0.64,
    body: { female: 0, child: 0 },
    octaveShift: -12,
    f0: 105,
    source: {
      breathiness: 0.06,
      fry: 0,
      drift: 0,
      tension: 0.34,
      roughness: 0.04,
      brightness: 0.22,
    },
  },
};

export const CHOIR_SIZES: readonly ChoirSizeDef[] = [
  { id: "trio", label: "Trio (3-part)", shortLabel: "3-PART", parts: ["treble", "lead", "bass"] },
  { id: "duet", label: "Duet (2-part)", shortLabel: "2-PART", parts: ["treble", "lead"] },
  { id: "solo", label: "Solo", shortLabel: "SOLO", parts: ["lead"] },
];

export const CHOIR_SIZE_PARTS: Readonly<Record<ChoirSize, readonly VoicePartId[]>> = {
  solo: ["lead"],
  duet: ["treble", "lead"],
  trio: ["treble", "lead", "bass"],
};

export const CHOIR_SIZE_BY_ID: Readonly<Record<ChoirSize, ChoirSizeDef>> = Object.fromEntries(
  CHOIR_SIZES.map((size) => [size.id, size]),
) as Record<ChoirSize, ChoirSizeDef>;

const SONGS: readonly CarolDef[] = [...CAROLS, AULD_LANG_SYNE];

export const CAROL_BY_ID: Readonly<Record<CarolId, CarolDef>> = Object.fromEntries(
  SONGS.map((carol) => [carol.id, carol]),
) as Record<CarolId, CarolDef>;

export const CAROL_INDEX_BY_ID: Readonly<Record<CarolId, number>> = Object.fromEntries(
  SONGS.map((carol, index) => [carol.id, index]),
) as Record<CarolId, number>;

export const VOICE_BY_ID: Readonly<Record<VoiceId, VoicePreset>> = Object.fromEntries(
  VOICES.map((voice) => [voice.id, voice]),
) as Record<VoiceId, VoicePreset>;

export const HEADPIECE_BY_ID: Readonly<Record<HeadpieceId, HeadpieceDef>> = Object.fromEntries(
  HEADPIECES.map((piece) => [piece.id, piece]),
) as Record<HeadpieceId, HeadpieceDef>;

export function resolvePartHeadpiece(
  hat: HeadpieceId,
  part: VoicePartId,
  mix?: Readonly<Record<VoicePartId, ConcreteHeadpieceId>>,
): ConcreteHeadpieceId {
  return hat === "choir" ? (mix?.[part] ?? CHOIR_PART_DEFS[part].defaultHat) : hat;
}

export function resolvePartOctaveShift(
  choir: ChoirSize,
  part: VoicePartId,
  voice: VoicePreset,
): number {
  if (part === "treble") return CHOIR_PART_DEFS.treble.octaveShift;
  if (part === "bass") return CHOIR_PART_DEFS.bass.octaveShift;
  return choir === "trio" ? 0 : voice.octaveShift;
}

export function resolvePartPan(choir: ChoirSize, part: VoicePartId): number {
  if (choir === "solo") return 0;
  if (choir === "duet") return part === "treble" ? -0.34 : 0.34;
  return CHOIR_PART_DEFS[part].pan;
}

export function resolvePartGain(choir: ChoirSize, part: VoicePartId): number {
  if (choir === "solo") return 1;
  if (choir === "duet") return part === "lead" ? 0.8 : 0.64;
  return CHOIR_PART_DEFS[part].gain;
}

export function resolvePartBody(part: VoicePartId, voice: VoicePreset): BodyMix {
  return part === "lead" ? voice.body : CHOIR_PART_DEFS[part].body;
}

export function resolvePartF0(part: VoicePartId, voice: VoicePreset): number {
  return part === "lead" ? voice.f0 : CHOIR_PART_DEFS[part].f0;
}

export function resolvePartSource(part: VoicePartId, voice: VoicePreset): Partial<VoiceSource> {
  return part === "lead" ? voice.source : CHOIR_PART_DEFS[part].source;
}
