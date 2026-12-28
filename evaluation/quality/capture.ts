import { createHash } from "node:crypto";
import { constants, createReadStream, createWriteStream } from "node:fs";
import { copyFile, lstat, mkdir, readFile, readdir, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { createGunzip, createGzip, gunzipSync, gzipSync } from "node:zlib";
import { checkoutOptions, loadGenerator, withRootEngine } from "./generator-checkout.js";
import { git as runGit } from "./git.js";
import { canonical, digest } from "./serialization.js";
import type { SourceFile } from "./serialization.js";
import { METRIC_DEFINITIONS } from "./metrics.js";
import {
  createShardAccumulator,
  generatedDraws,
  mergeProfileShards,
  type GeneratorModule,
  type Profile,
  type ShardResult,
} from "./capture-shard.js";
import type { CaptureShardReply, CaptureShardRequest } from "./capture-shard-worker.js";
import type { ArchivedProtocol, ArchivedProvenance, Artifact, Cohort, Draw, FidelityProbe, Manifest, RunEnvironment, RunSummary, SourceArchive } from "./model.js";

export async function collectFiles(root: string, directory: string, recursive = true): Promise<SourceFile[]> {
  const files: SourceFile[] = [];
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name, "en"))) {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory() && recursive) files.push(...await collectFiles(root, path));
    if (entry.isFile() && /\.(ts|js|mjs|json)$/.test(path) && !/\.(test|bench)\./.test(path)) {
      files.push({ path, content: await readFile(join(root, path), "utf8") });
    }
  }
  return files;
}

/** The evaluator, references, and dependencies always come from the harness checkout. */
async function captureSources(root: string, generatorRoot = root): Promise<SourceArchive> {
  const files = async (paths: string[]) => Promise.all(paths.map(async path => ({ path, content: await readFile(join(root, path), "utf8") })));
  return {
    generator: await collectFiles(generatorRoot, "src"),
    evaluator: await collectFiles(root, "evaluation/quality", false),
    references: await collectFiles(root, "data/cmu"),
    packageFiles: await files(["package.json", "package-lock.json"]),
  };
}

export function validateProtocol(protocol: ArchivedProtocol): void {
  if (protocol.schemaVersion !== 1 || !protocol.id || !Number.isSafeInteger(protocol.wordsPerReplicate) || protocol.wordsPerReplicate < 1) {
    throw new Error("Invalid quality protocol version, ID, or sample size.");
  }
  if (!Number.isSafeInteger(protocol.reviewDrawsPerReplicate) || protocol.reviewDrawsPerReplicate < 1 || protocol.reviewDrawsPerReplicate > protocol.wordsPerReplicate) {
    throw new Error("Review sample size must be between one and the replicate sample size.");
  }
  const ids = new Set<string>();
  const seeds = new Set<number>();
  if (protocol.profiles.length === 0) throw new Error("A protocol needs at least one profile.");
  for (const profile of protocol.profiles) {
    if (!/^[a-z0-9-]+$/.test(profile.id) || ids.has(profile.id)) throw new Error("Profile IDs must be unique lowercase slugs.");
    ids.add(profile.id);
    if (typeof profile.options.morphology !== "boolean") {
      throw new Error("Every profile must specify morphology explicitly.");
    }
    const mode = profile.options.mode;
    if (mode !== undefined && mode !== "lexicon" && mode !== "text") {
      throw new Error("Historical profile mode must be lexicon or text.");
    }
    const syllables = profile.options.syllableCount;
    if (syllables !== undefined && (!Number.isInteger(syllables) || syllables < 1 || syllables > 7)) {
      throw new Error("A forced syllable count must be an integer from one to seven.");
    }
    for (const cohort of ["development", "validation"] as const) {
      if (profile.seeds[cohort].length < 2) throw new Error("Every profile/cohort needs at least two RNG streams.");
      for (const seed of profile.seeds[cohort]) {
        if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff || seeds.has(seed)) {
          throw new Error("Protocol seeds must be globally distinct unsigned 32-bit integers.");
        }
        seeds.add(seed);
      }
    }
  }
}

async function artifact(directory: string, file: string): Promise<Artifact> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(join(directory, file))) hash.update(chunk);
  return { file, sha256: hash.digest("hex"), bytes: (await stat(join(directory, file))).size };
}

