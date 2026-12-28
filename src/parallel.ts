/**
 * Node-only deterministic parallel batch generation using `worker_threads`.
 *
 * Each word derives its entire RNG tree from two draws of the caller's stream
 * (`StreamKey`), so pre-drawing keys sequentially and fanning chunks across a
 * worker pool produces output identical to single-threaded `generateWords`.
 *
 * Keep this module out of `src/index.ts` so the package entry point and browser
 * bundle remain free of `node:*` imports.
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { setImmediate } from "node:timers";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { isPattern } from "./config/copy-settings.js";
import type { LanguageConfig } from "./config/language.js";
import { validatedSections } from "./core/config-sections.js";
import {
  runtimeFrom,
  drawBatchKeys,
  generateCompactWordsFromKeys,
  generateWordsFromKeys,
  generateWordStringsFromKeys,
  type CompactWord,
  type GeneratorRuntime,
  type KeyedWordGenerationOptions,
} from "./core/generate.js";
import { defaultRuntime } from "./default-runtime.js";
import { unpackWords } from "./parallel-words.js";
import type { Word, WordGenerationOptions } from "./types.js";
import type { ParallelWorkerData, WorkerBatchFormat, WorkerBatchReply, WorkerBatchRequest } from "./parallel-worker.js";

export type { CompactWord } from "./core/generate.js";

export interface WordPoolOptions {
  /** The language to generate, copied when the pool is made. Defaults to the built-in English of `generateWords`. */
  config?: LanguageConfig;
  /** Number of worker threads. Defaults to `min(availableParallelism(), 8)`. */
  workers?: number;
  /** Call `worker.unref()` so idle workers do not keep the Node event loop alive. */
  unref?: boolean;
}

export interface WordPool {
  generateWords(count: number, options?: WordGenerationOptions): Promise<Word[]>;
  generateCompact(count: number, options?: WordGenerationOptions): Promise<CompactWord[]>;
  generateStrings(count: number, options?: WordGenerationOptions): Promise<string[]>;
  close(): Promise<void>;
}

/** Smaller batches do not start the workers. They use the ones that already run. */
const START_WORKERS_AT = 500;
/** So few words are made at once. Sending them to a worker takes longer. */
const TINY_BATCH = 16;
/** How long the calling thread makes words before the program can do something else. */
const TURN_MS = 8;
/** Small, because a worker finishes a shard before it turns to another batch, and unpacking one stops the calling thread. */
const MAX_WORDS_PER_SHARD = 250;
/** Generation leaves only short-lived garbage. Node's default lets each worker hold 192 MB of it. */
const WORKER_LIMITS = { maxYoungGenerationSizeMb: 48 };

interface WorkerErrorReply {
  id: number;
  error: { name: string; message: string };
}

type RawWorkerMessage = WorkerBatchReply | WorkerErrorReply;

function isErrorReply(message: RawWorkerMessage): message is WorkerErrorReply {
  return "error" in message;
}

function defaultWorkerCount(): number {
  return Math.max(1, Math.min(availableParallelism(), 8));
}

function resolveWorkerCount(workers: number | undefined): number {
  if (workers === undefined) return defaultWorkerCount();
  if (!Number.isInteger(workers) || workers < 1) {
    throw new RangeError("workers must be a positive integer.");
  }
  return workers;
}

/** Whether a pattern is a `RegExp` of any realm with no members of its own but `lastIndex`. A subclass has `exec` further up. */
function isPlainPattern(pattern: RegExp): boolean {
  const abovePrototype = Object.getPrototypeOf(Object.getPrototypeOf(pattern));
  return !("exec" in abovePrototype) && Reflect.ownKeys(pattern).length === 1;
}

/** Workers get only a pattern's source and flags, so refuse one that would write other words there. */
function requirePlainPatterns(setting: unknown, path = "", seen = new Set<unknown>()): void {
  if (typeof setting !== "object" || setting === null || seen.has(setting)) return;
  seen.add(setting);
  if (!isPattern(setting)) {
    for (const [key, value] of Object.entries(setting)) requirePlainPatterns(value, path ? `${path}.${key}` : key, seen);
  } else if (!isPlainPattern(setting)) {
    throw new Error(`${path} must be a plain RegExp in a word pool. Worker threads get only its source and flags.`);
  }
}

