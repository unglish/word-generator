import { englishConfig } from "./config/english.js";
import { generateWord, generateWords } from "./default-runtime.js";
import * as phonemes from "./elements/phonemes.js";
import * as random from "./utils/random.js";

export { englishConfig, generateWord, generateWords };
export * from "./core/index.js";
export { toNarrowIpa, toNarrowPronunciation, toNarrowSound } from "./phonology/narrow-ipa.js";
export type { NarrowIpaProfile } from "./phonology/narrow-ipa.js";

export default { generateWord, random, phonemes };
