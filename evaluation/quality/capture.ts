/** Captures a run of generated words, or scores the words of an earlier run again. See docs/quality-baselines.md. */
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, readdir, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { Worker } from "node:worker_threads";
import { captureStream, generatedDraws, STREAM_WORKER, type StreamRequest } from "./capture-stream.js";
import { checkoutOptions, loadGenerator, withRootEngine, type GeneratorCheckout } from "./generator-checkout.js";
import { git as runGit } from "./git.js";
import { METRIC_DEFINITIONS } from "./metrics.js";
import type {
  ArchivedProtocol, ArchivedProvenance, Cohort, Draw, FidelityProbe, Manifest, Profile, RunEnvironment, RunSummary, SourceArchive,
} from "./model.js";
import { readDraws, readPinnedJson, readRun, saveJson, saveManifest, streamFile } from "./run-files.js";
import { canonical, digest, type SourceFile } from "./serialization.js";
import { addDraw, emptyTally, summarizeProfile, type StreamTally } from "./tally.js";

async function collectFiles(root: string, directory: string, recursive = true): Promise<SourceFile[]> {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const files = await Promise.all(entries.sort((a, b) => a.name.localeCompare(b.name, "en")).map(async entry => {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) return recursive ? collectFiles(root, path) : [];
    const isSource = /\.(ts|js|mjs|json)$/.test(path) && !/\.(test|bench)\./.test(path);
    return isSource ? [{ path, content: await readFile(join(root, path), "utf8") }] : [];
  }));
  return files.flat();
}

/** The evaluator, references and dependencies always come from the harness checkout. */
async function captureSources(root: string, generatorRoot = root): Promise<SourceArchive> {
  return {
    generator: await collectFiles(generatorRoot, "src"),
    evaluator: await collectFiles(root, "evaluation/quality", false),
    references: await collectFiles(root, "data/cmu"),
    packageFiles: await Promise.all(["package.json", "package-lock.json"].map(async path =>
      ({ path, content: await readFile(join(root, path), "utf8") }))),
  };
}

function sourceText(files: readonly SourceFile[], path: string): string {
  const file = files.find(source => source.path === path);
  if (!file) throw new Error(`Missing ${path} in the source archive.`);
  return file.content;
}

const currentEnvironment = (packageFiles: readonly SourceFile[]): RunEnvironment => ({
  node: process.version, platform: process.platform, arch: process.arch,
  packageLockDigest: digest(sourceText(packageFiles, "package-lock.json")),
});

/** A protocol can come from a file the caller names. */
export function validateProtocol(protocol: ArchivedProtocol): void {
  const { schemaVersion, id, wordsPerReplicate: words, reviewDrawsPerReplicate: reviews, profiles } = protocol;
  if (schemaVersion !== 1 || !id || !Number.isSafeInteger(words) || words < 1) {
    throw new Error("Invalid quality protocol version, ID, or sample size.");
  }
  if (!Number.isSafeInteger(reviews) || reviews < 1 || reviews > words) {
    throw new Error("Review sample size must be between one and the replicate sample size.");
  }
  if (!profiles.length || new Set(profiles.map(profile => profile.id)).size !== profiles.length
      || !profiles.every(profile => /^[a-z0-9-]+$/.test(profile.id) && typeof profile.options.morphology === "boolean")) {
    throw new Error("A protocol needs profiles with unique lowercase slugs, each with morphology set.");
  }
  const seeds = profiles.flatMap(profile => [...profile.seeds.development, ...profile.seeds.validation]);
  if (new Set(seeds).size !== seeds.length || !seeds.every(seed => Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)) {
    throw new Error("Protocol seeds must be globally distinct unsigned 32-bit integers.");
  }
}

interface RunPlan {
  out: string;
  id: string;
  cohort: Cohort;
  protocol: ArchivedProtocol;
  sources: SourceArchive;
  /** Archive one stream's words in `out` and count them. */
  tallyStream: (profile: Profile, seed: number, aliases: Record<string, string>) => Promise<StreamTally>;
  workers: number;
  progress?: (message: string) => void;
}

