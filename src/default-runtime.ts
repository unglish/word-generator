import { builtInEnglish } from "./config/english.js";
import { generatorFrom, runtimeFrom } from "./core/generate.js";

/**
 * The built-in English behind `generateWord`, `generateWords` and any word pool
 * without a config of its own. An edit to `englishConfig` cannot reach it.
 */
export const defaultRuntime = runtimeFrom(builtInEnglish);

/** Words in American English. Other varieties: `createGenerator(config)`. */
export const { generateWord, generateWords } = generatorFrom(defaultRuntime);