function stripRngOptions(options: WordGenerationOptions): KeyedWordGenerationOptions {
  const keyed: KeyedWordGenerationOptions = {};
  if (options.syllableCount !== undefined) keyed.syllableCount = options.syllableCount;
  if (options.morphology !== undefined) keyed.morphology = Boolean(options.morphology);
  if (options.trace !== undefined) keyed.trace = Boolean(options.trace);
  return keyed;
}

function workerEnvWithoutInputType(): NodeJS.ProcessEnv | undefined {
  const raw = process.env.NODE_OPTIONS;
  if (!raw || !raw.includes("--input-type")) return undefined;
  const cleaned = raw.replace(/(?:^|\s)--input-type(?:=\S+|\s+\S+)?/g, " ").trim();
  return { ...process.env, NODE_OPTIONS: cleaned };
}

const TS_WORKER_BOOTSTRAP = [
  "(async () => {",
  "  const { workerData } = await import(\"node:worker_threads\");",
  "  const { register: registerCjs } = await import(workerData.__tsxCjsApiUrl);",
  "  const { register: registerEsm } = await import(workerData.__tsxEsmApiUrl);",
  "  registerCjs();",
  "  registerEsm();",
  "  await import(workerData.__workerUrl);",
  "})();",
].join("\n");

function spawnParallelWorker(data: ParallelWorkerData): Worker {
  const jsUrl = new URL("./parallel-worker.js", import.meta.url);
  if (existsSync(jsUrl)) {
    const env = workerEnvWithoutInputType();
    return new Worker(jsUrl, { resourceLimits: WORKER_LIMITS, execArgv: [], workerData: data, ...(env ? { env } : {}) });
  }
  const tsUrl = new URL("./parallel-worker.ts", import.meta.url);
  const req = createRequire(import.meta.url);
  return new Worker(TS_WORKER_BOOTSTRAP, {
    eval: true,
    resourceLimits: WORKER_LIMITS,
    execArgv: [],
    workerData: {
      ...data,
      __tsxCjsApiUrl: pathToFileURL(req.resolve("tsx/cjs/api")).href,
      __tsxEsmApiUrl: pathToFileURL(req.resolve("tsx/esm/api")).href,
      __workerUrl: tsUrl.href,
    },
  });
}

function reconstructError(info: { name: string; message: string }): Error {
  if (info.name === "RangeError") return new RangeError(info.message);
  return new Error(info.message);
}

interface PendingTask {
  resolve(reply: WorkerBatchReply): void;
  reject(error: unknown): void;
}

interface PoolWorker {
  readonly worker: Worker;
  readonly pending: Map<number, PendingTask>;
  alive: boolean;
  /** It has answered before. Until then it may still be starting. */
  ready: boolean;
}

/** A batch that the calling thread makes. */
interface OpenBatch {
  wordsLeft: number;
  makeUntil(end: number): void;
}

/** The oldest is first. */
const openBatches: OpenBatch[] = [];
let oldestHadLastTurn = false;

/**
 * Works on one batch for a few milliseconds, then lets the program do its other work. The shortest and the oldest batch
 * take turns, so that short batches need not wait for long ones, and long ones finish too.
 */
function takeTurn(): void {
  const shortest = openBatches.reduce((a, b) => (b.wordsLeft < a.wordsLeft ? b : a));
  const batch = oldestHadLastTurn ? shortest : openBatches[0];
  oldestHadLastTurn = batch === openBatches[0];
  batch.makeUntil(performance.now() + TURN_MS);
  if (batch.wordsLeft === 0) openBatches.splice(openBatches.indexOf(batch), 1);
  if (openBatches.length > 0) setImmediate(takeTurn);
}

/** Makes words on the calling thread, a few milliseconds at a time. */
function makeInTurns<T>(keys: Uint32Array, make: (keys: Uint32Array) => T[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const out: T[] = [];
    const batch: OpenBatch = {
      wordsLeft: keys.length / 2,
      makeUntil(end) {
        try {
          do {
            out.push(...make(keys.subarray(out.length * 2, out.length * 2 + 2)));
            batch.wordsLeft--;
          } while (batch.wordsLeft > 0 && performance.now() < end);
          if (batch.wordsLeft === 0) resolve(out);
        } catch (error) {
          batch.wordsLeft = 0;
          reject(error);
        }
      },
    };
    openBatches.push(batch);
    if (openBatches.length === 1) setImmediate(takeTurn);
  });
}

