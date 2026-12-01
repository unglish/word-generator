#!/usr/bin/env node
/**
 * Package smoke for #555 E3 fitted engines (#576).
 *
 * Builds, packs, installs the tarball into a clean consumer, and imports the
 * package by name under plain Node (no tsx). Verifies default + each opt-in
 * fitted engine can generate a word.
 *
 * Usage:
 *   node scripts/package-engine-smoke.mjs
 *   NODE_BIN=/path/to/node24 scripts/package-engine-smoke.mjs
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nodeBin = process.env.NODE_BIN || process.execPath;
/** Engines to try; missing ones are skipped so the same script works on #576–#579. */
const requestedEngines = (process.env.ENGINES ?? "independent,vowel-neighbor,joint-rime,joint-rime-onset")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    cwd: opts.cwd ?? root,
    encoding: "utf8",
    env: { ...process.env, ...(opts.env ?? {}) },
    stdio: opts.stdio ?? ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    throw new Error(`${cmd} ${args.join(" ")} failed with ${result.status}`);
  }
  return result;
}

process.stdout.write(`smoke node: ${nodeBin}\n`);
const version = run(nodeBin, ["-v"]);
process.stdout.write(`node version: ${version.stdout.trim()}\n`);

process.stdout.write("building package (tsc + vite)…\n");
run("npm", ["run", "build"]);

process.stdout.write("packing…\n");
const pack = run("npm", ["pack", "--json"]);
const packed = JSON.parse(pack.stdout);
const tarballName = packed[0]?.filename;
if (!tarballName) throw new Error(`npm pack did not report a filename: ${pack.stdout}`);
const tarball = join(root, tarballName);

const consumer = mkdtempSync(join(tmpdir(), "unglish-engine-smoke-"));
try {
  writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify({ name: "unglish-engine-smoke-consumer", type: "module", private: true }, null, 2),
  );
  run("npm", ["install", tarball], { cwd: consumer });

  const consumerScript = join(consumer, "run.mjs");
  writeFileSync(
    consumerScript,
    `import { createGenerator, englishConfig } from "@unglish/word-generator";
const def = createGenerator(englishConfig);
const baseline = def.generateWord({ seed: 555_001, morphology: false, trace: true });
if (baseline.trace?.engine !== "legacy-weighted") {
  throw new Error("default engine is " + baseline.trace?.engine);
}
const requested = ${JSON.stringify(requestedEngines)};
const results = { default: baseline.written.clean, engines: [] };
for (const engine of requested) {
  try {
    const { generateWord } = createGenerator({ ...englishConfig, rootEngine: engine });
    const word = generateWord({ seed: 555_002, morphology: false, trace: true });
    if (word.trace?.engine !== engine) throw new Error(engine + " trace " + word.trace?.engine);
    if (!word.written.clean) throw new Error(engine + " empty spelling");
    results[engine] = word.written.clean;
    results.engines.push(engine);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/Unknown root engine|not registered|getRootEngineFactory/i.test(message)) {
      results["skipped:" + engine] = message;
      continue;
    }
    throw error;
  }
}
if (results.engines.length === 0) throw new Error("no fitted engines ran");
process.stdout.write(JSON.stringify(results, null, 2) + "\\n");
`,
  );

  process.stdout.write("importing packaged module under plain Node…\n");
  const gen = run(nodeBin, [consumerScript], { cwd: consumer });
  process.stdout.write(gen.stdout);
  process.stdout.write("package smoke OK\n");
} finally {
  rmSync(consumer, { recursive: true, force: true });
  rmSync(tarball, { force: true });
}
