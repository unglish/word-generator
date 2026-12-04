#!/usr/bin/env node
/**
 * Exercise the two shipped English engines through a packed consumer.
 *
 * Builds, packs, installs the tarball into a clean consumer, and imports the
 * package by name under plain Node (no tsx). Replays the first word of every golden case,
 * by engine id and from each engine's English preset, and compiles and runs a
 * TypeScript consumer that configures structural repairs.
 *
 * Usage:
 *   node scripts/package-engine-smoke.mjs
 *   NODE_BIN=/path/to/node24 scripts/package-engine-smoke.mjs
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nodeBin = process.env.NODE_BIN || process.execPath;
/** Verify every shipped engine by default. */
const requestedEngines = (process.env.ENGINES ?? "legacy-weighted,joint-rime-onset")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const fixtures = {
  "legacy-weighted": "golden-output.json",
  "joint-rime-onset": "golden-output.joint-rime-onset.json",
};
const samples = Object.fromEntries(Object.entries(fixtures).map(([id, file]) => {
  const fixture = JSON.parse(readFileSync(join(root, "src/core", file), "utf8"));
  return [id, fixture.cases.map(({ seed, mode, morphology, words }) => ({
    options: { seed, mode, morphology, trace: true },
    expected: words[0],
  }))];
}));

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
  const archivedModules = packed[0].files.filter(({ path }) =>
    /^dist\/core\/engines\/(independent|vowel-neighbor|joint-rime)\./.test(path),
  );
  if (archivedModules.length) {
    throw new Error(`Tarball contains archived engines: ${archivedModules.map(({ path }) => path).join(", ")}`);
  }
  writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify({ name: "unglish-engine-smoke-consumer", type: "module", private: true }, null, 2),
  );
  run("npm", ["install", tarball], { cwd: consumer });

  const consumerScript = join(consumer, "run.mjs");
  writeFileSync(
    consumerScript,
    `import assert from "node:assert/strict";
import {
  createGenerator,
  createJointRimeOnsetEngine,
  createLegacyWeightedEngine,
  englishConfig,
  englishJointRimeOnset,
  englishLegacyWeighted,
  generateWord,
} from "@unglish/word-generator";

const samples = ${JSON.stringify(samples)};
function replay(generate, engine) {
  for (const { options, expected } of samples[engine]) {
    const word = generate(options);
    assert.equal(word.trace.engine, engine);
    assert.deepEqual({ ...word.written, pronunciation: word.pronunciation }, expected);
  }
}
replay(generateWord, "joint-rime-onset");
const requested = ${JSON.stringify(requestedEngines)};
assert.ok(requested.length, "no requested engines");
const presets = {
  "joint-rime-onset": () => createJointRimeOnsetEngine(englishJointRimeOnset),
  "legacy-weighted": () => createLegacyWeightedEngine(englishLegacyWeighted),
};
for (const rootEngine of requested) {
  const generator = createGenerator({ ...englishConfig, rootEngine });
  replay(generator.generateWord, rootEngine);
  // The engine's own English preset replays the same words.
  replay(createGenerator(englishConfig, { rootEngine: presets[rootEngine]() }).generateWord, rootEngine);
}
`,
  );

  process.stdout.write("importing packaged module under plain Node…\n");
  const gen = run(nodeBin, [consumerScript], { cwd: consumer });
  process.stdout.write(gen.stdout);
  process.stdout.write("checking configured repairs from a strict TypeScript consumer…\n");
  const fixture = "packed-root-repairs.mts";
  copyFileSync(join(root, "scripts/fixtures", fixture), join(consumer, fixture));
  const tsc = join(root, "node_modules/typescript/bin/tsc");
  run(nodeBin, [tsc, "--strict", "--module", "NodeNext", "--target", "ESNext", fixture], { cwd: consumer });
  run(nodeBin, ["packed-root-repairs.mjs"], { cwd: consumer });
  process.stdout.write("package smoke OK\n");
} finally {
  rmSync(consumer, { recursive: true, force: true });
  rmSync(tarball, { force: true });
}
