import type { Scene } from "./edition.ts";
import { YULETIDE, type Edition } from "./edition.ts";
import type { City } from "./illustrations.ts";
import type { SkyPainter } from "./aurora.ts";
import type { FallingPieces } from "./snow.ts";
import type { VoicePartId } from "./carols.ts";
import type { Figure } from "./headView.ts";

/** An edition with the artwork that only its own page loads. */
export interface Stage {
  readonly edition: Edition;
  readonly cities?: Partial<Record<Scene, City>>;
  readonly icons?: Partial<Record<Scene, string>>;
  /** Lights up the sky while the choir sings. The aurora, unless given. */
  readonly sky?: SkyPainter;
  readonly falling?: FallingPieces;
  /** Draws the name on the card. The handwriting with the skater, unless given. */
  readonly dedication?: { readonly draw: (name: string) => SVGSVGElement | null; readonly ready: () => Promise<unknown> };
  /** Greetings to suggest, for an editor with one button for them. */
  readonly notes?: readonly string[];
  /** Watches the clock, and calls back when the sky should celebrate without the choir. */
  readonly midnight?: (celebrate: () => void) => void;
  /** Loads bodies for the singers, who then stand in the scene instead of on the television. */
  readonly figures?: () => Promise<(part: VoicePartId) => Figure>;
}

let current: Stage = { edition: YULETIDE };

/** Call before the page script (main.ts) loads. */
export function setStage(stage: Stage): void {
  current = stage;
}

export const currentStage = (): Stage => current;