/** Run `task` on every item, at most `limit` at a time. The results keep the items' order. */
async function mapLimited<T, R>(items: readonly T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  const queue = items.entries();
  await Promise.all(Array.from({ length: limit }, async () => {
    for (const [index, item] of queue) results[index] = await task(item);
  }));
  return results;
}

/** Write everything in a run but its manifest. */
async function writeRun({ out, id, cohort, protocol, sources, tallyStream, workers, progress }: RunPlan) {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)) throw new Error("Run ID must be a lowercase slug (max 80 characters).");
  const reference = <T>(path: string): T => JSON.parse(sourceText(sources.references, path));
  const { generatedAliases } = reference<{ generatedAliases: Record<string, string> }>("data/cmu/phoneme-normalization.json");
  // A rescore uses the references recorded with its words. Early runs had no list of ordinary words.
  const trigrams = ["data/cmu/ordinary/trigrams.json", "data/cmu/cmu-lexicon-trigrams.json"]
    .find(path => sources.references.some(file => file.path === path)) ?? "data/cmu/ordinary/trigrams.json";
  const references = {
    phonemes: reference<Record<string, number>>("data/cmu/cmu-lexicon-phonemes.json"),
    trigrams: reference<Record<string, number>>(trigrams),
  };

  await mkdir(dirname(out), { recursive: true });
  await mkdir(out); // Existing runs are never replaced, including interrupted captures.
  await mkdir(join(out, "words"));
  const streams = protocol.profiles.flatMap(profile => profile.seeds[cohort].map(seed => ({ profile, seed })));
  const tallies = await mapLimited(streams, workers, async ({ profile, seed }) => {
    const tally = await tallyStream(profile, seed, generatedAliases);
    progress?.(`${profile.id}: seed ${seed}, ${tally.words.toLocaleString()} draws archived`);
    return tally;
  });
  const profiles = protocol.profiles.map(profile =>
    summarizeProfile(profile.id, tallies.filter((_, index) => streams[index].profile === profile), references));
  const summary: RunSummary = {
    schemaVersion: 1, id, cohort, protocolDigest: digest(protocol),
    evaluatorDigest: digest({ files: sources.evaluator, definitions: METRIC_DEFINITIONS }),
    referenceDigest: digest(sources.references),
    definitions: METRIC_DEFINITIONS, profiles: profiles.map(profile => profile.summary),
  };
  const files = {
    "sources.json.gz": sources,
    "summary.json": summary,
    "review-samples.json.gz": tallies.flatMap(tally => tally.reviewSamples),
    "witnesses.json.gz": Object.fromEntries(profiles.flatMap(profile => profile.witnesses)),
    "distributions.json.gz": Object.fromEntries(profiles.map(profile => [profile.summary.id, profile.counts])),
  };
  for (const [file, value] of Object.entries(files)) await saveJson(out, file, value);
  return { summary, files: [...Object.keys(files), ...streams.map(({ profile, seed }) => streamFile(profile.id, seed))] };
}

/** A worker thread loads the generator again, which takes longer than a stream this short. */
const WORDS_WORTH_A_WORKER = 200;

const captureInWorker = (request: StreamRequest): Promise<StreamTally> => new Promise((resolve, reject) => {
  const tsx = pathToFileURL(createRequire(import.meta.url).resolve("tsx/esm/api"));
  const script = new URL("./capture-stream.ts", import.meta.url);
  // A worker does not inherit the loader that runs TypeScript here.
  new Worker(`import("${tsx}").then(({ register }) => { register(); return import("${script}"); })`,
    { eval: true, execArgv: [], workerData: { worker: STREAM_WORKER, request } })
    .once("message", resolve).once("error", reject)
    .once("exit", code => reject(new Error(`Capture worker exited with code ${code}.`)));
});