export function createWordPool(poolOptions: WordPoolOptions = {}): WordPool {
  const workerCount = resolveWorkerCount(poolOptions.workers);
  const unrefWorkers = poolOptions.unref ?? false;
  // Resolve getters once, so starting the workers cannot change the language.
  const sections = poolOptions.config && validatedSections(poolOptions.config);
  requirePlainPatterns(sections);
  const inlineRuntime = sections ? runtimeFrom(sections) : defaultRuntime;
  let closed = false;
  let nextRequestId = 1;
  let pool: PoolWorker[] | undefined;

  function createPoolWorker(): PoolWorker {
    const worker = spawnParallelWorker({ sections });
    if (unrefWorkers) worker.unref();
    const pending = new Map<number, PendingTask>();
    const entry: PoolWorker = { worker, pending, alive: true, ready: false };
    worker.on("message", (message: RawWorkerMessage) => {
      entry.ready = true;
      const task = pending.get(message.id);
      if (!task) return;
      pending.delete(message.id);
      if (unrefWorkers && pending.size === 0) worker.unref();
      if (isErrorReply(message)) task.reject(reconstructError(message.error));
      else task.resolve(message);
    });
    worker.on("error", (error: unknown) => {
      entry.alive = false;
      for (const task of pending.values()) task.reject(error);
      pending.clear();
      if (unrefWorkers) worker.unref();
    });
    worker.on("exit", (code: number) => {
      entry.alive = false;
      if (pending.size === 0) return;
      const err = new Error(`WordPool worker exited with code ${code}.`);
      for (const task of pending.values()) task.reject(err);
      pending.clear();
    });
    return entry;
  }

  function ensureWorkers(): PoolWorker[] {
    if (closed) throw new Error("WordPool is closed.");
    if (!pool) {
      const created: PoolWorker[] = [];
      try {
        for (let i = 0; i < workerCount; i++) created.push(createPoolWorker());
      } catch (error) {
        for (const entry of created) void entry.worker.terminate();
        throw error;
      }
      pool = created;
      return pool;
    }
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].alive) pool[i] = createPoolWorker();
    }
    return pool;
  }

  function dispatch(
    entry: PoolWorker,
    batchSize: number,
    startIndex: number,
    keys: Uint32Array,
    format: WorkerBatchFormat,
    options: KeyedWordGenerationOptions,
  ): Promise<WorkerBatchReply> {
    if (!entry.alive) {
      return Promise.reject(new Error("WordPool worker is not running."));
    }
    const id = nextRequestId++;
    const message: WorkerBatchRequest = { id, batchSize, startIndex, keys, format, options };
    return new Promise<WorkerBatchReply>((resolve, reject) => {
      entry.pending.set(id, { resolve, reject });
      if (unrefWorkers && entry.pending.size === 1) entry.worker.ref();
      try {
        entry.worker.postMessage(message, [keys.buffer as ArrayBuffer]);
      } catch (error) {
        entry.pending.delete(id);
        if (unrefWorkers && entry.pending.size === 0) entry.worker.unref();
        reject(error);
      }
    });
  }

  async function runBatch<T>(
    activeWorkers: readonly PoolWorker[],
    keys: Uint32Array,
    format: WorkerBatchFormat,
    options: KeyedWordGenerationOptions,
    appendReply: (out: T[], reply: WorkerBatchReply) => void,
  ): Promise<T[]> {
    const count = keys.length / 2;
    const workers = Math.min(activeWorkers.length, count);
    const shards = workers * Math.ceil(count / (workers * MAX_WORDS_PER_SHARD));
    const base = Math.floor(count / shards);
    const remainder = count % shards;
    const out = new Array<T>(count);
    const accept = (reply: WorkerBatchReply): void => appendReply(out, reply);
    const promises: Promise<void>[] = [];
    let offset = 0;
    for (let i = 0; i < shards; i++) {
      const size = base + (i < remainder ? 1 : 0);
      const chunk = keys.slice(offset * 2, (offset + size) * 2);
      promises.push(dispatch(activeWorkers[i % workers], count, offset, chunk, format, options).then(accept));
      offset += size;
    }
    await Promise.all(promises);
    return out;
  }

  async function executeBatch<T>(
    count: number,
    format: WorkerBatchFormat,
    options: WordGenerationOptions,
    runInline: (runtime: GeneratorRuntime, keys: Uint32Array, keyed: KeyedWordGenerationOptions) => T[],
    appendReply: (out: T[], reply: WorkerBatchReply) => void,
  ): Promise<T[]> {
    if (closed) throw new Error("WordPool is closed.");
    const keys = drawBatchKeys(count, options);
    const keyed = stripRngOptions(options);
    const make = (part: Uint32Array): T[] => runInline(inlineRuntime, part, keyed);
    if (count <= TINY_BATCH) return make(keys);
    if (workerCount > 1 && count >= START_WORKERS_AT) return runBatch(ensureWorkers(), keys, format, keyed, appendReply);
    const leastBusy = (pool ?? [])
      .filter((entry) => entry.alive && entry.ready)
      .sort((a, b) => a.pending.size - b.pending.size)
      .slice(0, Math.ceil(count / MAX_WORDS_PER_SHARD));
    // Receiving a trace from a worker takes longer than making it.
    if (leastBusy.length === 0 || keyed.trace) return makeInTurns(keys, make);
    // A small batch must not fail because its worker died or the pool was closed.
    return runBatch(leastBusy, keys, format, keyed, appendReply).catch(() => makeInTurns(keys, make));
  }

  return {
    generateWords(count: number, options: WordGenerationOptions = {}): Promise<Word[]> {
      return executeBatch(count, "word", options, generateWordsFromKeys, (out, reply) => {
        if (reply.format !== "word") throw new Error("Unexpected worker reply format.");
        unpackWords(reply.results, out, reply.startIndex);
      });
    },

    generateCompact(count: number, options: WordGenerationOptions = {}): Promise<CompactWord[]> {
      return executeBatch(count, "compact", options, generateCompactWordsFromKeys, (out, reply) => {
        if (reply.format !== "compact") throw new Error("Unexpected worker reply format.");
        const { startIndex, results } = reply;
        if (results.packed) {
          const cleans = results.clean.split("\0");
          const hyphenateds = results.hyphenated.split("\0");
          const pronunciations = results.pronunciation.split("\0");
          for (let i = 0; i < cleans.length; i++) {
            out[startIndex + i] = {
              clean: cleans[i],
              hyphenated: hyphenateds[i],
              pronunciation: pronunciations[i],
            };
          }
        } else {
          for (let i = 0; i < results.items.length; i++) out[startIndex + i] = results.items[i];
        }
      });
    },

    generateStrings(count: number, options: WordGenerationOptions = {}): Promise<string[]> {
      return executeBatch(count, "string", options, generateWordStringsFromKeys, (out, reply) => {
        if (reply.format !== "string") throw new Error("Unexpected worker reply format.");
        const { startIndex, results } = reply;
        const items = results.packed ? results.clean.split("\0") : results.items;
        for (let i = 0; i < items.length; i++) out[startIndex + i] = items[i];
      });
    },

    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      const active = pool;
      pool = undefined;
      if (!active) return;
      await Promise.all(active.map(({ worker }) => worker.terminate()));
    },
  };
}

