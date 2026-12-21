import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { captureRun, readCapturedDraws, readRun, rescoreRun, validateProtocol } from "./capture.js";
import { checkoutOptions, loadGenerator } from "./generator-checkout.js";
import { git } from "./git.js";
import type { ArchivedProtocol, Draw, Protocol, RunSummary, SourceArchive } from "./model.js";
import { digest } from "./serialization.js";

const root = resolve(import.meta.dirname, "../..");
const protocol: Protocol = {
  schemaVersion: 1, id: "capture-test", wordsPerReplicate: 8, reviewDrawsPerReplicate: 2,
  profiles: [{ id: "lexicon", options: { morphology: true }, seeds: { development: [42, 123], validation: [456, 789] } }],
};

describe("frozen quality capture", () => {
  let directory: string;
  let first: RunSummary;
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), "unglish-quality-"));
    first = await captureRun({ root, out: join(directory, "first"), id: "fixture", cohort: "development", protocol });
  });
  afterAll(async () => { await rm(directory, { recursive: true, force: true }); });

  it("replays deterministically with complete traces and predefined review selection", async () => {
    const second = await captureRun({ root, out: join(directory, "second"), id: "fixture", cohort: "development", protocol });
    expect(second).toEqual(first);
    const one = await readRun(join(directory, "first"), true);
    const two = await readRun(join(directory, "second"), true);
    expect(one.manifest.artifacts).toEqual(two.manifest.artifacts);
    const archive = gunzipSync(await readFile(join(directory, "first/words/lexicon-42.jsonl.gz"))).toString().trim().split("\n").map(line => JSON.parse(line) as Draw);
    expect(archive.map(draw => draw.drawIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(archive.every(draw => draw.word.trace !== undefined)).toBe(true);
    const reviews = JSON.parse(gunzipSync(await readFile(join(directory, "first/review-samples.json.gz"))).toString()) as Draw[];
    expect(reviews.map(draw => [draw.seed, draw.drawIndex])).toEqual([[42, 0], [42, 1], [123, 0], [123, 1]]);
    expect(first.profiles[0].strata.reduce((total, stratum) => total + stratum.words, 0)).toBe(16);
  });

  it("refuses to replace a completed baseline", async () => {
    await expect(captureRun({ root, out: join(directory, "first"), id: "fixture", cohort: "development", protocol })).rejects.toThrow();
    await expect(readRun(join(directory, "first"), true)).resolves.toBeDefined();
  });

  it("detects modified summaries before comparison", async () => {
    const path = join(directory, "first/summary.json");
    const original = await readFile(path);
    await writeFile(path, "{}\n");
    await expect(readRun(join(directory, "first"))).rejects.toThrow("Artifact verification failed: summary.json");
    await writeFile(path, original);
  });

  it("detects corrupted full trace archives", async () => {
    const path = join(directory, "first/words/lexicon-42.jsonl.gz");
    const original = await readFile(path);
    await writeFile(path, "corrupt");
    await expect(readRun(join(directory, "first"), true)).rejects.toThrow("Artifact verification failed");
    await writeFile(path, original);
  });

  it("checks shard bytes again while replaying verified capture draws", async () => {
    const run = join(directory, "first");
    const path = join(run, "words/lexicon-42.jsonl.gz");
    const original = await readFile(path);
    const { manifest } = await readRun(run, true);
    const indices = async () => {
      const result: number[] = [];
      for await (const draw of readCapturedDraws(run, manifest, "lexicon", 42)) result.push(draw.drawIndex);
      return result;
    };
    expect(await indices()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    try {
      const altered = gzipSync(gunzipSync(original).toString().replace(/\n/g, " \n"));
      await writeFile(path, altered);
      await expect(indices()).rejects.toThrow("Artifact verification failed while reading");
    } finally {
      await writeFile(path, original);
    }
  });

  it("rejects overlapping streams and invalid fixed sample selections", () => {
    const duplicate = structuredClone(protocol);
    duplicate.profiles[0].seeds.validation[0] = 42;
    expect(() => validateProtocol(duplicate)).toThrow("globally distinct");
    expect(() => validateProtocol({ ...protocol, reviewDrawsPerReplicate: 9 })).toThrow("Review sample size");
  });

  it("replays archived lexicon draws with both protocol formats and preserves v1 options during rescoring", async () => {
    const baseline = join(root, "evaluation/quality/baselines/2026-09-26-development-standalone");
    const { manifest } = await readRun(baseline);
    const sources = JSON.parse(gunzipSync(await readFile(join(baseline, "sources.json.gz"))).toString()) as SourceArchive;
    expect(digest(sources.generator)).toBe(manifest.generator.sourceDigest);
    const reviewDraws = JSON.parse(gunzipSync(await readFile(join(baseline, "review-samples.json.gz"))).toString()) as Draw[];
    const generatorRoot = join(directory, "archived-generator");
    for (const { path, content } of [...sources.generator, ...sources.packageFiles]) {
      const file = join(generatorRoot, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, content);
    }
    git(generatorRoot, "init", "-q");
    git(generatorRoot, "add", "src", "package.json");
    git(generatorRoot, "-c", "user.name=Quality Test", "-c", "user.email=quality@example.invalid",
      "-c", "commit.gpgsign=false", "commit", "--no-verify", "-qm", "Restore archived generator");
    const capture = { root, generatorRoot, cohort: "development" } as const;
    const lexiconProfiles = manifest.protocol.profiles.filter(profile => profile.options.mode === "lexicon");
    const historical: ArchivedProtocol = {
      ...manifest.protocol, wordsPerReplicate: 2, reviewDrawsPerReplicate: 2,
      profiles: lexiconProfiles.map(profile => ({
        ...profile, seeds: { development: profile.seeds.development.slice(0, 2), validation: profile.seeds.validation.slice(0, 2) },
      })),
    };
    const original = join(directory, "v1-capture");
    await captureRun({ ...capture, out: original, id: "v1-capture", protocol: historical });
    const expectedDraws = (schedule: ArchivedProtocol) => reviewDraws.filter(draw =>
      draw.drawIndex < schedule.reviewDrawsPerReplicate && schedule.profiles.some(profile =>
        draw.profile === profile.id && profile.seeds.development.includes(draw.seed)));
    const readReviewDraws = async (run: string) =>
      JSON.parse(gunzipSync(await readFile(join(run, "review-samples.json.gz"))).toString()) as Draw[];
    expect(await readReviewDraws(original)).toEqual(expectedDraws(historical));

    const rescored = join(directory, "v1-rescore");
    await rescoreRun({ root, input: original, out: rescored, id: "v1-rescore" });
    expect((await readRun(rescored, true)).manifest.protocol).toEqual(historical);
    expect(await readReviewDraws(rescored)).toEqual(await readReviewDraws(original));

    const current: Protocol = JSON.parse(await readFile(join(root, "evaluation/quality/protocol.json"), "utf8"));
    expect(current.profiles).toEqual(lexiconProfiles.map(profile => {
      const options = { ...profile.options };
      delete options.mode;
      return { ...profile, options };
    }));
    const modeFree: Protocol = {
      ...current, wordsPerReplicate: 2, reviewDrawsPerReplicate: 2,
      profiles: current.profiles.map(profile => ({
        ...profile, seeds: { development: profile.seeds.development.slice(0, 2), validation: profile.seeds.validation.slice(0, 2) },
      })),
    };
    const adapted = join(directory, "v2-capture");
    await captureRun({ ...capture, out: adapted, id: "v2-capture", protocol: modeFree });
    expect(await readReviewDraws(adapted)).toEqual(expectedDraws(modeFree));
  });

  it("passes lexicon explicitly to historical checkouts that lack phoneme length weights", async () => {
    const root = join(directory, "early-generator");
    await mkdir(join(root, "src"), { recursive: true });
    await writeFile(join(root, "src/index.ts"), [
      "export const englishConfig = {};",
      "export const createSeededRng = () => () => 0;",
      "export const generateWord = ({ mode }) => ({ mode });",
    ].join("\n"));
    const checkout = await loadGenerator(root);
    expect(checkout.generateWord(checkoutOptions(checkout, { morphology: true }))).toEqual({ mode: "lexicon" });
  });

  it("matches sequential capture byte-for-byte when running shards in parallel", { timeout: 30_000 }, async () => {
    const parallelProtocol: Protocol = {
      schemaVersion: 1,
      id: "parallel-capture-test",
      wordsPerReplicate: 40,
      reviewDrawsPerReplicate: 5,
      profiles: [
        { id: "lexicon", options: { morphology: true }, seeds: { development: [42, 123], validation: [456, 789] } },
        { id: "bare", options: { morphology: false }, seeds: { development: [101, 202], validation: [303, 404] } },
      ],
    };
    const seqOut = join(directory, "parallel-seq");
    const parOut = join(directory, "parallel-par");
    const seqSummary = await captureRun({ root, out: seqOut, id: "par-check", cohort: "development", protocol: parallelProtocol, workers: 1 });
    const parSummary = await captureRun({ root, out: parOut, id: "par-check", cohort: "development", protocol: parallelProtocol, workers: 2 });
    expect(parSummary).toEqual(seqSummary);
    const seqRun = await readRun(seqOut, true);
    const parRun = await readRun(parOut, true);
    expect(parRun.manifest.artifacts).toEqual(seqRun.manifest.artifacts);
  });
});
