#!/usr/bin/env node
/**
 * Exercise the shipped engines and each variety of English through a packed consumer, plain and bundled.
 *
 * Builds, packs, installs the tarball into a clean consumer, and imports the
 * package by name under plain Node (no tsx). Replays the first word of every golden case
 * and compiles and runs a TypeScript consumer that configures repairs and root length weights.
 * Also compares the package's dependencies with what its files import.
 *
 * Usage:
 *   node scripts/package-engine-smoke.mjs
 *   NODE_BIN=/path/to/node24 scripts/package-engine-smoke.mjs
 *   npm run smoke:package-engines -- --probe ./consumer-probe.mjs scenario [scenario ...]
 */
import { build as esbuild } from "esbuild"; // Vite brings it.
import { build as vite } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { constants, tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const nodeBin = process.env.NODE_BIN || process.execPath;
const [flag, probe, ...scenarios] = process.argv.slice(2);
if (flag !== undefined && (flag !== "--probe" || !probe || !scenarios.length)) {
  throw new Error("Usage: package-engine-smoke.mjs [--probe script.mjs scenario [scenario ...]]");
}
/** Engines with a golden fixture. The phonotactics engine is checked separately without a root model. */
const requestedEngines = (process.env.ENGINES ?? "joint-rime-onset")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const fixtures = {
  "joint-rime-onset": "golden-output.joint-rime-onset.json",
};
function readSamples(file) {
  const fixture = JSON.parse(readFileSync(join(root, "src/core", file), "utf8"));
  return fixture.cases.map(({ seed, morphology, words }) => ({ options: { seed, morphology, trace: true }, expected: words[0] }));
}
const samples = Object.fromEntries(Object.entries(fixtures).map(([id, file]) => [id, readSamples(file)]));
const britishSamples = readSamples("golden-output.british-english.json");

const shutdown = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (shutdown.signal.aborted) return;
    process.exitCode = 128 + constants.signals[signal];
    shutdown.abort(signal);
  });
}

async function run(cmd, args, { cwd = root, stdio = ["ignore", "pipe", "pipe"] } = {}) {
  shutdown.signal.throwIfAborted();
  // npm and probes can launch children of their own. On POSIX, signal the entire command group.
  const processGroup = process.platform !== "win32";
  const child = spawn(cmd, args, { cwd, stdio, detached: processGroup });
  let stdout = "";
  let stderr = "";
  child.stdout?.setEncoding("utf8").on("data", (chunk) => { stdout += chunk; });
  child.stderr?.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });

  function sendSignal(signal) {
    if (!child.pid) return;
    if (!processGroup) {
      child.kill(signal);
      return;
    }
    try {
      process.kill(-child.pid, signal);
    } catch (error) {
      if (error.code !== "ESRCH") {
        process.stderr.write(`could not signal ${cmd}: ${error.message}\n`);
        child.kill(signal);
      }
    }
  }

  let escalation;
  const stop = () => {
    sendSignal(shutdown.signal.reason);
    escalation = setTimeout(() => {
      escalation = undefined;
      sendSignal("SIGKILL");
    }, 1000);
  };
  shutdown.signal.addEventListener("abort", stop, { once: true });
  try {
    const [status, signal] = await once(child, "close");
    shutdown.signal.throwIfAborted();
    if (status !== 0) {
      process.stderr.write(stdout);
      process.stderr.write(stderr);
      throw new Error(`${cmd} ${args.join(" ")} failed with ${status ?? signal}`);
    }
    return stdout;
  } finally {
    shutdown.signal.removeEventListener("abort", stop);
    if (escalation) {
      clearTimeout(escalation);
      // A command can close while descendants with independent stdio are still running.
      sendSignal("SIGKILL");
    }
  }
}