/** Eight idle workers keep about 800 MB. */
const CLOSE_SHARED_POOL_AFTER_MS = 60_000;

let sharedPool: WordPool | undefined;
let sharedBatches = 0;
let idleTimer: ReturnType<typeof setTimeout> | undefined;

async function useSharedPool<T>(run: (pool: WordPool) => Promise<T>): Promise<T> {
  clearTimeout(idleTimer);
  sharedBatches++;
  try {
    return await run(sharedPool ??= createWordPool({ unref: true }));
  } finally {
    sharedBatches--;
    if (sharedBatches === 0) {
      idleTimer = setTimeout(() => void closeWordPool(), CLOSE_SHARED_POOL_AFTER_MS);
      idleTimer.unref?.(); // a browser-like host gives a plain number
    }
  }
}

export function generateWordsParallel(count: number, options?: WordGenerationOptions): Promise<Word[]> {
  return useSharedPool((pool) => pool.generateWords(count, options));
}

export function generateCompactWordsParallel(count: number, options?: WordGenerationOptions): Promise<CompactWord[]> {
  return useSharedPool((pool) => pool.generateCompact(count, options));
}

export function generateWordStringsParallel(count: number, options?: WordGenerationOptions): Promise<string[]> {
  return useSharedPool((pool) => pool.generateStrings(count, options));
}

export async function closeWordPool(): Promise<void> {
  const active = sharedPool;
  sharedPool = undefined;
  if (active) await active.close();
}
