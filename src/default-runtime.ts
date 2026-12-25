import { englishConfig } from "./config/english.js";
import { buildRuntime } from "./core/generate.js";

/**
 * The built-in English behind `generateWord`, `generateWords` and any word pool
 * without a config of its own. The package entry and the pools build it when
 * they load, so a later edit to `englishConfig` cannot reach it.
 */
export const defaultRuntime = buildRuntime(englishConfig);