let consumer;
try {
  process.stdout.write(`smoke node: ${nodeBin}\n`);
  const version = await run(nodeBin, ["-v"]);
  process.stdout.write(`node version: ${version.trim()}\n`);

  process.stdout.write("building package (tsc + vite)…\n");
  await run("npm", ["run", "build"]);

  // A bundler leaves out a file that is imported only for what it does when it loads, unless "sideEffects" in
  // package.json lists it. esbuild names each one. The list also applies when Vite bundles src and the demo.
  const { sideEffects = [] } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const { warnings } = await esbuild({
    stdin: {
      contents: `export * as index from "./dist/index.js";
        export * as british from "./dist/config/british-english.js";
        export * as parallel from "./dist/parallel.js";
        export * as source from "./src/index.ts";
        export * as voicePage from "./demo/vocal/main.ts";
        export * as reviewPage from "./demo/review/main.ts";
        import "./dist/parallel-worker.js";`,
      resolveDir: root,
    },
    bundle: true, format: "esm", platform: "node", external: ["*url"], write: false, logLevel: "silent",
  });
  const dropped = warnings.filter(({ id }) => id === "ignored-bare-import");
  if (dropped.length) {
    throw new Error(`Add to "sideEffects" in package.json:\n${dropped.map(({ text }) => text).join("\n")}`);
  }
  if (sideEffects.some((file) => file.includes("*"))) {
    throw new Error("Name every file in \"sideEffects\" in package.json. Bun ignores a list with a wildcard.");
  }

  consumer = mkdtempSync(join(tmpdir(), "unglish-engine-smoke-"));
  process.stdout.write(`consumer: ${consumer}\n`);
  const pack = await run("npm", ["pack", "--json", "--pack-destination", consumer]);
  const [packed] = JSON.parse(pack);
  const tarball = join(consumer, packed.filename);
  process.stdout.write(`packed: ${packed.filename} ${packed.integrity}\n`);
  const archivedModules = packed.files.filter(({ path }) =>
    /^(src|dist)\/core\/engines\/(independent|vowel-neighbor|joint-rime|legacy-weighted-factory)\./.test(path)
    || /^(src|dist)\/core\/engines\/(data\/)?sound-first[.-]/.test(path),
  );
  if (archivedModules.length) {
    throw new Error(`Tarball contains archived engines: ${archivedModules.map(({ path }) => path).join(", ")}`);
  }
  // The dictionary tables in dist are built from these sources, whose licences must travel with them.
  const licences = ["cmu/ordinary/CMUDICT", "cmu/ordinary/SCOWL", "british/BRITFONE", "british/VARCON"]
    .map((source) => `data/${source}-LICENSE.txt`);
  for (const licence of licences) {
    if (!packed.files.some(({ path }) => path === licence)) throw new Error(`Tarball lacks ${licence}`);
  }
  // npm adds package.json, README.md and LICENSE to every tarball, whatever "files" lists.
  const allowedOutsideDist = new Set(["package.json", "README.md", "LICENSE", ...licences]);
  const unexpectedFiles = packed.files.filter(({ path }) => !path.startsWith("dist/") && !allowedOutsideDist.has(path));
  if (unexpectedFiles.length) {
    throw new Error(`Tarball contains files outside dist: ${unexpectedFiles.map(({ path }) => path).join(", ")}`);
  }
  // Everyone who installs the package downloads its dependencies, so they must be exactly what dist imports.
  const imported = new Set(packed.files
    .filter(({ path }) => /^dist\/.+\.(js|d\.ts)$/.test(path))
    .flatMap(({ path }) => ts.preProcessFile(readFileSync(join(root, path), "utf8"), true, true).importedFiles)
    .map(({ fileName }) => fileName)
    .filter((name) => !name.startsWith(".") && !isBuiltin(name))
    .map((name) => name.split("/").slice(0, name.startsWith("@") ? 2 : 1).join("/")));
  const { dependencies = {} } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const missing = [...imported].filter((name) => !(name in dependencies));
  const unused = Object.keys(dependencies).filter((name) => !imported.has(name));
  if (missing.length || unused.length) {
    throw new Error(`"dependencies" must list exactly the packages dist imports. Missing: ${missing.join(", ") || "none"}. Not imported: ${unused.join(", ") || "none"}.`);
  }
  writeFileSync(
    join(consumer, "package.json"),
    JSON.stringify({ name: "unglish-engine-smoke-consumer", type: "module", private: true }, null, 2),
  );
  await run("npm", ["install", tarball], { cwd: consumer });
  if (probe) {
    const installedProbe = join(consumer, "consumer-probe.mjs");
    copyFileSync(resolve(probe), installedProbe);
    for (const scenario of scenarios) {
      process.stdout.write(`running consumer probe: ${scenario}\n`);
      await run(nodeBin, [installedProbe, scenario], { cwd: consumer, stdio: "inherit" });
    }
  }

  const consumerScript = join(consumer, "run.mjs");
  writeFileSync(
    consumerScript,
    `import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createGenerator, englishConfig, generateWord, generateWords } from "@unglish/word-generator";
import { britishEnglishConfig } from "@unglish/word-generator/british-english";
import { createWordPool } from "@unglish/word-generator/parallel";
import { createSeededRng } from "@unglish/word-generator/dist/utils/random.js";

assert.equal(typeof createSeededRng(1), "function");
const require = createRequire(import.meta.url);
assert.equal(typeof require("@unglish/word-generator/dist/utils/random").createSeededRng(1), "function");

const samples = ${JSON.stringify(samples)};
function replay(generate, engine, words = samples[engine]) {
  for (const { options, expected } of words) {
    const word = generate(options);
    assert.equal(word.trace.engine, engine);
    assert.deepEqual({ ...word.written, pronunciation: word.pronunciation }, expected);
  }
}
replay(generateWord, "joint-rime-onset");
const requested = ${JSON.stringify(requestedEngines)};
assert.ok(requested.length, "no requested engines");
for (const engine of requested) {
  if (engine === "phonotactics") continue; // Exercised below with the worker pool.
  const generator = createGenerator({ ...englishConfig, root: { ...englishConfig.root, engine } });
  replay(generator.generateWord, engine);
}
const pool = createWordPool({ workers: 2 });
try {
  const expected = generateWords(600, { seed: 42 });
  assert.deepEqual(await pool.generateWords(600, { seed: 42 }), expected);
  assert.deepEqual(
    await pool.generateCompact(600, { seed: 42 }),
    expected.map((w) => ({
      clean: w.written.clean,
      hyphenated: w.written.hyphenated,
      pronunciation: w.pronunciation,
    })),
  );
  assert.deepEqual(
    await pool.generateStrings(600, { seed: 42 }),
    expected.map((w) => w.written.clean),
  );
} finally {
  await pool.close();
}
const fromSounds = {
  ...englishConfig,
  phonology: { ...englishConfig.phonology, stress: { rule: "penultimate" } },
  root: { engine: "phonotactics", generationWeights: englishConfig.root.generationWeights },
};
const soundPool = createWordPool({ workers: 2, config: fromSounds });
try {
  const options = { seed: 42, morphology: false, trace: true };
  const expected = createGenerator(fromSounds).generateWords(500, options);
  assert.equal(expected[0].trace.engine, "phonotactics");
  assert.equal(expected[0].trace.stressRule, "penultimate");
  assert.deepEqual(await soundPool.generateWords(500, options), expected);
} finally {
  await soundPool.close();
}
const british = createGenerator(britishEnglishConfig);
replay(british.generateWord, "joint-rime-onset", ${JSON.stringify(britishSamples)});
const britishPool = createWordPool({ workers: 2, config: britishEnglishConfig });
try {
  assert.deepEqual(await britishPool.generateWords(600, { seed: 42 }), british.generateWords(600, { seed: 42 }));
} finally {
  await britishPool.close();
}
`,
  );

  process.stdout.write("importing packaged module under plain Node…\n");
  const gen = await run(nodeBin, [consumerScript], { cwd: consumer });
  process.stdout.write(gen);
  process.stdout.write("checking parallel worker under NODE_OPTIONS=--input-type=module…\n");
  const envScript = `import assert from "node:assert/strict";
import { generateWords } from "@unglish/word-generator";
import { createWordPool } from "@unglish/word-generator/parallel";
const pool = createWordPool({ workers: 2, unref: true });
const out = await pool.generateStrings(600, { seed: 23 });
assert.deepEqual(out, generateWords(600, { seed: 23 }).map((w) => w.written.clean));
await pool.close();
`;
  const envProc = spawn(nodeBin, ["-e", envScript], {
    cwd: consumer,
    env: { ...process.env, NODE_OPTIONS: "--input-type=module" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let envErr = "";
  envProc.stderr.setEncoding("utf8").on("data", (chunk) => { envErr += chunk; });
  const [envStatus] = await once(envProc, "close");
  if (envStatus !== 0) {
    process.stderr.write(envErr);
    throw new Error(`parallel NODE_OPTIONS check failed with ${envStatus}`);
  }
  const tsc = join(root, "node_modules/typescript/bin/tsc");
  for (const example of ["tamiku", "tyvela"]) copyFileSync(join(root, "examples", `${example}.mts`), join(consumer, `${example}.mts`));
  for (const name of ["packed-root-repairs", "packed-word-types", "packed-portability", "packed-harmony"]) {
    process.stdout.write(`checking ${name} from a strict TypeScript consumer…\n`);
    const fixture = `${name}.mts`;
    copyFileSync(join(root, "scripts/fixtures", fixture), join(consumer, fixture));
    await run(nodeBin, [tsc, "--strict", "--module", "NodeNext", "--target", "ESNext", fixture], { cwd: consumer });
    process.stdout.write(await run(nodeBin, [`${name}.mjs`], { cwd: consumer }));
  }

  // Check the entire import graph, including modules a bundler could discard.
  const { metafile } = await esbuild({
    absWorkingDir: consumer, entryPoints: ["tamiku.mjs"], bundle: true, metafile: true,
    format: "esm", platform: "node", treeShaking: false, write: false,
  });
  const inputs = Object.keys(metafile.inputs);
  const dist = "node_modules/@unglish/word-generator/dist/";
  if (!inputs.includes(dist + "core/index.js")) throw new Error("Tamiku did not load the installed core");
  const allowed = /^(core\/|utils\/|types\.js$|config\/(builtin-ids|copy-settings|language|optional-setting)\.js$)/;
  for (const path of inputs) {
    if (path !== "tamiku.mjs" && !(path.startsWith(dist) && allowed.test(path.slice(dist.length)))) {
      throw new Error(`Unexpected dependency in the standalone language: ${path}`);
    }
  }
  process.stdout.write("Tamiku loaded the installed core without English modules\n");

  // The pool starts its workers from a file next to its own, so it stays outside the bundle.
  const pool = "@unglish/word-generator/parallel";
  const bundlers = {
    esbuild: (entry, outdir) => esbuild({
      entryPoints: [entry], outdir, bundle: true, minify: true, format: "esm", platform: "node", external: [pool],
    }),
    Vite: (entry, outDir) => vite({
      root: consumer, configFile: false, logLevel: "error",
      build: { outDir, emptyOutDir: false, lib: { entry: [entry], formats: ["es"] }, rollupOptions: { external: [/^node:/, pool] } },
    }),
  };
  const helper = join(consumer, "helper.mjs");
  writeFileSync(helper, "export { createSeededRng } from \"@unglish/word-generator\";\n");
  for (const [name, bundle] of Object.entries(bundlers)) {
    process.stdout.write(`running the consumer from a bundle made by ${name}…\n`);
    const out = join(consumer, name);
    await bundle(consumerScript, out);
    await run(nodeBin, [join(out, "run.js")], { cwd: consumer });
    await bundle(helper, out);
    const { length } = readFileSync(join(out, "helper.js"));
    if (length > 1000) throw new Error(`${name} makes ${length} bytes of createSeededRng alone. It should leave the engine out.`);
  }
  process.stdout.write("package smoke OK\n");
} catch (error) {
  if (!shutdown.signal.aborted || error !== shutdown.signal.reason) throw error;
} finally {
  if (consumer) {
    rmSync(consumer, { recursive: true, force: true });
    process.stdout.write(`removed consumer: ${consumer}\n`);
  }
}
