import type { BodyMix, VoiceSource } from "../vocal/chimera/wasm/types.ts";

export type CarolId =
  | "deck"
  | "jingle"
  | "bells"
  | "faithful"
  | "silent"
  | "twelve"
  | "frosty"
  | "rudolph";
export type VoiceId = "alto" | "baritone" | "chorister" | "ghost" | "feral";
export type ChoirSize = "solo" | "duet" | "trio";
export type VoicePartId = "treble" | "lead" | "bass";
export type ColorSpot = "gold" | "red" | "green";
export type HeadpieceId = "choir" | "cap" | "antlers" | "crown" | "none";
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

const DECK_LINE: readonly CarolNote[] = [
  [72, 1.5],
  [70, 0.5],
  [69, 1],
  [67, 1],
  [65, 1],
  [67, 1],
  [69, 1],
  [65, 0.75],
];

const DECK_LINE_UPPER: readonly CarolNote[] = [
  [77, 1.5],
  [74, 0.5],
  [72, 1],
  [70, 1],
  [69, 1],
  [70, 1],
  [72, 1],
  [69, 0.75],
];

const DECK_LINE_BASS: readonly CarolNote[] = [
  [65, 1.5],
  [67, 0.5],
  [65, 1],
  [60, 1],
  [65, 1],
  [60, 1],
  [65, 1],
  [65, 0.75],
];

const DECK_REFRAIN: readonly CarolNote[] = [
  [67, 0.5],
  [69, 0.5],
  [70, 0.5],
  [67, 0.5],
  [69, 1.5],
  [67, 0.5],
  [65, 1],
  [64, 1],
  [65, 1.25],
];

const DECK_REFRAIN_UPPER: readonly CarolNote[] = [
  [70, 0.5],
  [72, 0.5],
  [74, 0.5],
  [70, 0.5],
  [72, 1.5],
  [70, 0.5],
  [69, 1],
  [67, 1],
  [69, 1.25],
];

const DECK_REFRAIN_BASS: readonly CarolNote[] = [
  [60, 0.5],
  [65, 0.5],
  [67, 0.5],
  [60, 0.5],
  [65, 1.5],
  [60, 0.5],
  [65, 1],
  [60, 1],
  [65, 1.25],
];

const DECK_BRIDGE: readonly CarolNote[] = [
  [67, 1.5],
  [69, 0.5],
  [70, 1],
  [67, 1],
  [69, 1.5],
  [70, 0.5],
  [72, 1],
  [67, 0.75],
];

const DECK_BRIDGE_UPPER: readonly CarolNote[] = [
  [70, 1.5],
  [72, 0.5],
  [74, 1],
  [72, 1],
  [72, 1.5],
  [74, 0.5],
  [76, 1],
  [72, 0.75],
];

const DECK_BRIDGE_BASS: readonly CarolNote[] = [
  [67, 1.5],
  [65, 0.5],
  [67, 1],
  [60, 1],
  [65, 1.5],
  [67, 0.5],
  [60, 1],
  [60, 0.75],
];

const DECK_BRIDGE_REFRAIN: readonly CarolNote[] = [
  [69, 0.5],
  [71, 0.5],
  [72, 1],
  [74, 0.5],
  [76, 0.5],
  [77, 1],
  [76, 1],
  [74, 1],
  [72, 1.25],
];

const DECK_BRIDGE_REFRAIN_UPPER: readonly CarolNote[] = [
  [72, 0.5],
  [74, 0.5],
  [76, 1],
  [79, 0.5],
  [79, 0.5],
  [77, 1],
  [79, 1],
  [79, 1],
  [76, 1.25],
];

const DECK_BRIDGE_REFRAIN_BASS: readonly CarolNote[] = [
  [65, 0.5],
  [67, 0.5],
  [60, 1],
  [67, 0.5],
  [60, 0.5],
  [65, 1],
  [60, 1],
  [67, 1],
  [60, 1.25],
];