async function saveJson(directory: string, file: string, value: unknown): Promise<void> {
  const content = `${JSON.stringify(value)}\n`;
  await writeFile(join(directory, file), file.endsWith(".gz") ? gzipSync(content) : content, { flag: "wx" });
}

function sourceJson<T>(sources: SourceArchive, path: string): T {
  const file = sources.references.find(file => file.path === path);
  if (!file) throw new Error(`Missing reference ${path}.`);
  return JSON.parse(file.content) as T;
}

export interface CaptureOptions {
  /** Harness checkout supplying the evaluator, references, and committed runs. */
  root: string;
  /** Checkout whose `src` generates the words; defaults to `root`. */
  generatorRoot?: string;
  /** Directory of committed runs used by the fidelity probe; defaults to the harness baselines. */
  committedRuns?: string;
  out: string;
  id: string;
  cohort: Cohort;
  protocol: ArchivedProtocol;
  progress?: (message: string) => void;
  /**
   * Opt-in root engine id (#555 E3). When set, words are generated from the
   * checkout's English config with this root engine instead of the module
   * default. Fidelity probes against committed legacy runs are skipped.
   */
  rootEngine?: string;
  /** Worker thread count for live capture (`1` forces sequential). */
  workers?: number;
}

function validateRunId(id: string): void {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)) throw new Error("Run ID must be a lowercase slug (max 80 characters).");
}

function currentEnvironment(packageFiles: SourceFile[]): RunEnvironment {
  const lock = packageFiles.find(file => file.path === "package-lock.json");
  if (!lock) throw new Error("Missing dependency lock in source archive.");
  return {
    node: process.version, platform: process.platform, arch: process.arch,
    packageLockDigest: digest(lock.content),
  };
}

type DrawSource = (profile: Profile, seed: number, file: string) => AsyncIterable<Draw>;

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

const AUTO_PARALLEL_MIN_WORDS = 200;

interface CaptureShardSpec {
  profile: Profile;
  seed: number;
}

function spawnCaptureWorker(): Worker {
  const workerUrl = new URL("./capture-shard-worker.ts", import.meta.url);
  const req = createRequire(import.meta.url);
  return new Worker(TS_WORKER_BOOTSTRAP, {
    eval: true,
    execArgv: [],
    workerData: {
      __tsxCjsApiUrl: pathToFileURL(req.resolve("tsx/cjs/api")).href,
      __tsxEsmApiUrl: pathToFileURL(req.resolve("tsx/esm/api")).href,
      __workerUrl: workerUrl.href,
    },
  });
}

function resolveCaptureWorkerCount(requested: number | undefined, shardCount: number, wordsPerReplicate: number): number {
  if (requested !== undefined) {
    if (!Number.isInteger(requested) || requested < 1) throw new RangeError("workers must be a positive integer.");
    return Math.min(requested, shardCount);
  }
  if (shardCount > 1 && wordsPerReplicate >= AUTO_PARALLEL_MIN_WORDS) {
    return Math.min(Math.max(1, availableParallelism()), shardCount);
  }
  return 1;
}

function reconstructWorkerError(info: { name: string; message: string }): Error {
  if (info.name === "RangeError") return new RangeError(info.message);
  return new Error(info.message);
}

