import { parentPort } from "node:worker_threads";
import {
  generateCompactWordsFromKeys,
  generateWordsFromKeys,
  generateWordStringsFromKeys,
  type KeyedWordGenerationOptions,
} from "./core/generate.js";
import type { Word } from "./types.js";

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
  | { id: number; startIndex: number; format: "word"; results: Word[] }
  | { id: number; startIndex: number; format: "compact"; results: PackedCompactBatch | { packed: false; items: { clean: string; hyphenated: string; pronunciation: string }[] } }
  | { id: number; startIndex: number; format: "string"; results: PackedStringBatch | { packed: false; items: string[] } };

const port = parentPort;
if (!port) {
  throw new Error("parallel-worker must be run inside a Node worker_threads Worker.");
}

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
      reply = { id, startIndex, format, results: generateWordsFromKeys(keys, options) };
    } else if (format === "compact") {
      reply = { id, startIndex, format, results: packCompact(generateCompactWordsFromKeys(keys, options)) };
    } else {
      reply = { id, startIndex, format, results: packStrings(generateWordStringsFromKeys(keys, options)) };
    }
    port.postMessage(reply);
  } catch (error) {
    port.postMessage({
      id,
      error: error instanceof Error ? { name: error.name, message: error.message } : { name: "Error", message: String(error) },
    });
  }
});