const DECK_CODA_REFRAIN: readonly CarolNote[] = [
  [74, 0.5],
  [74, 0.5],
  [74, 0.5],
  [74, 0.5],
  [72, 1.5],
  [70, 0.5],
  [69, 1],
  [67, 1],
  [65, 1.25],
];

const DECK_CODA_REFRAIN_UPPER: readonly CarolNote[] = [
  [77, 0.5],
  [77, 0.5],
  [77, 0.5],
  [77, 0.5],
  [77, 1.5],
  [74, 0.5],
  [72, 1],
  [72, 1],
  [69, 1.25],
];

const DECK_CODA_REFRAIN_BASS: readonly CarolNote[] = [
  [58, 0.5],
  [58, 0.5],
  [58, 0.5],
  [58, 0.5],
  [60, 1.5],
  [67, 0.5],
  [60, 1],
  [60, 1],
  [65, 1.25],
];

const JINGLE_VERSE_A: readonly CarolNote[] = [
  [62, 1],
  [71, 1],
  [69, 1],
  [67, 1],
  [62, 3],
];

const JINGLE_VERSE_A_UPPER: readonly CarolNote[] = [
  [67, 1],
  [74, 1],
  [72, 1],
  [71, 1],
  [67, 3],
];

const JINGLE_VERSE_A_BASS: readonly CarolNote[] = [
  [62, 1],
  [67, 1],
  [62, 1],
  [67, 1],
  [62, 3],
];

const BELLS_OSTINATO_A: readonly CarolNote[] = [
  [67, 1],
  [66, 0.5],
  [67, 0.5],
  [64, 0.75],
];

const BELLS_OSTINATO_B: readonly CarolNote[] = [
  [71, 1],
  [69, 0.5],
  [71, 0.5],
  [67, 0.75],
];

