import { englishConfig } from "./config/english.js";
import { createGenerator, createRuntime } from "./core/generate.js";

export const defaultRuntime = createRuntime(englishConfig);

/** Words in American English. Other varieties: `createGenerator(config)`. */
export const { generateWord, generateWords } = createGenerator(englishConfig);
