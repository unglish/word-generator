import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as generator from "../../src/index.js";
import { captureRun, rescoreRun } from "./capture.js";
import { compareSummaries } from "./compare.js";
import type { ArchivedProvenance, SourceArchive } from "./model.js";
import { readRun } from "./run-files.js";
import { digest } from "./serialization.js";
import { readJson, readShard, replaceArtifact, saveManifest, shortProtocol } from "./test-support/run-archive.js";

const root = resolve(import.meta.dirname, "../..");
const protocol = shortProtocol("rescore-test");
const rawFile = "words/lexicon-42.jsonl.gz";

describe("offline quality rescoring", () => {
  let directory: string;
  let input: string;
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), "unglish-rescore-"));
    input = join(directory, "original");
    await captureRun({ root, out: input, id: "original", cohort: "development", protocol });
    // Every rescore hashes the manifest several times, and most of it is the config, which no rescore reads.
    const { manifest } = await readRun(input);
    manifest.generator.effectiveConfig = {};
    await saveManifest(input, manifest);
  });
  afterAll(async () => { await rm(directory, { recursive: true, force: true }); });

  it("never generates, preserves exact archived bytes, and matches an unchanged recapture", async () => {
    const out = join(directory, "rescored");
    const generate = vi.spyOn(generator, "generateWord").mockImplementation(() => { throw new Error("Rescoring must not generate words."); });
    try {
      await rescoreRun({ root, input, out, id: "rescored" });
      expect(generate).not.toHaveBeenCalled();
    } finally {
      generate.mockRestore();
    }
    const original = await readRun(input, true);
    const rescored = await readRun(out, true);
    expect(rescored.manifest.generator).toEqual(original.manifest.generator);
    expect(rescored.manifest.environment).toEqual(original.manifest.environment);
    expect(rescored.manifest.rescore).toEqual({ parentId: "original", parentManifestDigest: digest(original.manifest), parentEvaluatorDigest: original.manifest.evaluatorDigest });
    for (const artifact of original.manifest.artifacts.filter(item => item.file.startsWith("words/"))) {
      expect(rescored.manifest.artifacts.find(item => item.file === artifact.file)).toEqual(artifact);
      expect(await readFile(join(out, artifact.file))).toEqual(await readFile(join(input, artifact.file)));
    }
    const current = await captureRun({ root, out: join(directory, "recaptured"), id: "recaptured", cohort: "development", protocol });
    expect(rescored.summary.profiles).toEqual(current.profiles);
    expect(() => compareSummaries(rescored.summary, current)).not.toThrow();
    for (const file of ["review-samples.json.gz", "witnesses.json.gz", "distributions.json.gz"]) {
      expect(await readFile(join(out, file))).toEqual(await readFile(join(directory, "recaptured", file)));
    }
  });

  it("upgrades a historical evaluator, and rescores the result, while retaining original sources, references, and generation environment", async () => {
    const historical = join(directory, "historical");
    await cp(input, historical, { recursive: true });
    const original = await readRun(historical);
    const sources = await readJson<SourceArchive>(historical, "sources.json.gz");
    sources.evaluator = [{ path: "evaluation/quality/legacy.ts", content: "// Historical evaluator fixture\n" }];
    sources.generator[0].content += "\n// Historical generator source fixture\n";
    sources.references.find(file => file.path === "data/cmu/cmu-lexicon-phonemes.json")!.content = JSON.stringify({ "ə": 123 });
    original.manifest.generator.commit = "historical-revision";
    original.manifest.generator.sourceDigest = digest(sources.generator);
    original.manifest.environment.node = "historical-runtime";
    original.manifest.evaluatorDigest = digest({ files: sources.evaluator, definitions: original.summary.definitions });
    original.manifest.referenceDigest = digest(sources.references);
    original.summary.evaluatorDigest = original.manifest.evaluatorDigest;
    original.summary.referenceDigest = original.manifest.referenceDigest;
    await replaceArtifact(historical, original.manifest, "sources.json.gz", gzipSync(JSON.stringify(sources)));
    await replaceArtifact(historical, original.manifest, "summary.json", Buffer.from(JSON.stringify(original.summary)));
    await saveManifest(historical, original.manifest);
    const out = join(directory, "upgraded");
    await rescoreRun({ root, input: historical, out, id: "upgraded" });
    const upgraded = await readRun(out, true);
    expect(upgraded.manifest.generator).toEqual(original.manifest.generator);
    expect(upgraded.manifest.environment).toEqual(original.manifest.environment);
    expect(upgraded.manifest.evaluationEnvironment?.node).toBe(process.version);
    expect(upgraded.manifest.evaluatorDigest).not.toBe(original.manifest.evaluatorDigest);
    const updatedSources = await readJson<SourceArchive>(out, "sources.json.gz");
    expect(updatedSources.generator).toEqual(sources.generator);
    expect(updatedSources.references).toEqual(sources.references);
    expect(updatedSources.packageFiles).toEqual(sources.packageFiles);
    expect(updatedSources.evaluator).not.toEqual(sources.evaluator);
    expect(updatedSources.evaluatorPackageFiles).toBeDefined();
    const provenance = await readJson<ArchivedProvenance[]>(out, "provenance.json.gz");
    expect(provenance).toEqual([{ manifest: original.manifest, digest: digest(original.manifest), sources }]);
    await writeFile(join(historical, rawFile), "altered after rescoring");
    await expect(readRun(out, true)).resolves.toBeDefined();

    // Rescoring that run once more keeps its parent's provenance beside its own.
    const again = join(directory, "upgraded-again");
    await rescoreRun({ root, input: out, out: again, id: "upgraded-again" });
    const chain = await readJson<ArchivedProvenance[]>(again, "provenance.json.gz");
    expect(chain.map(item => item.manifest.id)).toEqual(["original", "upgraded"]);
    expect(chain[0]).toEqual(provenance[0]);
    const { manifest } = await readRun(again, true);
    expect(manifest.generator).toEqual(original.manifest.generator);
    expect(manifest.rescore?.parentId).toBe("upgraded");
  });

  it("rejects corruption before creating an output and never overwrites a completed run", async () => {
    const corrupted = join(directory, "corrupted");
    await cp(input, corrupted, { recursive: true });
    await writeFile(join(corrupted, rawFile), "corrupt");
    const out = join(directory, "failed-corruption");
    await expect(rescoreRun({ root, input: corrupted, out, id: "corrupt" })).rejects.toThrow("Artifact verification failed");
    await expect(readFile(join(out, "sources.json.gz"))).rejects.toThrow();
    await expect(rescoreRun({ root, input, out: input, id: "overwrite" })).rejects.toThrow();
    await expect(readRun(input, true)).resolves.toBeDefined();
  });

  it.each(["identity", "order", "short", "long"])("rejects a repinned %s stream instead of silently rescoring different draws", async kind => {
    const malformed = join(directory, `malformed-${kind}`);
    await cp(input, malformed, { recursive: true });
    const { manifest } = await readRun(malformed);
    const draws = await readShard(malformed, rawFile);
    if (kind === "identity") draws[0].seed = 999;
    if (kind === "order") [draws[0], draws[1]] = [draws[1], draws[0]];
    if (kind === "short") draws.pop();
    if (kind === "long") draws.push({ ...draws[0], drawIndex: 8 });
    await replaceArtifact(malformed, manifest, rawFile, gzipSync(draws.map(draw => JSON.stringify(draw)).join("\n") + "\n"));
    await saveManifest(malformed, manifest);
    const out = join(directory, `failed-${kind}`);
    await expect(rescoreRun({ root, input: malformed, out, id: "malformed" })).rejects.toThrow(/Invalid draw identity|Incomplete stream/);
    await expect(readFile(join(out, "manifest.json"))).rejects.toThrow();
  });

  it("refuses an unpinned raw stream even if its file exists", async () => {
    const unpinned = join(directory, "unpinned");
    await cp(input, unpinned, { recursive: true });
    const { manifest } = await readRun(unpinned);
    manifest.artifacts = manifest.artifacts.filter(item => item.file !== rawFile);
    await saveManifest(unpinned, manifest);
    await expect(rescoreRun({ root, input: unpinned, out: join(directory, "failed-unpinned"), id: "unpinned" })).rejects.toThrow("Manifest must pin exactly one words/");
  });
});
