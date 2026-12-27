import { initChimera } from "../vocal/chimera/wasm/chimera.ts";
import choirUrl from "./chimera.wasm?url";

// The voice demo's speech-only build omits planSong and g2pPhrases. Use the
// original full build from jamesondh/chimera-vocal-synth e939cf733f7bbaed9e5698a242b1161dc9580679.
export function initChoirEngine(): Promise<void> {
  return initChimera(choirUrl);
}