async function runShardsParallel(
  shards: CaptureShardSpec[],
  workerCount: number,
  params: {
    generatorRoot: string;
    rootEngine: string | undefined;
    out: string;
    wordsPerReplicate: number;
    reviewDrawsPerReplicate: number;
    normalizationAliases: Record<string, string>;
    progress?: (message: string) => void;
  },
): Promise<ShardResult[]> {
  const results = new Array<ShardResult>(shards.length);
  const workers: Worker[] = [];
  let nextShard = 0;
  let failed = false;
  let failure: unknown;
  let rejectAll: ((error: unknown) => void) | undefined;
  const aborted = new Promise<never>((_resolve, reject) => {
    rejectAll = reject;
  });
  const abort = (error: unknown) => {
    if (failed) return;
    failed = true;
    failure = error;
    rejectAll?.(error);
  };

  try {
    for (let i = 0; i < workerCount; i++) workers.push(spawnCaptureWorker());
    const runWorker = async (worker: Worker) => {
      while (!failed) {
        const index = nextShard++;
        if (index >= shards.length) return;
        const shard = shards[index];
        const request: CaptureShardRequest = {
          id: index,
          generatorRoot: params.generatorRoot,
          rootEngine: params.rootEngine,
          out: params.out,
          profile: shard.profile,
          seed: shard.seed,
          wordsPerReplicate: params.wordsPerReplicate,
          reviewDrawsPerReplicate: params.reviewDrawsPerReplicate,
          normalizationAliases: params.normalizationAliases,
        };
        const result = await new Promise<ShardResult>((resolve, reject) => {
          const cleanup = () => {
            worker.off("message", onMessage);
            worker.off("error", onError);
            worker.off("exit", onExit);
          };
          const onMessage = (reply: CaptureShardReply) => {
            if (reply.id !== index) return;
            cleanup();
            if ("error" in reply) reject(reconstructWorkerError(reply.error));
            else resolve(reply.result);
          };
          const onError = (error: unknown) => {
            cleanup();
            reject(error);
          };
          const onExit = (code: number) => {
            cleanup();
            reject(new Error(`Capture worker exited with code ${code}.`));
          };
          worker.on("message", onMessage);
          worker.on("error", onError);
          worker.on("exit", onExit);
          worker.postMessage(request);
        });
        results[index] = result;
        params.progress?.(`${shard.profile.id}: seed ${shard.seed}, ${result.replicate.words.toLocaleString()} draws archived`);
      }
    };
    await Promise.race([
      Promise.all(workers.map(worker => runWorker(worker).catch(error => {
        abort(error);
        throw error;
      }))),
      aborted,
    ]);
    if (failed) throw failure;
    return results;
  } finally {
    await Promise.all(workers.map(worker => worker.terminate()));
  }
}

/** Both live capture (sequential or parallel) and archived rescoring merge shards through this path. */
async function evaluateCorpus(
  options: Omit<CaptureOptions, "root">,
  sources: SourceArchive,
  source: DrawSource,
  writeWords: boolean,
  parallel?: { generatorRoot: string; workerCount: number },
): Promise<{ summary: RunSummary; files: string[] }> {
  const { out, id, cohort, protocol, progress } = options;
  const summary: RunSummary = {
    schemaVersion: 1, id, cohort, protocolDigest: digest(protocol),
    evaluatorDigest: digest({ files: sources.evaluator, definitions: METRIC_DEFINITIONS }),
    referenceDigest: digest(sources.references),
    definitions: METRIC_DEFINITIONS, profiles: [],
  };
  const normalization = sourceJson<{ generatedAliases: Record<string, string> }>(sources, "data/cmu/phoneme-normalization.json");
  const phonemeReference = sourceJson<Record<string, number>>(sources, "data/cmu/cmu-lexicon-phonemes.json");
  // A rescore uses the population recorded with its original draws.
  const filteredTrigrams = "data/cmu/ordinary/trigrams.json";
  const trigramPath = sources.references.some(file => file.path === filteredTrigrams)
    ? filteredTrigrams : "data/cmu/cmu-lexicon-trigrams.json";
  const trigramReference = sourceJson<Record<string, number>>(sources, trigramPath);

  await mkdir(dirname(out), { recursive: true });
  await mkdir(out); // Existing runs are never replaced, including interrupted captures.
  await mkdir(join(out, "words"));
  const files = ["sources.json.gz", "summary.json", "review-samples.json.gz", "witnesses.json.gz", "distributions.json.gz"];
  const reviewSamples: Draw[] = [];
  const witnesses: Record<string, Draw[]> = {};
  const distributions: Record<string, { phonemes: Record<string, number>; trigrams: Record<string, number> }> = {};
  await saveJson(out, "sources.json.gz", sources);

  let shardResults: ShardResult[];
  if (parallel) {
    const shards: CaptureShardSpec[] = [];
    for (const profile of protocol.profiles) {
      for (const seed of profile.seeds[cohort]) shards.push({ profile, seed });
    }
    shardResults = await runShardsParallel(shards, parallel.workerCount, {
      generatorRoot: parallel.generatorRoot,
      rootEngine: options.rootEngine,
      out,
      wordsPerReplicate: protocol.wordsPerReplicate,
      reviewDrawsPerReplicate: protocol.reviewDrawsPerReplicate,
      normalizationAliases: normalization.generatedAliases,
      progress,
    });
  } else {
    shardResults = [];
    for (const profile of protocol.profiles) {
      for (const seed of profile.seeds[cohort]) {
        const file = `words/${profile.id}-${seed}.jsonl.gz`;
        const accumulator = createShardAccumulator(profile.id, seed, protocol.reviewDrawsPerReplicate, normalization.generatedAliases);
        let count = 0;
        async function* draws(): AsyncGenerator<Draw> {
          for await (const draw of source(profile, seed, file)) {
            if (draw.profile !== profile.id || draw.seed !== seed || draw.drawIndex !== count || count >= protocol.wordsPerReplicate) {
              throw new Error(`Invalid draw identity or order in ${file}: expected index ${count}.`);
            }
            accumulator.add(draw);
            count++;
            yield draw;
          }
          if (count !== protocol.wordsPerReplicate) throw new Error(`Incomplete stream ${file}: expected ${protocol.wordsPerReplicate} draws, received ${count}.`);
        }
        if (writeWords) {
          async function* lines() {
            for await (const draw of draws()) yield `${JSON.stringify(draw)}\n`;
          }
          await pipeline(Readable.from(lines()), createGzip(), createWriteStream(join(out, file), { flags: "wx" }));
        } else {
          for await (const draw of draws()) void draw;
        }
        shardResults.push(accumulator.finish());
        progress?.(`${profile.id}: seed ${seed}, ${count.toLocaleString()} draws archived`);
      }
    }
  }

  let cursor = 0;
  for (const profile of protocol.profiles) {
    const profileShards: ShardResult[] = [];
    for (const seed of profile.seeds[cohort]) {
      const shard = shardResults[cursor++];
      if (shard.profileId !== profile.id || shard.seed !== seed) {
        throw new Error(`Unexpected shard result order: expected ${profile.id}/${seed}, got ${shard.profileId}/${shard.seed}.`);
      }
      profileShards.push(shard);
    }
    const merged = mergeProfileShards(profile.id, profileShards, phonemeReference, trigramReference, reviewSamples, witnesses);
    files.push(...merged.files);
    distributions[profile.id] = merged.counts;
    summary.profiles.push(merged.summary);
  }

  await saveJson(out, "summary.json", summary);
  await saveJson(out, "review-samples.json.gz", reviewSamples);
  await saveJson(out, "witnesses.json.gz", witnesses);
  await saveJson(out, "distributions.json.gz", distributions);
  return { summary, files };
}

