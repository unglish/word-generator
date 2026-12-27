import { cp, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { captureRun, readRun } from "./capture.js";
import { compareRuns, comparisonMarkdown } from "./compare.js";
import type { Draw, Manifest, SourceArchive } from "./model.js";
import { git } from "./git.js";
import { compareWithMergeBase } from "./regenerate.js";
import { digest } from "./serialization.js";
import { readJson, replaceArtifact, saveManifest, shortProtocol } from "./test-support/run-archive.js";

const root = resolve(import.meta.dirname, "../..");
const protocol = shortProtocol("regenerate-test");
const timeout = 120_000;

function commitAll(cwd: string, message: string): void {
  git(cwd, "-c", "user.name=Quality Test", "-c", "user.email=quality@example.invalid", "-c", "commit.gpgsign=false", "commit", "--no-verify", "-qam", message);
}

/** Copy a run, rewrite its review samples, and repin them so only the probe can notice. */
async function withReviewSamples(source: string, out: string, change: (samples: Draw[]) => void): Promise<void> {
  await cp(source, out, { recursive: true });
  const { manifest } = await readRun(out);
  const samples = await readJson<Draw[]>(out, "review-samples.json.gz");
  change(samples);
  await replaceArtifact(out, manifest, "review-samples.json.gz", gzipSync(`${JSON.stringify(samples)}\n`));
  await saveManifest(out, manifest);
}

/** Every numeric delta in a comparison report, keyed by its JSON path. */
function numericDeltas(value: unknown, path = "report", found: Array<[string, number]> = []): Array<[string, number]> {
  if (Array.isArray(value)) value.forEach((item, index) => numericDeltas(item, `${path}[${index}]`, found));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (/delta|PercentagePoints$/i.test(key) && typeof item === "number") found.push([`${path}.${key}`, item]);
      else numericDeltas(item, `${path}.${key}`, found);
    }
  }
  return found;
}