export const CAROLS: readonly CarolDef[] = [
  {
    id: "deck",
    hymnNo: "No. 1",
    title: "Deck the Halls",
    tuneName: "NOS GALAN",
    meter: "8.9.8.9.8.9.8.9",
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
    phrases: [
      {
        notes: DECK_LINE,
        upper: DECK_LINE_UPPER,
        bass: DECK_LINE_BASS,
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: DECK_REFRAIN,
        upper: DECK_REFRAIN_UPPER,
        bass: DECK_REFRAIN_BASS,
        restAfterBeats: 0.75,
        refrain: true,
        section: "verse",
      },
      {
        notes: DECK_LINE,
        upper: DECK_LINE_UPPER,
        bass: DECK_LINE_BASS,
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: DECK_REFRAIN,
        upper: DECK_REFRAIN_UPPER,
        bass: DECK_REFRAIN_BASS,
        restAfterBeats: 0.75,
        refrain: true,
        section: "verse",
      },
      {
        notes: DECK_BRIDGE,
        upper: DECK_BRIDGE_UPPER,
        bass: DECK_BRIDGE_BASS,
        restAfterBeats: 0.25,
        section: "bridge",
      },
      {
        notes: DECK_BRIDGE_REFRAIN,
        upper: DECK_BRIDGE_REFRAIN_UPPER,
        bass: DECK_BRIDGE_REFRAIN_BASS,
        restAfterBeats: 0.75,
        refrain: true,
        section: "bridge",
      },
      {
        notes: DECK_LINE,
        upper: DECK_LINE_UPPER,
        bass: DECK_LINE_BASS,
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: DECK_CODA_REFRAIN,
        upper: DECK_CODA_REFRAIN_UPPER,
        bass: DECK_CODA_REFRAIN_BASS,
        restAfterBeats: 0.75,
        refrain: true,
        section: "coda",
      },
    ],
  },
  {
    id: "jingle",
    hymnNo: "No. 2",
    title: "Jingle Bells",
    tuneName: "ONE HORSE OPEN SLEIGH",
    meter: "5.6.5.5.5.5.6.5.6.5.8.5",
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
    phrases: [
      {
        notes: JINGLE_VERSE_A,
        upper: JINGLE_VERSE_A_UPPER,
        bass: JINGLE_VERSE_A_BASS,
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [62, 1],
          [71, 1],
          [69, 1],
          [67, 1],
          [64, 1],
          [64, 2],
        ],
        upper: [
          [67, 1],
          [74, 1],
          [72, 1],
          [71, 1],
          [67, 1],
          [67, 2],
        ],
        bass: [
          [62, 1],
          [67, 1],
          [62, 1],
          [67, 1],
          [60, 1],
          [60, 2],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [64, 1],
          [72, 1],
          [71, 1],
          [69, 1],
          [66, 3],
        ],
        upper: [
          [67, 1],
          [76, 1],
          [74, 1],
          [72, 1],
          [69, 3],
        ],
        bass: [
          [60, 1],
          [60, 1],
          [67, 1],
          [62, 1],
          [62, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [74, 1],
          [74, 1],
          [72, 1],
          [69, 1],
          [71, 3],
        ],
        upper: [
          [78, 1],
          [78, 1],
          [76, 1],
          [72, 1],
          [74, 3],
        ],
        bass: [
          [62, 1],
          [62, 1],
          [60, 1],
          [62, 1],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: JINGLE_VERSE_A,
        upper: JINGLE_VERSE_A_UPPER,
        bass: JINGLE_VERSE_A_BASS,
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [62, 1],
          [71, 1],
          [69, 1],
          [67, 1],
          [64, 3],
        ],
        upper: [
          [67, 1],
          [74, 1],
          [72, 1],
          [71, 1],
          [67, 3],
        ],
        bass: [
          [62, 1],
          [67, 1],
          [62, 1],
          [67, 1],
          [60, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [64, 1],
          [72, 1],
          [71, 1],
          [69, 1],
          [74, 1.5],
          [74, 1.5],
        ],
        upper: [
          [67, 1],
          [76, 1],
          [74, 1],
          [72, 1],
          [78, 1.5],
          [78, 1.5],
        ],
        bass: [
          [60, 1],
          [60, 1],
          [67, 1],
          [62, 1],
          [62, 1.5],
          [62, 1.5],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [76, 1],
          [74, 1],
          [72, 1],
          [69, 1],
          [67, 3],
        ],
        upper: [
          [79, 1],
          [78, 1],
          [76, 1],
          [72, 1],
          [71, 3],
        ],
        bass: [
          [60, 1],
          [62, 1],
          [60, 1],
          [62, 1],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [71, 1],
          [71, 1],
          [71, 2],
          [71, 1],
          [71, 1],
          [71, 1.5],
        ],
        upper: [
          [74, 1],
          [74, 1],
          [74, 2],
          [74, 1],
          [74, 1],
          [74, 1.5],
        ],
        bass: [
          [67, 1],
          [67, 1],
          [67, 2],
          [67, 1],
          [67, 1],
          [67, 1.5],
        ],
        restAfterBeats: 0.5,
        section: "chorus",
      },
      {
        notes: [
          [71, 1],
          [74, 1],
          [67, 1.5],
          [69, 0.5],
          [71, 3],
        ],
        upper: [
          [74, 1],
          [79, 1],
          [71, 1.5],
          [72, 0.5],
          [74, 3],
        ],
        bass: [
          [67, 1],
          [71, 1],
          [67, 1.5],
          [62, 0.5],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "chorus",
      },
      {
        notes: [
          [72, 1],
          [72, 1],
          [72, 1.5],
          [72, 0.5],
          [72, 1],
          [71, 1],
          [71, 1],
          [71, 1],
        ],
        upper: [
          [76, 1],
          [76, 1],
          [76, 1.5],
          [76, 0.5],
          [76, 1],
          [74, 1],
          [74, 1],
          [74, 1],
        ],
        bass: [
          [60, 1],
          [60, 1],
          [60, 1.5],
          [64, 0.5],
          [60, 1],
          [67, 1],
          [67, 1],
          [67, 1],
        ],
        restAfterBeats: 0,
        section: "chorus",
      },
      {
        notes: [
          [74, 1],
          [74, 1],
          [72, 1],
          [69, 1],
          [67, 3],
        ],
        upper: [
          [78, 1],
          [78, 1],
          [76, 1],
          [72, 1],
          [71, 3],
        ],
        bass: [
          [62, 1],
          [62, 1],
          [60, 1],
          [62, 1],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "chorus",
      },
    ],
  },
  {
    id: "bells",
    hymnNo: "No. 3",
    title: "Carol of the Bells",
    tuneName: "SHCHEDRYK",
    meter: "4.4.4.4.4.4.4.4.4.4.4.4",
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
    phrases: [
      {
        notes: BELLS_OSTINATO_A,
        upper: [
          [71, 1],
          [71, 0.5],
          [71, 0.5],
          [67, 0.75],
        ],
        bass: [
          [64, 1],
          [62, 0.5],
          [64, 0.5],
          [64, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: BELLS_OSTINATO_A,
        upper: [
          [71, 1],
          [69, 0.5],
          [71, 0.5],
          [67, 0.75],
        ],
        bass: [
          [64, 1],
          [62, 0.5],
          [64, 0.5],
          [64, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: BELLS_OSTINATO_A,
        upper: [
          [72, 1],
          [71, 0.5],
          [72, 0.5],
          [67, 0.75],
        ],
        bass: [
          [60, 1],
          [59, 0.5],
          [60, 0.5],
          [60, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: BELLS_OSTINATO_A,
        upper: [
          [71, 1],
          [69, 0.5],
          [71, 0.5],
          [67, 0.75],
        ],
        bass: [
          [64, 1],
          [59, 0.5],
          [64, 0.5],
          [64, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "verse",
      },
      {
        notes: BELLS_OSTINATO_B,
        upper: [
          [76, 1],
          [72, 0.5],
          [76, 0.5],
          [72, 0.75],
        ],
        bass: [
          [64, 1],
          [57, 0.5],
          [64, 0.5],
          [60, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "bridge",
      },
      {
        notes: BELLS_OSTINATO_B,
        upper: [
          [76, 1],
          [74, 0.5],
          [76, 0.5],
          [71, 0.75],
        ],
        bass: [
          [64, 1],
          [62, 0.5],
          [64, 0.5],
          [64, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "bridge",
      },
      {
        notes: [
          [74, 1],
          [72, 0.5],
          [74, 0.5],
          [71, 0.75],
        ],
        upper: [
          [79, 1],
          [76, 0.5],
          [78, 0.5],
          [76, 0.75],
        ],
        bass: [
          [62, 1],
          [60, 0.5],
          [62, 0.5],
          [64, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "bridge",
      },
      {
        notes: [
          [76, 1],
          [74, 0.5],
          [76, 0.5],
          [71, 0.75],
        ],
        upper: [
          [79, 1],
          [78, 0.5],
          [79, 0.5],
          [74, 0.75],
        ],
        bass: [
          [64, 1],
          [62, 0.5],
          [64, 0.5],
          [59, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "bridge",
      },
      {
        notes: [
          [76, 1],
          [74, 0.5],
          [72, 0.5],
          [71, 0.75],
        ],
        upper: [
          [79, 1],
          [78, 0.5],
          [76, 0.5],
          [74, 0.75],
        ],
        bass: [
          [64, 1],
          [62, 0.5],
          [60, 0.5],
          [67, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "coda",
      },
      {
        notes: [
          [71, 1],
          [69, 0.5],
          [67, 0.5],
          [66, 0.75],
        ],
        upper: [
          [76, 1],
          [72, 0.5],
          [71, 0.5],
          [71, 0.75],
        ],
        bass: [
          [64, 1],
          [57, 0.5],
          [64, 0.5],
          [59, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "coda",
      },
      {
        notes: BELLS_OSTINATO_A,
        upper: [
          [71, 1],
          [69, 0.5],
          [71, 0.5],
          [67, 0.75],
        ],
        bass: [
          [64, 1],
          [62, 0.5],
          [64, 0.5],
          [64, 0.75],
        ],
        restAfterBeats: 0.25,
        section: "coda",
      },
      {
        notes: [
          [69, 1],
          [67, 0.5],
          [66, 0.5],
          [64, 3],
        ],
        upper: [
          [72, 1],
          [71, 0.5],
          [69, 0.5],
          [67, 3],
        ],
        bass: [
          [57, 1],
          [64, 0.5],
          [59, 0.5],
          [64, 3],
        ],
        restAfterBeats: 1,
        section: "coda",
      },
    ],
  },
  {
    id: "faithful",
    hymnNo: "No. 4",
    title: "O Come, All Ye Faithful",
    tuneName: "ADESTE FIDELES",
    meter: "6.6.5.5.7.7.7.4",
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
    phrases: [
      {
        notes: [
          [67, 1.5],
          [67, 0.5],
          [62, 1],
          [67, 1],
          [69, 1.5],
          [62, 1.5],
        ],
        upper: [
          [71, 1.5],
          [71, 0.5],
          [66, 1],
          [71, 1],
          [72, 1.5],
          [66, 1.5],
        ],
        bass: [
          [67, 1.5],
          [67, 0.5],
          [62, 1],
          [64, 1],
          [62, 1.5],
          [62, 1.5],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [71, 1],
          [69, 1],
          [71, 1],
          [72, 1],
          [71, 1.5],
          [69, 1.5],
        ],
        upper: [
          [74, 1],
          [72, 1],
          [74, 1],
          [76, 1],
          [74, 1.5],
          [72, 1.5],
        ],
        bass: [
          [67, 1],
          [62, 1],
          [64, 1],
          [60, 1],
          [62, 1.5],
          [62, 1.5],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [67, 1.5],
          [67, 1.5],
          [66, 1],
          [64, 1.5],
          [66, 1.5],
        ],
        upper: [
          [71, 1.5],
          [71, 1.5],
          [69, 1],
          [67, 1.5],
          [69, 1.5],
        ],
        bass: [
          [64, 1.5],
          [67, 1.5],
          [62, 1],
          [64, 1.5],
          [62, 1.5],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [67, 1],
          [69, 1],
          [71, 1.5],
          [69, 0.5],
          [67, 3],
        ],
        upper: [
          [71, 1],
          [72, 1],
          [74, 1.5],
          [72, 0.5],
          [71, 3],
        ],
        bass: [
          [64, 1],
          [60, 1],
          [62, 1.5],
          [62, 0.5],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [67, 1],
          [67, 1],
          [66, 1],
          [67, 1],
          [69, 1],
          [67, 1],
          [62, 1.25],
        ],
        upper: [
          [71, 1],
          [71, 1],
          [69, 1],
          [71, 1],
          [72, 1],
          [71, 1],
          [66, 1.25],
        ],
        bass: [
          [67, 1],
          [67, 1],
          [62, 1],
          [64, 1],
          [62, 1],
          [67, 1],
          [62, 1.25],
        ],
        restAfterBeats: 0.75,
        section: "chorus",
      },
      {
        notes: [
          [71, 1],
          [71, 1],
          [69, 1],
          [71, 1],
          [72, 1],
          [71, 1],
          [69, 1.25],
        ],
        upper: [
          [74, 1],
          [74, 1],
          [72, 1],
          [74, 1],
          [76, 1],
          [74, 1],
          [74, 1.25],
        ],
        bass: [
          [67, 1],
          [67, 1],
          [62, 1],
          [67, 1],
          [60, 1],
          [67, 1],
          [62, 1.25],
        ],
        restAfterBeats: 0.75,
        section: "chorus",
      },
      {
        notes: [
          [74, 1],
          [72, 1],
          [71, 1],
          [72, 1],
          [74, 1],
          [76, 1],
          [79, 1.5],
        ],
        upper: [
          [79, 1],
          [76, 1],
          [74, 1],
          [76, 1],
          [78, 1],
          [79, 1],
          [79, 1.5],
        ],
        bass: [
          [67, 1],
          [60, 1],
          [67, 1],
          [60, 1],
          [62, 1],
          [60, 1],
          [67, 1.5],
        ],
        restAfterBeats: 0.5,
        section: "chorus",
      },
      {
        notes: [
          [72, 1.5],
          [71, 0.5],
          [69, 2],
          [67, 3],
        ],
        upper: [
          [76, 1.5],
          [74, 0.5],
          [74, 2],
          [71, 3],
        ],
        bass: [
          [60, 1.5],
          [67, 0.5],
          [62, 2],
          [67, 3],
        ],
        restAfterBeats: 1,
        section: "coda",
      },
    ],
  },
  {
    id: "silent",
    hymnNo: "No. 5",
    title: "Silent Night",
    tuneName: "STILLE NACHT",
    meter: "4.4.3.3.9.9.7.7",
    bpm: 78,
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
    phrases: [
      {
        notes: [
          [67, 1.5],
          [69, 0.5],
          [67, 1],
          [64, 2.25],
        ],
        upper: [
          [72, 1.5],
          [72, 0.5],
          [72, 1],
          [67, 2.25],
        ],
        bass: [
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
          [67, 1.5],
          [69, 0.5],
          [67, 1],
          [64, 2.25],
        ],
        upper: [
          [72, 1.5],
          [72, 0.5],
          [72, 1],
          [72, 2.25],
        ],
        bass: [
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
          [74, 2],
          [74, 1],
          [71, 2.25],
        ],
        upper: [
          [79, 2],
          [77, 1],
          [74, 2.25],
        ],
        bass: [
          [67, 2],
          [67, 1],
          [67, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [72, 2],
          [72, 1],
          [67, 2.25],
        ],
        upper: [
          [76, 2],
          [76, 1],
          [72, 2.25],
        ],
        bass: [
          [60, 2],
          [64, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "verse",
      },
      {
        notes: [
          [69, 2],
          [69, 1],
          [72, 1.5],
          [71, 0.5],
          [69, 1],
          [67, 1.5],
          [69, 0.5],
          [67, 1],
          [64, 2.25],
        ],
        upper: [
          [72, 2],
          [72, 1],
          [77, 1.5],
          [74, 0.5],
          [72, 1],
          [72, 1.5],
          [72, 0.5],
          [72, 1],
          [67, 2.25],
        ],
        bass: [
          [65, 2],
          [65, 1],
          [65, 1.5],
          [67, 0.5],
          [65, 1],
          [60, 1.5],
          [65, 0.5],
          [60, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "bridge",
      },
      {
        notes: [
          [69, 2],
          [69, 1],
          [72, 1.5],
          [71, 0.5],
          [69, 1],
          [67, 1.5],
          [69, 0.5],
          [67, 1],
          [64, 2.25],
        ],
        upper: [
          [77, 2],
          [77, 1],
          [77, 1.5],
          [74, 0.5],
          [76, 1],
          [76, 1.5],
          [77, 0.5],
          [74, 1],
          [72, 2.25],
        ],
        bass: [
          [65, 2],
          [65, 1],
          [65, 1.5],
          [67, 0.5],
          [57, 1],
          [60, 1.5],
          [65, 0.5],
          [67, 1],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "bridge",
      },
      {
        notes: [
          [74, 2],
          [74, 1],
          [77, 1.5],
          [74, 0.5],
          [71, 1],
          [72, 3],
          [76, 2.25],
        ],
        upper: [
          [79, 2],
          [79, 1],
          [77, 1.5],
          [79, 0.5],
          [74, 1],
          [76, 3],
          [79, 2.25],
        ],
        bass: [
          [67, 2],
          [67, 1],
          [62, 1.5],
          [67, 0.5],
          [67, 1],
          [60, 3],
          [60, 2.25],
        ],
        restAfterBeats: 0.75,
        section: "chorus",
      },
      {
        notes: [
          [72, 1.5],
          [67, 0.5],
          [64, 1],
          [67, 1.5],
          [65, 0.5],
          [62, 1],
          [60, 5],
        ],
        upper: [
          [76, 1.5],
          [72, 0.5],
          [67, 1],
          [71, 1.5],
          [69, 0.5],
          [67, 1],
          [64, 5],
        ],
        bass: [
          [60, 1.5],
          [64, 0.5],
          [60, 1],
          [67, 1.5],
          [62, 0.5],
          [67, 1],
          [60, 5],
        ],
        restAfterBeats: 1,
        section: "coda",
      },
    ],
  },
  {
    id: "twelve",
    hymnNo: "No. 6",
    title: "The Twelve Days of Christmas",
    tuneName: "TWELVE DAYS",
    meter: "7.6.7.7.6.4.4.3.4.8",
    bpm: 126,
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
    phrases: [
      {
        notes: [
          [60, 0.5],
          [60, 0.5],
          [60, 1],
          [65, 0.5],
          [65, 0.5],
          [65, 2],
          [64, 1.5],
        ],
        upper: [
          [65, 0.5],
          [65, 0.5],
          [65, 1],
          [69, 0.5],
          [69, 0.5],
          [69, 2],
          [67, 1.5],
        ],
        bass: [
          [60, 0.5],
          [60, 0.5],
          [60, 1],
          [65, 0.5],
          [65, 0.5],
          [65, 2],
          [60, 1.5],
        ],
        restAfterBeats: 1.5,
        section: "verse",
      },
      {
        notes: [
          [65, 0.5],
          [67, 0.5],
          [69, 1],
          [70, 1],
          [67, 1],
          [69, 3],
        ],
        upper: [
          [69, 0.5],
          [70, 0.5],
          [72, 1],
          [74, 1],
          [70, 1],
          [72, 3],
        ],
        bass: [
          [65, 0.5],
          [60, 0.5],
          [65, 1],
          [58, 1],
          [60, 1],
          [65, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [65, 1],
          [67, 0.5],
          [69, 0.5],
          [70, 1],
          [67, 1],
          [64, 1],
          [65, 2],
        ],
        upper: [
          [69, 1],
          [70, 0.5],
          [72, 0.5],
          [74, 1],
          [70, 1],
          [67, 1],
          [69, 2],
        ],
        bass: [
          [65, 1],
          [60, 0.5],
          [65, 0.5],
          [58, 1],
          [60, 1],
          [60, 1],
          [65, 2],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [60, 0.5],
          [60, 0.5],
          [60, 1],
          [65, 0.5],
          [65, 0.5],
          [65, 2],
          [64, 1.5],
        ],
        upper: [
          [65, 0.5],
          [65, 0.5],
          [65, 1],
          [69, 0.5],
          [69, 0.5],
          [69, 2],
          [67, 1.5],
        ],
        bass: [
          [60, 0.5],
          [60, 0.5],
          [60, 1],
          [65, 0.5],
          [65, 0.5],
          [65, 2],
          [60, 1.5],
        ],
        restAfterBeats: 1.5,
        section: "verse",
      },
      {
        notes: [
          [65, 0.5],
          [67, 0.5],
          [69, 1],
          [70, 1],
          [67, 1],
          [69, 3],
        ],
        upper: [
          [69, 0.5],
          [70, 0.5],
          [72, 1],
          [74, 1],
          [70, 1],
          [72, 3],
        ],
        bass: [
          [65, 0.5],
          [60, 0.5],
          [65, 1],
          [58, 1],
          [60, 1],
          [65, 3],
        ],
        restAfterBeats: 1,
        section: "verse",
      },
      {
        notes: [
          [72, 2],
          [74, 1.5],
          [71, 0.5],
          [72, 3],
        ],
        upper: [
          [76, 2],
          [77, 1.5],
          [74, 0.5],
          [76, 3],
        ],
        bass: [
          [60, 2],
          [62, 1.5],
          [67, 0.5],
          [60, 3],
        ],
        restAfterBeats: 1,
        section: "chorus",
      },
      {
        notes: [
          [72, 1],
          [70, 0.5],
          [69, 0.5],
          [67, 1.5],
        ],
        upper: [
          [77, 1],
          [74, 0.5],
          [72, 0.5],
          [70, 1.5],
        ],
        bass: [
          [65, 1],
          [58, 0.5],
          [65, 0.5],
          [60, 1.5],
        ],
        restAfterBeats: 0.5,
        section: "chorus",
      },
      {
        notes: [
          [65, 1],
          [67, 1],
          [69, 1.5],
        ],
        upper: [
          [69, 1],
          [70, 1],
          [72, 1.5],
        ],
        bass: [
          [65, 1],
          [60, 1],
          [65, 1.5],
        ],
        restAfterBeats: 0.5,
        section: "chorus",
      },
      {
        notes: [
          [70, 1],
          [67, 0.5],
          [65, 0.5],
          [64, 1.5],
        ],
        upper: [
          [74, 1],
          [70, 0.5],
          [69, 0.5],
          [67, 1.5],
        ],
        bass: [
          [58, 1],
          [60, 0.5],
          [65, 0.5],
          [60, 1.5],
        ],
        restAfterBeats: 0.5,
        section: "chorus",
      },
      {
        notes: [
          [60, 0.5],
          [62, 0.5],
          [65, 1],
          [67, 0.5],
          [69, 0.5],
          [70, 1],
          [67, 1],
          [65, 2],
        ],
        upper: [
          [64, 0.5],
          [65, 0.5],
          [69, 1],
          [70, 0.5],
          [72, 0.5],
          [74, 1],
          [70, 1],
          [69, 2],
        ],
        bass: [
          [60, 0.5],
          [58, 0.5],
          [65, 1],
          [60, 0.5],
          [65, 0.5],
          [58, 1],
          [60, 1],
          [65, 2],
        ],
        restAfterBeats: 1,
        section: "coda",
      },
    ],
  },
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

export const CAROL_BY_ID: Readonly<Record<CarolId, CarolDef>> = Object.fromEntries(
  CAROLS.map((carol) => [carol.id, carol]),
) as Record<CarolId, CarolDef>;

export const CAROL_INDEX_BY_ID: Readonly<Record<CarolId, number>> = Object.fromEntries(
  CAROLS.map((carol, index) => [carol.id, index]),
) as Record<CarolId, number>;

export const VOICE_BY_ID: Readonly<Record<VoiceId, VoicePreset>> = Object.fromEntries(
  VOICES.map((voice) => [voice.id, voice]),
) as Record<VoiceId, VoicePreset>;

export const HEADPIECE_BY_ID: Readonly<Record<HeadpieceId, HeadpieceDef>> = Object.fromEntries(
  HEADPIECES.map((piece) => [piece.id, piece]),
) as Record<HeadpieceId, HeadpieceDef>;

export function resolvePartHeadpiece(hat: HeadpieceId, part: VoicePartId): ConcreteHeadpieceId {
  return hat === "choir" ? CHOIR_PART_DEFS[part].defaultHat : hat;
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
