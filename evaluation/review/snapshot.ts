import { execFileSync } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { englishConfig, generateWords } from "../../src/index.js";
import { RUBRIC } from "./protocol.js";
import { canonical, digest, sealSnapshot } from "./snapshot-data.js";
import type { Snapshot } from "./model.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });

async function sourceFiles(directory = "src"): Promise<{ path: string; content: string }[]> {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const files = await Promise.all(entries.sort((a, b) => a.name.localeCompare(b.name, "en")).map(async entry => {
    const path = `${directory}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(path);
    if (!/\.(ts|js)$/.test(path) || /\.(test|bench)\./.test(path)) return [];
    return [{ path, content: await readFile(join(root, path), "utf8") }];
  }));
  return files.flat();
}

/** Draws a study's words, and keeps the generator's source and settings with them. */
export async function freezeStudy(studyId: string, seed: number, count: number): Promise<Snapshot> {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(studyId))
    throw new Error("Study ID must contain lowercase letters, digits, or hyphens (max 80).");
  if (!Number.isSafeInteger(seed) || !Number.isInteger(count) || count < 1 || count > 10000)
    throw new Error("Invalid seed or sample count.");
  const { version } = JSON.parse(await readFile(resolve(root, "package.json"), "utf8"));
  const options = { seed, morphology: true, trace: true } as const;
  const source_files = await sourceFiles();
  return sealSnapshot({
    schema_version: 1,
    study_id: studyId,
    rubric: RUBRIC,
    session_length: 20,
    sample_count: count,
    options,
    effective_config: canonical(englishConfig),
    generator: {
      package_version: version,
      commit: git("rev-parse", "HEAD").trim(),
      dirty: git("status", "--porcelain", "--", "src").trim().length > 0,
      source_digest: digest(source_files),
      source_files,
      patch: git("diff", "HEAD", "--", "src"),
    },
  }, generateWords(count, options));
}
