/**
 * Batches made on worker threads, for Node. Each word comes from its own key, so
 * a batch is the same here as from `generateWords`.
 *
 * Keep this module out of `src/index.ts`, so that the browser bundle has no `node:` imports.
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { englishConfig } from "./config/english.js";
import type { LanguageConfig } from "./config/language.js";
import { createRuntime, drawBatchKeys } from "./core/generate.js";
import { FORMATS, type CompactWord, type Format, type PartReply, type PartRequest } from "./parallel-formats.js";
import type { Word, WordGenerationOptions } from "./types.js";

export type { CompactWord } from "./parallel-formats.js";

export interface WordPoolOptions {
  /** The language to generate. Defaults to American English. */
  config?: LanguageConfig;
  /** Worker threads to start. Defaults to one for each processor, and 8 at most. */
  workers?: number;
}

/** Its workers never keep the program running once they have no work. */
export interface WordPool {
  generateWords: (count: number, options?: WordGenerationOptions) => Promise<Word[]>;
  generateCompact: (count: number, options?: WordGenerationOptions) => Promise<CompactWord[]>;
  generateStrings: (count: number, options?: WordGenerationOptions) => Promise<string[]>;
  close: () => Promise<void>;
}

/** Batches this small are made at once. Sending them to a worker takes longer. */
const SMALL_BATCH = 50;
/** Small, so that batches that run at the same time take turns. */
const PART_SIZE = 200;
/** Idle workers stop after this long. Eight of them keep hundreds of megabytes. */
const STOP_IDLE_AFTER_MS = 60_000;

/** One part of a batch, and where its words go. */
interface Part {
  readonly request: PartRequest;
  readonly resolve: (words: readonly unknown[]) => void;
  readonly reject: (error: Error) => void;
}

/** A worker starts from a file, and Node refuses `--input-type` in NODE_OPTIONS for one. */
function workerEnv(): NodeJS.ProcessEnv | undefined {
  const options = process.env.NODE_OPTIONS;
  if (!options?.includes("--input-type")) return undefined;
  return { ...process.env, NODE_OPTIONS: options.replace(/(^|\s)--input-type[=\s]\S+/g, "") };
}

function startWorker(config: LanguageConfig | undefined): Worker {
  const built = new URL("./parallel-worker.js", import.meta.url);
  if (existsSync(built)) return new Worker(built, { workerData: config, execArgv: [], env: workerEnv() });
  // The repository's own tests and scripts run from the TypeScript source.
  const source = new URL("./parallel-worker.ts", import.meta.url).href;
  // Found from here, because the worker would look for it from the current directory.
  const tsx = pathToFileURL(createRequire(import.meta.url).resolve("tsx/esm/api")).href;
  return new Worker(`import("${tsx}").then(({ register }) => { register(); return import("${source}"); });`, { eval: true, workerData: config, execArgv: [] });
}

export function createWordPool({ config, workers: size = Math.min(availableParallelism(), 8) }: WordPoolOptions = {}): WordPool {
  if (!Number.isInteger(size) || size < 1) throw new RangeError("workers must be a positive whole number.");
  const { makeWord } = createRuntime(config ?? englishConfig);
  /** What each running worker is making. */
  const workers = new Map<Worker, Part | "idle">();
  /** The parts of each batch that no worker has yet. The batch whose turn is next comes first. */
  const waiting: Part[][] = [];
  let closed = false;
  let idleTimer: NodeJS.Timeout | undefined;

  function addWorker(): Worker {
    const worker = startWorker(config);
    const fail = (error: Error) => {
      const part = workers.get(worker);
      workers.delete(worker);
      if (part && part !== "idle") part.reject(error);
    };
    worker.on("message", (reply: PartReply) => {
      const part = workers.get(worker);
      workers.set(worker, "idle");
      worker.unref();
      if (part && part !== "idle") {
        if (reply.kind === "made") part.resolve(reply.words);
        else part.reject(new Error(reply.message));
      }
      giveWork();
    });
    worker.on("error", (error) => { fail(error instanceof Error ? error : new Error(String(error))); });
    worker.on("exit", (code) => { fail(new Error(`A word pool worker stopped with code ${code}.`)); });
    return worker;
  }

  function giveWork(): void {
    clearTimeout(idleTimer);
    while (waiting.length) {
      const worker = [...workers].find(([, part]) => part === "idle")?.[0] ?? (workers.size < size ? addWorker() : undefined);
      if (!worker) return;
      const [[part, ...rest]] = waiting.splice(0, 1);
      if (rest.length) waiting.push(rest);
      workers.set(worker, part);
      worker.ref();
      worker.postMessage(part.request);
    }
    if ([...workers.values()].every((part) => part === "idle")) idleTimer = setTimeout(() => void stopWorkers(), STOP_IDLE_AFTER_MS).unref();
  }

  const stopWorkers = async (): Promise<void> => { await Promise.all([...workers.keys()].map((worker) => worker.terminate())); };

  async function generate<F extends Format>(format: F, count: number, options: WordGenerationOptions = {}): Promise<ReturnType<(typeof FORMATS)[F]>[]> {
    type Made = ReturnType<(typeof FORMATS)[F]>;
    if (closed) throw new Error("The word pool is closed.");
    const keys = drawBatchKeys(count, options);
    // Anything else in the options might not survive the trip to a worker.
    const keyed = { syllableCount: options.syllableCount, morphology: options.morphology, trace: options.trace };
    if (count <= SMALL_BATCH) return keys.map((key) => FORMATS[format](makeWord(key, keyed)) as Made);
    const parts = Array.from({ length: Math.ceil(count / PART_SIZE) }, (_, i) => keys.slice(i * PART_SIZE, (i + 1) * PART_SIZE));
    const batch: Part[] = [];
    const made = Promise.all(parts.map((part) => new Promise<readonly unknown[]>((resolve, reject) => {
      batch.push({ request: { format, keys: part, options: keyed }, resolve, reject });
    })));
    waiting.push(batch);
    giveWork();
    return (await made).flat() as Made[];
  }

  return {
    generateWords: (count, options) => generate("word", count, options),
    generateCompact: (count, options) => generate("compact", count, options),
    generateStrings: (count, options) => generate("string", count, options),
    async close() {
      closed = true;
      clearTimeout(idleTimer);
      for (const { reject } of waiting.splice(0).flat()) reject(new Error("The word pool is closed."));
      await stopWorkers();
    },
  };
}

let sharedPool: WordPool | undefined;
const shared = (): WordPool => sharedPool ??= createWordPool();

export const generateWordsParallel: WordPool["generateWords"] = (count, options) => shared().generateWords(count, options);
export const generateCompactWordsParallel: WordPool["generateCompact"] = (count, options) => shared().generateCompact(count, options);
export const generateWordStringsParallel: WordPool["generateStrings"] = (count, options) => shared().generateStrings(count, options);

/** Stop the workers of the three functions above. Their next batch starts new ones. */
export async function closeWordPool(): Promise<void> {
  const pool = sharedPool;
  sharedPool = undefined;
  await pool?.close();
}
