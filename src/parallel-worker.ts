/** Makes the parts of batches that a word pool sends, one at a time. */
import { parentPort, workerData } from "node:worker_threads";
import { englishConfig } from "./config/english.js";
import type { LanguageConfig } from "./config/language.js";
import { createRuntime } from "./core/generate.js";
import { FORMATS, type PartReply, type PartRequest } from "./parallel-formats.js";

const { makeWord } = createRuntime((workerData as LanguageConfig | undefined) ?? englishConfig);

function answer({ format, keys, options }: PartRequest): PartReply {
  try {
    return { kind: "made", words: keys.map((key) => FORMATS[format](makeWord(key, options))) };
  } catch (error) {
    return { kind: "failed", message: error instanceof Error ? error.message : String(error) };
  }
}

parentPort?.on("message", (request: PartRequest) => { parentPort?.postMessage(answer(request)); });