const drawKey = (draw: Pick<Draw, "profile" | "seed" | "drawIndex">): string => `${draw.profile} seed ${draw.seed} draw ${draw.drawIndex}`;

interface CommittedRun { path: string; manifest: Manifest; reviewSamples: Draw[] }

function trackedRunDirectories(root: string, directory: string): Set<string> {
  const path = relative(resolve(root), resolve(directory));
  if (isAbsolute(path) || path === ".." || path.startsWith("../")) return new Set();
  const files = runGit(root, "ls-files", "--cached", "--full-name", "-z", "--", resolve(directory)).split("\0");
  return new Set(files.filter(Boolean)
    .map(file => relative(resolve(directory), resolve(root, file)))
    .filter(file => /^[^/]+\/manifest\.json$/.test(file))
    .map(file => dirname(file)));
}

/** Committed runs of the same protocol, cohort, and clean generator revision. */
async function matchingCommittedRuns(root: string, directory: string, cohort: Cohort, protocol: ArchivedProtocol, generator: Manifest["generator"]): Promise<CommittedRun[]> {
  if (generator.dirty) return [];
  const entries = await readdir(directory, { withFileTypes: true });
  const tracked = trackedRunDirectories(root, directory);
  const names = new Set([...entries.filter(item => item.isDirectory()).map(item => item.name), ...tracked]);
  const runs: CommittedRun[] = [];
  for (const name of [...names].sort((a, b) => a.localeCompare(b, "en"))) {
    const path = join(directory, name);
    try {
      await lstat(join(path, "manifest.json"));
    } catch (error) {
      if (!tracked.has(name) && error instanceof Error && "code" in error && error.code === "ENOENT") continue;
      throw new Error(`Cannot read committed-run manifest at ${path}.`, { cause: error });
    }
    try {
      const { manifest } = await readRun(path);
      if (manifest.cohort !== cohort || manifest.protocolDigest !== digest(protocol) || manifest.generator.commit !== generator.commit || manifest.generator.dirty) continue;
      runs.push({ path, manifest, reviewSamples: await readPinnedJson<Draw[]>(path, manifest, "review-samples.json.gz") });
    } catch (error) {
      throw new Error(`Invalid committed run at ${path}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
  return runs;
}

/**
 * Regenerate every stream's fixed review draws and require them to serialize exactly as
 * a committed run of the same revision recorded them. Refuses at the first divergence.
 */
function probeFidelity(generator: GeneratorModule, protocol: ArchivedProtocol, cohort: Cohort, run: CommittedRun): FidelityProbe {
  const committed = new Map(run.reviewSamples.map(draw => [drawKey(draw), JSON.stringify(draw)]));
  const failure = `Fidelity probe failed against committed run ${run.manifest.id} (${basename(run.path)})`;
  for (const profile of protocol.profiles) {
    for (const seed of profile.seeds[cohort]) {
      for (const draw of generatedDraws(generator, profile, seed, protocol.reviewDrawsPerReplicate, undefined)) {
        const key = drawKey(draw);
        const expected = committed.get(key);
        if (expected === undefined) throw new Error(`${failure}: ${key} is missing from its review samples.`);
        if (expected !== JSON.stringify(draw)) throw new Error(`${failure}: regenerated ${key} differs from its committed review sample.`);
        committed.delete(key);
      }
    }
  }
  if (committed.size) throw new Error(`${failure}: its review samples contain draws outside the protocol schedule.`);
  return { runId: run.manifest.id, manifestDigest: digest(run.manifest), reviewDraws: run.reviewSamples.length };
}

export async function captureRun(options: CaptureOptions): Promise<RunSummary> {
  const { root, generatorRoot = root, out, id, cohort, protocol, rootEngine } = options;
  validateRunId(id);
  validateProtocol(protocol);
  if (rootEngine !== undefined && (!rootEngine.trim() || /[\r\n]/.test(rootEngine))) {
    throw new Error("--root-engine must be a nonempty single-line id.");
  }
  const git = (...args: string[]) => runGit(generatorRoot, ...args);
  const checkout = await realpath(generatorRoot).catch(() => { throw new Error(`The generator root does not exist: ${generatorRoot}`); });
  // Provenance below describes the enclosing repository, so it must be the generator's own checkout.
  if (await realpath(git("rev-parse", "--show-toplevel")) !== checkout) {
    throw new Error(`The generator root must be the top level of a Git checkout: ${generatorRoot}`);
  }
  const sources = await captureSources(root, generatorRoot);
  const generatorApi = await loadGenerator(generatorRoot);
  for (const profile of protocol.profiles) checkoutOptions(generatorApi, profile.options);
  const effectiveConfig = rootEngine
    ? withRootEngine(generatorApi.englishConfig, rootEngine)
    : generatorApi.englishConfig;
  const generator: Manifest["generator"] = {
    commit: git("rev-parse", "HEAD"),
    dirty: git("status", "--porcelain", "--", "src").length > 0,
    sourceDigest: digest(sources.generator),
    effectiveConfig: canonical(effectiveConfig),
    patch: git("diff", "HEAD", "--", "src"),
  };
  // Committed fidelity baselines describe the default engine only.
  const committedRuns = rootEngine
    ? []
    : await matchingCommittedRuns(root, options.committedRuns ?? join(root, "evaluation/quality/baselines"), cohort, protocol, generator);
  const fidelityProbes = committedRuns.map(run => probeFidelity(generatorApi, protocol, cohort, run));
  const shardCount = protocol.profiles.reduce((total, profile) => total + profile.seeds[cohort].length, 0);
  const workerCount = resolveCaptureWorkerCount(options.workers, shardCount, protocol.wordsPerReplicate);
  const { summary, files } = await evaluateCorpus(
    options,
    sources,
    async function* (profile, seed) {
      yield* generatedDraws(generatorApi, profile, seed, protocol.wordsPerReplicate, rootEngine);
    },
    true,
    workerCount > 1 ? { generatorRoot, workerCount } : undefined,
  );
  if (digest(sources) !== digest(await captureSources(root, generatorRoot))) throw new Error("Source, evaluator, dependencies, or references changed during capture. This run is incomplete.");
  const manifest: Manifest = {
    schemaVersion: 1, id, createdAt: new Date().toISOString(), cohort, protocol,
    protocolDigest: summary.protocolDigest, evaluatorDigest: summary.evaluatorDigest, referenceDigest: summary.referenceDigest,
    generator, environment: currentEnvironment(sources.packageFiles),
    ...(fidelityProbes.length ? { fidelityProbes } : {}),
    artifacts: await Promise.all(files.map(file => artifact(out, file))),
  };
  await saveJson(out, "manifest.json", { manifest, digest: digest(manifest) });
  return summary;
}

function pinnedArtifact(manifest: Manifest, file: string): Artifact {
  const matches = manifest.artifacts.filter(item => item.file === file);
  if (matches.length !== 1) throw new Error(`Manifest must pin exactly one ${file}.`);
  return matches[0];
}

async function readPinnedJson<T>(directory: string, manifest: Manifest, file: string): Promise<T> {
  const expected = pinnedArtifact(manifest, file);
  const bytes = await readFile(join(directory, file));
  if (createHash("sha256").update(bytes).digest("hex") !== expected.sha256 || bytes.length !== expected.bytes) {
    throw new Error(`Artifact verification failed: ${file}`);
  }
  return JSON.parse((file.endsWith(".gz") ? gunzipSync(bytes) : bytes).toString()) as T;
}

async function* archivedDraws(path: string, expected?: Artifact): AsyncGenerator<Draw> {
  const input = createReadStream(path);
  const decompressed = createGunzip();
  const hash = createHash("sha256");
  let bytes = 0;
  if (expected) input.on("data", chunk => {
    hash.update(chunk);
    bytes += Buffer.byteLength(chunk);
  });
  input.on("error", error => decompressed.destroy(error));
  input.pipe(decompressed);
  decompressed.setEncoding("utf8");
  let remaining = "";
  try {
    for await (const chunk of decompressed) {
      remaining += chunk;
      let end: number;
      while ((end = remaining.indexOf("\n")) !== -1) {
        yield JSON.parse(remaining.slice(0, end)) as Draw;
        remaining = remaining.slice(end + 1);
      }
    }
    if (remaining.length) yield JSON.parse(remaining) as Draw;
    if (expected && (bytes !== expected.bytes || hash.digest("hex") !== expected.sha256)) {
      throw new Error(`Artifact verification failed while reading: ${expected.file}`);
    }
  } finally {
    input.destroy();
    decompressed.destroy();
  }
}

/** Read a pinned shard and check every scheduled draw identity in order. */
export async function* readCapturedDraws(directory: string, manifest: Manifest, profile: string, seed: number): AsyncGenerator<Draw> {
  const file = `words/${profile}-${seed}.jsonl.gz`;
  if (!/^[a-z0-9-]+$/.test(profile) || !manifest.protocol.profiles.find(entry => entry.id === profile)?.seeds[manifest.cohort].includes(seed)) {
    throw new Error(`Unscheduled capture shard: ${file}.`);
  }
  let index = 0;
  for await (const draw of archivedDraws(join(directory, file), pinnedArtifact(manifest, file))) {
    if (draw.profile !== profile || draw.seed !== seed || draw.drawIndex !== index || index >= manifest.protocol.wordsPerReplicate) {
      throw new Error(`Invalid draw identity or order in ${file}: expected index ${index}.`);
    }
    index++;
    yield draw;
  }
  if (index !== manifest.protocol.wordsPerReplicate) throw new Error(`Incomplete capture shard: ${file}.`);
}

export interface RescoreOptions {
  root: string;
  input: string;
  out: string;
  id: string;
  progress?: (message: string) => void;
}

/** Evaluate the exact archived words; this path never invokes the generator. */
export async function rescoreRun(options: RescoreOptions): Promise<RunSummary> {
  const { root, input, out, id, progress } = options;
  validateRunId(id);
  const parent = await readRun(input, true);
  const { protocol, cohort } = parent.manifest;
  validateProtocol(protocol);
  const original = await readPinnedJson<SourceArchive>(input, parent.manifest, "sources.json.gz");
  if (digest(original.generator) !== parent.manifest.generator.sourceDigest ||
      digest(original.references) !== parent.manifest.referenceDigest ||
      digest({ files: original.evaluator, definitions: parent.summary.definitions }) !== parent.manifest.evaluatorDigest ||
      currentEnvironment(original.packageFiles).packageLockDigest !== parent.manifest.environment.packageLockDigest ||
      currentEnvironment(original.evaluatorPackageFiles ?? original.packageFiles).packageLockDigest !== (parent.manifest.evaluationEnvironment ?? parent.manifest.environment).packageLockDigest) {
    throw new Error("Archived sources do not match the parent provenance.");
  }
  const current = await captureSources(root);
  const sources: SourceArchive = {
    ...original,
    evaluator: current.evaluator,
    evaluatorPackageFiles: current.packageFiles,
  };
  const provenance = parent.manifest.artifacts.some(item => item.file === "provenance.json.gz")
    ? await readPinnedJson<ArchivedProvenance[]>(input, parent.manifest, "provenance.json.gz") : [];
  provenance.push({ manifest: parent.manifest, digest: digest(parent.manifest), sources: original });
  const source: DrawSource = async function* (_profile, _seed, file) {
    const expected = pinnedArtifact(parent.manifest, file);
    await copyFile(join(input, file), join(out, file), constants.COPYFILE_EXCL);
    const actual = await artifact(out, file);
    if (actual.sha256 !== expected.sha256 || actual.bytes !== expected.bytes) throw new Error(`Artifact verification failed while copying: ${file}`);
    yield* archivedDraws(join(out, file));
  };
  const { summary, files } = await evaluateCorpus({ out, id, cohort, protocol, progress }, sources, source, false);
  const after = await captureSources(root);
  if (digest({ evaluator: current.evaluator, packages: current.packageFiles }) !== digest({ evaluator: after.evaluator, packages: after.packageFiles })) {
    throw new Error("Evaluator or dependencies changed during rescoring. This run is incomplete.");
  }
  await saveJson(out, "provenance.json.gz", provenance);
  files.push("provenance.json.gz");
  const manifest: Manifest = {
    ...parent.manifest,
    id, createdAt: new Date().toISOString(), evaluatorDigest: summary.evaluatorDigest,
    evaluationEnvironment: currentEnvironment(current.packageFiles),
    rescore: { parentId: parent.manifest.id, parentManifestDigest: digest(parent.manifest), parentEvaluatorDigest: parent.manifest.evaluatorDigest },
    artifacts: await Promise.all(files.map(file => artifact(out, file))),
  };
  await saveJson(out, "manifest.json", { manifest, digest: digest(manifest) });
  return summary;
}

/** Full verification checks every archived byte; comparison needs the pinned summary. */
export async function readRun(directory: string, full = false): Promise<{ manifest: Manifest; summary: RunSummary }> {
  const envelope = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8")) as { manifest: Manifest; digest: string };
  const { manifest } = envelope;
  if (manifest.schemaVersion !== 1 || digest(manifest) !== envelope.digest || digest(manifest.protocol) !== manifest.protocolDigest) {
    throw new Error("Invalid or altered quality manifest.");
  }
  if (new Set(manifest.artifacts.map(item => item.file)).size !== manifest.artifacts.length) throw new Error("Manifest contains duplicate artifact paths.");
  const records = full ? manifest.artifacts : manifest.artifacts.filter(item => item.file === "summary.json");
  if (!records.some(item => item.file === "summary.json")) throw new Error("Manifest does not pin summary.json.");
  for (const expected of records) {
    if (expected.file !== basename(expected.file) && !/^words\/[a-z0-9-]+\.jsonl\.gz$/.test(expected.file)) throw new Error("Invalid artifact path.");
    const actual = await artifact(directory, expected.file);
    if (actual.sha256 !== expected.sha256 || actual.bytes !== expected.bytes) throw new Error(`Artifact verification failed: ${expected.file}`);
  }
  const summary = JSON.parse(await readFile(join(directory, "summary.json"), "utf8")) as RunSummary;
  if (summary.id !== manifest.id || summary.cohort !== manifest.cohort || summary.protocolDigest !== manifest.protocolDigest || summary.evaluatorDigest !== manifest.evaluatorDigest || summary.referenceDigest !== manifest.referenceDigest) {
    throw new Error("Summary does not match its manifest.");
  }
  return { manifest, summary };
}
