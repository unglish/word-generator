/** Opt-in entry point for the experimental English engine. */
import { soundFirstConfigFromLanguage } from "./language-adapters.js";
import { registerRootEngine } from "./registry.js";
import { loadSoundFirstTables } from "./sound-first-data.js";
import { createSoundFirstEngine, SOUND_FIRST_ENGINE_ID } from "./sound-first-engine.js";

export { createSoundFirstEngine, type SoundFirstConfig } from "./sound-first-engine.js";

registerRootEngine({
  id: SOUND_FIRST_ENGINE_ID,
  configFromLanguage: language => soundFirstConfigFromLanguage(language, loadSoundFirstTables()),
  create: createSoundFirstEngine,
});