describe("regenerated quality baselines", () => {
  let directory: string;
  let checkout: string;
  let committed: string;
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), "unglish-regenerate-"));
    checkout = join(directory, "checkout");
    committed = join(directory, "committed");
    // A separate generator revision: the harness tree with one source file, which passes on this tree's generator.
    // Loading a second copy of the whole generator, and hashing its config for every run, would take most of the time.
    git(root, "worktree", "add", "--detach", checkout, "HEAD");
    await rm(join(checkout, "src"), { recursive: true });
    await mkdir(join(checkout, "src"));
    await writeFile(join(checkout, "src/index.ts"), [
      "// Generator checkout fixture",
      `export { createSeededRng, generateWord } from ${JSON.stringify(join(root, "src/index.ts"))};`,
      "export const englishConfig = { phonemeLengthWeights: [] };\n",
    ].join("\n"));
    commitAll(checkout, "test: generator checkout fixture");
    await mkdir(committed);
    await captureRun({ root, generatorRoot: checkout, out: join(committed, "fixture-run"), id: "fixture-run", cohort: "development", protocol });
  }, timeout);
  afterAll(async () => {
    git(root, "worktree", "remove", "--force", checkout);
    await rm(directory, { recursive: true, force: true });
  });

  it("records the generator checkout's revision and sources, not the harness tree's", async () => {
    const { manifest } = await readRun(join(committed, "fixture-run"), true);
    const sources = await readJson<SourceArchive>(committed, "fixture-run/sources.json.gz");
    expect(manifest.generator.commit).toBe(git(checkout, "rev-parse", "HEAD"));
    expect(manifest.generator.commit).not.toBe(git(root, "rev-parse", "HEAD"));
    expect(manifest.generator).toMatchObject({ dirty: false, patch: "" });
    expect(manifest.generator.sourceDigest).toBe(digest(sources.generator));
    expect(sources.generator.find(file => file.path === "src/index.ts")?.content).toContain("Generator checkout fixture");
    const nested = join(directory, "nested-root");
    await expect(captureRun({ root, generatorRoot: join(checkout, "evaluation"), out: nested, id: "nested", cohort: "development", protocol }))
      .rejects.toThrow("The generator root must be the top level of a Git checkout");
    await expect(stat(nested)).rejects.toThrow();
    await expect(captureRun({ root, generatorRoot: join(directory, "missing"), out: nested, id: "nested", cohort: "development", protocol }))
      .rejects.toThrow(`The generator root does not exist: ${join(directory, "missing")}`);
  }, timeout);

  it("passes the fidelity probe when regenerating a committed revision, past an incomplete local run", async () => {
    await mkdir(join(committed, "an-interrupted-run"));
    const out = join(directory, "probed");
    await captureRun({ root, generatorRoot: checkout, committedRuns: committed, out, id: "probed", cohort: "development", protocol });
    const { manifest } = await readRun(out, true);
    const original = await readRun(join(committed, "fixture-run"));
    expect(manifest.fidelityProbes).toEqual([{ runId: "fixture-run", manifestDigest: digest(original.manifest), reviewDraws: 4 }]);
    const unrelated = join(directory, "other-cohort");
    await captureRun({ root, generatorRoot: checkout, committedRuns: committed, out: unrelated, id: "other-cohort", cohort: "validation", protocol });
    expect((await readRun(unrelated)).manifest.fidelityProbes).toBeUndefined();
  }, timeout);

  it.each([false, true])("refuses a missing tracked manifest even when its entire directory is removed: %s", async removeDirectory => {
    const path = "evaluation/quality/baselines/missing-tracked";
    const run = join(checkout, path);
    await mkdir(run);
    await cp(join(committed, "fixture-run/manifest.json"), join(run, "manifest.json"));
    git(checkout, "add", "--", `${path}/manifest.json`);
    try {
      await rm(removeDirectory ? run : join(run, "manifest.json"), { recursive: true });
      const out = join(directory, `missing-tracked-${removeDirectory}`);
      await expect(captureRun({ root: checkout, out, id: "refused", cohort: "development", protocol }))
        .rejects.toThrow(`Cannot read committed-run manifest at ${run}.`);
      await expect(stat(out)).rejects.toMatchObject({ code: "ENOENT" });
    } finally {
      git(checkout, "reset", "--", path);
      await rm(run, { recursive: true, force: true });
    }
  }, timeout);

  it.each(["manifest.json", "summary.json", "review-samples.json.gz"])("refuses damaged historical evidence: %s", async file => {
    const inputs = join(directory, `damaged-${file}`);
    const run = join(inputs, "fixture-run");
    await cp(join(committed, "fixture-run"), run, { recursive: true });
    await writeFile(join(run, file), "damaged evidence");
    const out = join(directory, `refused-${file}`);
    await expect(captureRun({ root, generatorRoot: checkout, committedRuns: inputs, out, id: "refused", cohort: "development", protocol }))
      .rejects.toThrow(`Invalid committed run at ${run}:`);
    await expect(stat(out)).rejects.toMatchObject({ code: "ENOENT" });
  }, timeout);

  it.each([
    ["createSeededRng", "undefined", "a createSeededRng function"],
    ["generateWord", "42", "a generateWord function"],
    ["englishConfig", "undefined", "an englishConfig object"],
    ["englishConfig", "null", "an englishConfig object"],
    ["englishConfig", "[]", "an englishConfig object"],
  ])("names the checkout and invalid export %s = %s", async (name, value, description) => {
    const generatorRoot = await mkdtemp(join(directory, "invalid-api-"));
    await mkdir(join(generatorRoot, "src"));
    const exports = { createSeededRng: "() => () => 0", generateWord: "() => null", englishConfig: "{}", [name]: value };
    await writeFile(join(generatorRoot, "src/index.ts"), Object.entries(exports).map(([key, expression]) => `export const ${key} = ${expression};`).join("\n"));
    git(generatorRoot, "init", "-q");
    const out = join(generatorRoot, "result");
    await expect(captureRun({ root, generatorRoot, out, id: "invalid-api", cohort: "development", protocol }))
      .rejects.toThrow(`Generator checkout ${generatorRoot} must export ${description} from src/index.ts.`);
    await expect(stat(out)).rejects.toMatchObject({ code: "ENOENT" });
  }, timeout);

  it.each([
    ["an altered", (samples: Draw[]) => { samples.find(draw => draw.seed === 123 && draw.drawIndex === 1)!.word.written.clean += "x"; },
      "regenerated lexicon seed 123 draw 1 differs from its committed review sample."],
    ["a missing", (samples: Draw[]) => { samples.splice(samples.findIndex(draw => draw.seed === 42 && draw.drawIndex === 1), 1); },
      "lexicon seed 42 draw 1 is missing from its review samples."],
    ["an extra", (samples: Draw[]) => { samples.push({ ...samples[0], drawIndex: 7 }); },
      "its review samples contain draws outside the protocol schedule."],
  ] as const)("refuses a regeneration against %s committed review sample and names the problem", async (kind, change, message) => {
    const altered = join(directory, `committed-${kind.replace(" ", "-")}`);
    await withReviewSamples(join(committed, "fixture-run"), join(altered, "fixture-run"), change);
    const out = join(directory, `refused-${kind.replace(" ", "-")}`);
    await expect(captureRun({ root, generatorRoot: checkout, committedRuns: altered, out, id: "refused", cohort: "development", protocol }))
      .rejects.toThrow(`Fidelity probe failed against committed run fixture-run (fixture-run): ${message}`);
    await expect(stat(out)).rejects.toThrow();
  }, timeout);

  it("discloses a reference from another environment only when a fidelity probe vouches for it", async () => {
    const elsewhere = join(directory, "elsewhere");
    const copyRun = async (name: string, change: (manifest: Manifest) => void) => {
      const out = join(elsewhere, name);
      await cp(join(committed, "fixture-run"), out, { recursive: true });
      const { manifest } = await readRun(out);
      change(manifest);
      await saveManifest(out, manifest);
      return readRun(out);
    };
    const plain = await readRun(join(committed, "fixture-run"));
    const reference = await copyRun("generated", manifest => { manifest.environment.node = "v0.0.0-elsewhere"; });
    const previous = await copyRun("evaluated", manifest => {
      manifest.evaluationEnvironment = { ...manifest.environment, node: "v0.0.0-evaluator" };
    });
    expect(() => compareRuns({ baseline: reference, candidate: plain })).toThrow("no run captured in the candidate's environment passed a fidelity probe");

    const probe = join(directory, "probe-run");
    await captureRun({ root, generatorRoot: checkout, committedRuns: elsewhere, out: probe, id: "probe-run", cohort: "development", protocol });
    const probed = await readRun(probe);
    expect(() => compareRuns({ baseline: reference, candidate: probed }, { strictEnvironment: true })).toThrow("Runtime or dependency lock differs.");
    for (const report of [
      compareRuns({ baseline: reference, candidate: probed }),
      compareRuns({ baseline: reference, candidate: plain }, { probes: [probed.manifest] }),
    ]) {
      expect(report.environmentDifferences).toEqual([expect.objectContaining({
        role: "baseline", runId: "fixture-run", fidelityProbeRunId: "probe-run",
        generation: { reference: reference.manifest.environment, candidate: plain.manifest.environment },
      })]);
      expect(comparisonMarkdown(report)).toContain("## Environment differences");
      expect(comparisonMarkdown(report)).toContain("strong evidence, not proof");
    }
    expect(compareRuns({ baseline: plain, candidate: probed })).not.toHaveProperty("environmentDifferences");

    expect(() => compareRuns({ baseline: plain, previous, candidate: plain }, { strictEnvironment: true }))
      .toThrow("Evaluation runtime or dependency lock differs.");
    expect(() => compareRuns({ baseline: plain, previous, candidate: plain })).toThrow("The previous run fixture-run comes from a different runtime");
    const probes = [probed.manifest];
    expect(compareRuns({ baseline: plain, previous, candidate: plain }, { probes }).environmentDifferences)
      .toEqual([expect.objectContaining({ role: "previous", fidelityProbeRunId: "probe-run" })]);
    expect(() => compareRuns({ baseline: plain, previous, candidate: plain }, { probes, strictEnvironment: true }))
      .toThrow("Evaluation runtime or dependency lock differs.");
  }, timeout);

  it.each(["baseline", "previous"] as const)("reports an incompatible %s evaluator before suggesting a fidelity probe", async role => {
    const candidate = await readRun(join(committed, "fixture-run"));
    const reference = structuredClone(candidate);
    reference.manifest.environment.node = "v0.0.0-elsewhere";
    reference.manifest.evaluatorDigest = reference.summary.evaluatorDigest = "different-evaluator";
    const runs = role === "baseline" ? { baseline: reference, candidate } : { baseline: candidate, previous: reference, candidate };
    expect(() => compareRuns(runs)).toThrow("evaluatorDigest differs. Run quality:pr or regenerate both revisions with the same harness and environment");
  }, timeout);

  it("removes the temporary worktree after baseline capture fails and preserves the error", async () => {
    const base = git(checkout, "rev-parse", "HEAD");
    let temporaryCheckout = "";
    const progress = () => {
      const block = git(root, "worktree", "list", "--porcelain").split("\n\n")
        .find(block => block.includes("unglish-quality-merge-base-") && block.includes(`\nHEAD ${base}\n`));
      expect(block).toBeDefined();
      temporaryCheckout = block!.split("\n")[0].slice("worktree ".length);
    };
    await expect(compareWithMergeBase({ root: checkout, base, out: join(directory, "failed-baseline"), cohort: "development", protocol: { ...protocol, wordsPerReplicate: 0 }, progress }))
      .rejects.toThrow("Invalid quality protocol version, ID, or sample size.");
    expect(temporaryCheckout).not.toBe("");
    expect(git(root, "worktree", "list", "--porcelain")).not.toContain(temporaryCheckout);
    await expect(stat(dirname(temporaryCheckout))).rejects.toMatchObject({ code: "ENOENT" });
  }, timeout);

  it("compares a branch with its merge base in one command and reports zero deltas without generator changes", async () => {
    // A branch of the clean fixture checkout that changes no generator source, independent of local edits to this tree.
    const base = git(checkout, "rev-parse", "HEAD");
    await writeFile(join(checkout, "README.md"), `${await readFile(join(checkout, "README.md"), "utf8")}\nBranch fixture.\n`);
    commitAll(checkout, "docs: branch fixture outside the generator");
    const head = git(checkout, "rev-parse", "HEAD");
    const out = join(directory, "pull-request");
    const scratchWorktrees = () => git(root, "worktree", "list", "--porcelain").split("\n").filter(line => line.includes("unglish-quality-merge-base-"));
    const before = scratchWorktrees();
    const report = await compareWithMergeBase({ root: checkout, base, out, cohort: "development", protocol });
    const baseline = await readRun(join(out, "baseline"), true);
    const candidate = await readRun(join(out, "candidate"), true);
    expect(baseline.manifest.generator).toMatchObject({ commit: base, dirty: false });
    expect(candidate.manifest.generator).toMatchObject({ commit: head, dirty: false });
    expect(baseline.manifest.generator.sourceDigest).toBe(candidate.manifest.generator.sourceDigest);
    const deltas = numericDeltas(report);
    expect(deltas.length).toBeGreaterThan(100);
    expect(deltas.filter(([, value]) => value !== 0)).toEqual([]);
    expect(report).not.toHaveProperty("environmentDifferences");
    expect(JSON.parse(await readFile(join(out, "comparison.json"), "utf8"))).toEqual(report);
    expect(await readFile(join(out, "comparison.md"), "utf8")).toBe(comparisonMarkdown(report));
    // Other checkouts of this repository may be running their own comparisons concurrently.
    expect(scratchWorktrees().filter(line => !before.includes(line))).toEqual([]);
    await expect(compareWithMergeBase({ root: checkout, base, out, cohort: "development", protocol })).rejects.toThrow();
  }, timeout);

  it("records uncommitted generator changes in both report formats", async () => {
    const entry = join(checkout, "src/index.ts");
    const original = await readFile(entry, "utf8");
    const out = join(directory, "dirty-run");
    try {
      await writeFile(entry, `${original}\n// Uncommitted generator fixture\n`);
      await captureRun({ root, generatorRoot: checkout, out, id: "dirty-run", cohort: "development", protocol });
      const baseline = await readRun(join(committed, "fixture-run"));
      const candidate = await readRun(out);
      const report = compareRuns({ baseline, candidate, previous: baseline });
      const { commit, sourceDigest } = baseline.manifest.generator;
      expect(report.generatorProvenance).toEqual([
        { role: "baseline", runId: "fixture-run", commit, dirty: false, sourceDigest },
        { role: "previous", runId: "fixture-run", commit, dirty: false, sourceDigest },
        { role: "candidate", runId: "dirty-run", commit: git(checkout, "rev-parse", "HEAD"), dirty: true, sourceDigest: candidate.manifest.generator.sourceDigest },
      ]);
      expect(candidate.manifest.generator.sourceDigest).not.toBe(sourceDigest);
      expect(candidate.manifest.generator.patch).toContain("+// Uncommitted generator fixture");
      expect(comparisonMarkdown(report)).toContain(`| candidate | dirty-run | ${candidate.manifest.generator.commit} | dirty (uncommitted generator changes) | ${candidate.manifest.generator.sourceDigest} |`);
    } finally {
      await writeFile(entry, original);
    }
  }, timeout);
});