/**
 * Generate a committed run's review draws again. They must serialize exactly as
 * it recorded them, which shows that this environment generates the same words.
 */
function probeFidelity(generator: GeneratorCheckout, { manifest, path, reviewSamples }: CommittedRun): FidelityProbe {
  const key = ({ profile, seed, drawIndex }: Draw) => `${profile} seed ${seed} draw ${drawIndex}`;
  const fail = (problem: string) =>
    new Error(`Fidelity probe failed against committed run ${manifest.id} (${basename(path)}): ${problem}`);
  const committed = new Map(reviewSamples.map(draw => [key(draw), JSON.stringify(draw)]));
  const { protocol, cohort } = manifest;
  for (const profile of protocol.profiles) {
    for (const seed of profile.seeds[cohort]) {
      for (const draw of generatedDraws(generator, profile, seed, protocol.reviewDrawsPerReplicate)) {
        const expected = committed.get(key(draw));
        if (expected === undefined) throw fail(`${key(draw)} is missing from its review samples.`);
        if (expected !== JSON.stringify(draw)) throw fail(`regenerated ${key(draw)} differs from its committed review sample.`);
        committed.delete(key(draw));
      }
    }
  }
  if (committed.size) throw fail("its review samples contain draws outside the protocol schedule.");
  return { runId: manifest.id, manifestDigest: digest(manifest), reviewDraws: reviewSamples.length };
}

interface CommittedRun { path: string; manifest: Manifest; reviewSamples: Draw[] }

/** The committed runs of this protocol and cohort by this generator revision. */
async function matchingRuns(
  directory: string, cohort: Cohort, protocol: ArchivedProtocol, commit: string,
): Promise<CommittedRun[]> {
  const runs: CommittedRun[] = [];
  for (const name of (await readdir(directory)).sort()) {
    const path = join(directory, name);
    if (!(await readdir(path).catch((): string[] => [])).includes("manifest.json")) continue; // A file, or an interrupted run.
    try {
      const { manifest } = await readRun(path);
      const { generator } = manifest;
      if (generator.commit !== commit || generator.dirty) continue;
      if (manifest.cohort !== cohort || manifest.protocolDigest !== digest(protocol)) continue;
      runs.push({ path, manifest, reviewSamples: await readPinnedJson(path, manifest, "review-samples.json.gz") });
    } catch (error) {
      const problem = error instanceof Error ? error.message : String(error);
      throw new Error(`Invalid committed run at ${path}: ${problem}`, { cause: error });
    }
  }
  return runs;
}

export interface CaptureOptions {
  /** Harness checkout, which supplies the evaluator, references and committed runs. */
  root: string;
  /** Checkout whose `src` generates the words, if not `root`. */
  generatorRoot?: string;
  /** Directory of committed runs for the fidelity probe, if not the harness's own. */
  committedRuns?: string;
  out: string;
  id: string;
  cohort: Cohort;
  protocol: ArchivedProtocol;
  /** Replaces the root engine of the checkout's English. The committed runs describe English as it is, so none is probed. */
  rootEngine?: string;
  workers?: number;
  progress?: (message: string) => void;
}

const unchangedSources = async (before: SourceArchive, root: string, generatorRoot?: string): Promise<void> => {
  if (digest(before) !== digest(await captureSources(root, generatorRoot))) {
    throw new Error("Source, evaluator, dependencies, or references changed during the run. It is incomplete.");
  }
};

