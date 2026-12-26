import { parentPort, workerData } from "node:worker_threads";
import type { LanguageConfig } from "./config/language.js";
import {
  buildRuntime,
  generateCompactWordsFromKeys,
  generateWordsFromKeys,
  generateWordStringsFromKeys,
  type KeyedWordGenerationOptions,
} from "./core/generate.js";
import { packWords, type WordBatch } from "./parallel-words.js";

/** What the pool starts each worker with. Without a config, the worker makes the built-in English. */
export interface ParallelWorkerData {
  config?: LanguageConfig;
}

export type WorkerBatchFormat = "word" | "compact" | "string";

export interface WorkerBatchRequest {
  id: number;
  startIndex: number;
  keys: Uint32Array;
  format: WorkerBatchFormat;
  options: KeyedWordGenerationOptions;
}

export interface PackedCompactBatch {
  packed: true;
  clean: string;
  hyphenated: string;
  pronunciation: string;
}

export interface PackedStringBatch {
  packed: true;
  clean: string;
}

export type WorkerBatchReply =
  | { id: number; startIndex: number; format: "word"; results: WordBatch }
  | { id: number; startIndex: number; format: "compact"; results: PackedCompactBatch | { packed: false; items: { clean: string; hyphenated: string; pronunciation: string }[] } }
  | { id: number; startIndex: number; format: "string"; results: PackedStringBatch | { packed: false; items: string[] } };

const port = parentPort;
if (!port) {
  throw new Error("parallel-worker must be run inside a Node worker_threads Worker.");
}
const { config } = workerData as ParallelWorkerData;
const runtime = config ? buildRuntime(config) : (await import("./default-runtime.js")).defaultRuntime;

function packStrings(items: string[]): PackedStringBatch | { packed: false; items: string[] } {
  for (let i = 0; i < items.length; i++) {
    if (items[i].indexOf("\0") !== -1) return { packed: false, items };
  }
  return { packed: true, clean: items.join("\0") };
}

function packCompact(
  items: { clean: string; hyphenated: string; pronunciation: string }[],
): PackedCompactBatch | { packed: false; items: { clean: string; hyphenated: string; pronunciation: string }[] } {
  const len = items.length;
  const clean = new Array<string>(len);
  const hyphenated = new Array<string>(len);
  const pronunciation = new Array<string>(len);
  for (let i = 0; i < len; i++) {
    const item = items[i];
    if (
      item.clean.indexOf("\0") !== -1
      || item.hyphenated.indexOf("\0") !== -1
      || item.pronunciation.indexOf("\0") !== -1
    ) {
      return { packed: false, items };
    }
    clean[i] = item.clean;
    hyphenated[i] = item.hyphenated;
    pronunciation[i] = item.pronunciation;
  }
  return {
    packed: true,
    clean: clean.join("\0"),
    hyphenated: hyphenated.join("\0"),
    pronunciation: pronunciation.join("\0"),
  };
}

port.on("message", (message: WorkerBatchRequest) => {
  const { id, startIndex, keys, format, options } = message;
  try {
    let reply: WorkerBatchReply;
    if (format === "word") {
      reply = { id, startIndex, format, results: packWords(generateWordsFromKeys(runtime, keys, options)) };
    } else if (format === "compact") {
      reply = { id, startIndex, format, results: packCompact(generateCompactWordsFromKeys(runtime, keys, options)) };
    } else {
      reply = { id, startIndex, format, results: packStrings(generateWordStringsFromKeys(runtime, keys, options)) };
    }
    port.postMessage(reply);
  } catch (error) {
    port.postMessage({
      id,
      error: error instanceof Error ? { name: error.name, message: error.message } : { name: "Error", message: String(error) },
    });
  }
});
