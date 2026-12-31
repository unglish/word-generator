import type { CarolId, ConcreteHeadpieceId, HeadpieceId, VoicePartId } from "./carols.ts";

export const CHRISTMAS_SCENES = ["Maestro", "Silent night", "Short circuit", "Snow fight", "Express post"] as const;
export const NEW_YEAR_SCENES = ["Times Square", "Dubai", "Sydney", "London", "Rio", "Edinburgh"] as const;
export type Scene = (typeof CHRISTMAS_SCENES)[number] | (typeof NEW_YEAR_SCENES)[number];

/** What differs between the greeting cards that share this page's engine. */
export interface Edition {
  readonly id: "yule" | "nye";
  readonly title: string;
  /** Printed at the top of the saved picture. */
  readonly imprint: string;
  /** A typeface for the name on the saved picture, already loaded by the page. */
  readonly nameFace?: string;
  /** What the card calls its song. */
  readonly song: "carol" | "song";
  readonly scenes: readonly Scene[];
  readonly songs: readonly CarolId[];
  readonly hats: readonly HeadpieceId[];
  /** Who wears what in the "Trio mix". Without it, each singer keeps their Christmas hat. */
  readonly trioHats?: Readonly<Record<VoicePartId, ConcreteHeadpieceId>>;
  readonly seed: number;
  /** A visit without a seed in its address gets one of its own. */
  readonly freshWords?: boolean;
  /**
   * The order of choices in shared links, which may only ever grow at the end.
   * Menus can use any order.
   */
  readonly wire: {
    readonly songs: readonly CarolId[];
    readonly hats: readonly HeadpieceId[];
    readonly scenes: readonly (Scene | undefined)[];
  };
}

export const YULETIDE: Edition = {
  id: "yule",
  title: "Unglish Yuletide Hymnal",
  imprint: "UNGLISH · YULETIDE HYMNAL",
  song: "carol",
  scenes: CHRISTMAS_SCENES,
  songs: ["deck", "jingle", "bells", "faithful", "silent", "twelve", "frosty", "rudolph"],
  hats: ["choir", "cap", "antlers", "crown", "none"],
  seed: 2512,
  wire: {
    songs: ["deck", "jingle", "bells", "faithful", "silent", "twelve", "frosty", "rudolph"],
    hats: ["choir", "cap", "antlers", "crown", "none"],
    scenes: [undefined, "Maestro", "Silent night", "Short circuit", "Snow fight", "Express post"],
  },
};

export const NEW_YEAR: Edition = {
  id: "nye",
  title: "Unglish New Year Countdown",
  imprint: "UNGLISH · NEW YEAR COUNTDOWN",
  nameFace: "Monoton",
  song: "song",
  scenes: NEW_YEAR_SCENES,
  songs: ["auld"],
  hats: ["choir", "glasses", "party", "tophat", "crown", "none"],
  trioHats: { treble: "party", lead: "glasses", bass: "tophat" },
  seed: 3112,
  freshWords: true,
  wire: {
    songs: ["auld"],
    hats: ["choir", "glasses", "party", "tophat", "crown", "none"],
    scenes: [undefined, "Times Square", "Dubai", "Sydney", "London", "Rio", "Edinburgh"],
  },
};

export function editionOfSong(id: CarolId): Edition {
  return NEW_YEAR.songs.includes(id) ? NEW_YEAR : YULETIDE;
}

/** The year a card rings in: next January's, or this one's until the summer. */
export function yearRungIn(now: Date): number {
  return now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
}
