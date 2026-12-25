import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../", import.meta.url));
let scoresDirectory: string;
let scoresPath: string;

beforeAll(async () => {
  scoresDirectory = await mkdtemp(join(tmpdir(), "unglish-cli-scores-"));
  scoresPath = join(scoresDirectory, "scores.json");
  const compressed = await readFile(join(root, "evaluation/experiments/cmu-shared-parser/frozen-scores-parser-v1.json.gz"));
  await writeFile(scoresPath, gunzipSync(compressed));
});
afterAll(async () => {
  await rm(scoresDirectory, { recursive: true, force: true });
});

describe.each(["review", "wordlikeness"] as const)("%s CLI JSON input", cli => {
  let directory: string;
  let output: string;
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "unglish-cli-json-"));
    output = cli === "review" ? join(directory, "report") :
      resolve(root, "review-exports/wordlikeness", basename(directory).toLowerCase());
  });
  afterEach(async () => {
    await rm(output, { recursive: true, force: true });
    await rm(directory, { recursive: true, force: true });
  });

  function run(input: string) {
    const script = cli === "review" ? "evaluation/review/cli.ts" : "evaluation/review/wordlikeness/cli.ts";
    const args = cli === "review" ? ["report", "--input", input, "--out", output] :
      ["evaluate", "--input", input, "--scores", scoresPath, "--run", basename(output)];
    return spawnSync(process.execPath, ["--import", "tsx", script, ...args], { cwd: root, encoding: "utf8", timeout: 10000 });
  }

  it("rejects malformed exports without printing private comment text or creating output", async () => {
    const input = join(directory, "export.json");
    // A realistic missing opening quote around an entirely synthetic comment.
    await writeFile(input, "{\"responses\":[{\"comment\":PVTNOTE synthetic reviewer sentence\"}]}");
    const result = run(input);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    for (const snippet of ["PVTNOTE", "comment", "reviewer sentence", "{\"responses\""]) {
      expect(result.stdout + result.stderr).not.toContain(snippet);
    }
    expect(result.stderr).toBe("Input file is not valid JSON. Check its syntax and try again.\n");
    expect(existsSync(output)).toBe(false);
    expect(await readdir(directory)).toEqual(["export.json"]);
  });

  it("preserves useful file-read errors", () => {
    const result = run(join(directory, "not-found.json"));
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("ENOENT");
    expect(result.stderr).toContain("not-found.json");
    expect(existsSync(output)).toBe(false);
  });

  it("preserves safe validation errors for valid JSON", async () => {
    const input = join(directory, "export.json");
    await writeFile(input, JSON.stringify({ schema_version: 0, study: { id: "test-invalid-schema" } }));
    const result = run(input);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toBe("Unsupported export schema.\n");
    expect(existsSync(output)).toBe(false);
  });
});

it.each([
  ["comparison-cli.ts", "report"],
  ["collection/collection-cli.ts", "initialize"],
])("%s hides private text in malformed input", async (script, command) => {
  const input = join(scoresDirectory, "malformed.json"), output = join(scoresDirectory, "comparison-output");
  await writeFile(input, "{\"comment\":PVTNOTE synthetic reviewer sentence\"}");
  const result = spawnSync(process.execPath, ["--import", "tsx", `evaluation/review/comparison/${script}`,
    command, "--input", input, "--plan", input, "--out", output], { cwd: root, encoding: "utf8", timeout: 10000 });
  expect(result.status).toBe(1);
  expect(result.stdout).toBe("");
  expect(result.stderr).toBe("Input file is not valid JSON. Check its syntax and try again.\n");
  expect(existsSync(output)).toBe(false);
});