export async function captureRun(options: CaptureOptions): Promise<RunSummary> {
  const { root, generatorRoot = root, out, id, cohort, protocol, rootEngine, progress } = options;
  validateProtocol(protocol);
  const git = (...args: string[]) => runGit(generatorRoot, ...args);
  const checkout = await realpath(generatorRoot).catch(() => { throw new Error(`The generator root does not exist: ${generatorRoot}`); });
  // The manifest describes the enclosing repository, so it must be the generator's own checkout.
  if (await realpath(git("rev-parse", "--show-toplevel")) !== checkout) {
    throw new Error(`The generator root must be the top level of a Git checkout: ${generatorRoot}`);
  }
  const sources = await captureSources(root, generatorRoot);
  const checkoutApi = await loadGenerator(generatorRoot);
  for (const profile of protocol.profiles) checkoutOptions(checkoutApi, profile.options);
  const { englishConfig } = checkoutApi;
  const generator: Manifest["generator"] = {
    commit: git("rev-parse", "HEAD"),
    dirty: git("status", "--porcelain", "--", "src").length > 0,
    sourceDigest: digest(sources.generator),
    effectiveConfig: canonical(rootEngine ? withRootEngine(englishConfig, rootEngine) : englishConfig),
    patch: git("diff", "HEAD", "--", "src"),
  };
  const committed = rootEngine || generator.dirty ? []
    : await matchingRuns(options.committedRuns ?? join(root, "evaluation/quality/baselines"), cohort, protocol, generator.commit);
  const fidelityProbes = committed.map(run => probeFidelity(checkoutApi, run));

  const words = protocol.wordsPerReplicate;
  const { workers = words < WORDS_WORTH_A_WORKER ? 1 : availableParallelism() } = options;
  const { summary, files } = await writeRun({
    out, id, cohort, protocol, sources, workers, progress,
    tallyStream: (profile, seed, aliases) => (workers > 1 ? captureInWorker : captureStream)(
      { generatorRoot, rootEngine, out, profile, seed, words, reviewDraws: protocol.reviewDrawsPerReplicate, aliases }),
  });
  await unchangedSources(sources, root, generatorRoot);
  const { protocolDigest, evaluatorDigest, referenceDigest } = summary;
  await saveManifest(out, files, {
    schemaVersion: 1, id, createdAt: new Date().toISOString(), cohort, protocol, protocolDigest, evaluatorDigest, referenceDigest,
    generator, environment: currentEnvironment(sources.packageFiles), ...(fidelityProbes.length && { fidelityProbes }),
  });
  return summary;
}

export type RescoreOptions = Pick<CaptureOptions, "root" | "out" | "id" | "progress"> & { input: string };

/** Score the exact archived words with the current evaluator. This never calls the generator. */
export async function rescoreRun({ root, input, out, id, progress }: RescoreOptions): Promise<RunSummary> {
  const { manifest: parent } = await readRun(input, true);
  const { protocol, cohort } = parent;
  const original = await readPinnedJson<SourceArchive>(input, parent, "sources.json.gz");
  const current = await captureSources(root);
  const { summary, files } = await writeRun({
    out, id, cohort, protocol, progress, workers: 1,
    sources: { ...original, evaluator: current.evaluator, evaluatorPackageFiles: current.packageFiles },
    async tallyStream(profile, seed, aliases) {
      const file = streamFile(profile.id, seed);
      await copyFile(join(input, file), join(out, file), constants.COPYFILE_EXCL);
      const tally = emptyTally(seed);
      for await (const draw of readDraws(out, parent, profile.id, seed)) {
        addDraw(tally, draw, protocol.reviewDrawsPerReplicate, aliases);
      }
      return tally;
    },
  });
  await unchangedSources(current, root);
  const provenance = "provenance.json.gz";
  const earlier = parent.rescore ? await readPinnedJson<ArchivedProvenance[]>(input, parent, provenance) : [];
  await saveJson(out, provenance, [...earlier, { manifest: parent, digest: digest(parent), sources: original }]);
  await saveManifest(out, [...files, provenance], {
    ...parent, id, createdAt: new Date().toISOString(), evaluatorDigest: summary.evaluatorDigest,
    evaluationEnvironment: currentEnvironment(current.packageFiles),
    rescore: { parentId: parent.id, parentManifestDigest: digest(parent), parentEvaluatorDigest: parent.evaluatorDigest },
  });
  return summary;
}
