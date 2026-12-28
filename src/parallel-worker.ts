import { parentPort, workerData } from "node:worker_threads";
import type { ConfigSections } from "./core/config-sections.js";
import {
  runtimeFrom,
  generateCompactWordsFromKeys,
  generateWordsFromKeys,
  generateWordStringsFromKeys,
  type KeyedWordGenerationOptions,
} from "./core/generate.js";
import { packWords, type WordBatch } from "./parallel-words.js";

/** What the pool starts each worker with. Without a config, the worker makes the built-in English. */
export interface ParallelWorkerData {
  sections?: ConfigSections;
}

export type WorkerBatchFormat = "word" | "compact" | "string";

export interface WorkerBatchRequest {
  id: number;
  /** Words in the whole batch, of which this request asks for a part. */
  batchSize: number;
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
const { sections } = workerData as ParallelWorkerData;
const runtime = sections ? runtimeFrom(sections) : (await import("./default-runtime.js")).defaultRuntime;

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

const answer = ({ id, startIndex, keys, format, options }: WorkerBatchRequest): void => {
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
};

/** Oldest first. Requests wait here, not on the calling thread, so that a worker has work while that thread is busy. */
const waiting: WorkerBatchRequest[] = [];
let oldestHadLastTurn = false;

/**
 * Answers one request, then lets new ones arrive. The smallest batch and the oldest take turns,
 * so a small batch does not wait for a large one, and a large one always finishes.
 */
const takeTurn = (): void => {
  const smallest = waiting.reduce((a, b) => (b.batchSize < a.batchSize ? b : a));
  const at = oldestHadLastTurn ? waiting.indexOf(smallest) : 0;
  oldestHadLastTurn = at === 0;
  answer(waiting.splice(at, 1)[0]);
  if (waiting.length > 0) setImmediate(takeTurn);
};

port.on("message", (request: WorkerBatchRequest) => {
  if (waiting.push(request) === 1) setImmediate(takeTurn);
});
