#!/usr/bin/env node
/**
 * Uses the package as somebody who installs it: builds and packs it, installs the tarball in an empty folder, and
 * imports it by name with plain Node, from TypeScript, and from an esbuild and a Vite bundle.
 * Also checks what the tarball contains and which packages its files import.
 *
 *   npm run smoke:package-engines
 *   npm run smoke:package-engines -- trace morphology   (features of .cursor/skills/verify-word-generator/drive.mjs)
 *   NODE_BIN=/path/to/node24 npm run smoke:package-engines
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { build as esbuild } from "esbuild"; // Vite brings it.
import ts from "typescript";
import { build as vite } from "vite";

const root = resolve(import.meta.dirname, "..");
const node = process.env.NODE_BIN || process.execPath;
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const run = (command, args, options) =>
  execFileSync(command, args, { cwd: root, encoding: "utf8", stdio: "inherit", ...options });

/**
 * A bundler leaves out a file that is imported only for what it does when it loads, unless "sideEffects" in
 * package.json lists it. esbuild names each one. The list also applies when Vite bundles src and the demo.
 */
async function checkSideEffects() {
  const entries = [
    "dist/index.js", "dist/config/british-english.js", "dist/parallel.js",
    "src/index.ts", "demo/vocal/main.ts", "demo/review/main.ts",
  ];
  const exports = entries.map((file, i) => `export * as entry${i} from "./${file}";`);
  const { warnings } = await esbuild({
    stdin: { contents: `${exports.join("\n")}\nimport "./dist/parallel-worker.js";`, resolveDir: root },
    bundle: true, format: "esm", platform: "node", external: ["*url"], write: false, logLevel: "silent",
  });
  const dropped = warnings.filter(({ id }) => id === "ignored-bare-import").map(({ text }) => text);
  assert.deepEqual(dropped, [], "Add these files to \"sideEffects\" in package.json");
  // Bun ignores a list with a wildcard.
  assert.doesNotMatch(packageJson.sideEffects.join(), /\*/, "Name every file in \"sideEffects\"");
}

/** Packs the package into `folder` and checks the files in it. Returns the path of the tarball. */
function pack(folder) {
  const packed = run("npm", ["pack", "--json", "--pack-destination", folder], { stdio: ["ignore", "pipe", "inherit"] });
  const [{ filename, integrity, files }] = JSON.parse(packed);
  console.log(`packed: ${filename} ${integrity}`);
  const paths = files.map(({ path }) => path);
  // The dictionary tables in dist are built from sources whose licences must travel with them.
  // npm adds package.json, README.md and LICENSE to every tarball.
  assert.deepEqual(paths.filter((path) => !path.startsWith("dist/")).sort(), [
    "LICENSE", "README.md",
    "data/british/BRITFONE-LICENSE.txt", "data/british/VARCON-LICENSE.txt",
    "data/cmu/ordinary/CMUDICT-LICENSE.txt", "data/cmu/ordinary/SCOWL-LICENSE.txt",
    "package.json",
  ]);
  // Everyone who installs the package downloads its dependencies, so they must be exactly what dist imports.
  const imported = paths.filter((path) => /\.(js|d\.ts)$/.test(path))
    .flatMap((path) => ts.preProcessFile(readFileSync(join(root, path), "utf8"), true, true).importedFiles)
    .map(({ fileName }) => fileName)
    .filter((name) => !name.startsWith(".") && !isBuiltin(name))
    .map((name) => /^(@[^/]+\/)?[^/]+/.exec(name)[0]);
  const dependencies = Object.keys(packageJson.dependencies ?? {});
  assert.deepEqual([...new Set(imported)].sort(), dependencies.sort(), "\"dependencies\" must list what dist imports");
  return join(folder, filename);
}

/** Compiles the examples and fixtures as a strict TypeScript project would, and runs them. */
function checkTypeScript(consumer) {
  const fixtures = ["packed-root-repairs", "packed-word-types", "packed-portability", "packed-harmony"];
  const sources = [...fixtures.map((name) => `scripts/fixtures/${name}.mts`), "examples/tamiku.mts", "examples/tyvela.mts"];
  for (const file of sources) copyFileSync(join(root, file), join(consumer, basename(file)));
  const tsc = join(root, "node_modules/typescript/bin/tsc");
  const options = ["--strict", "--module", "NodeNext", "--target", "ESNext"];
  run(node, [tsc, ...options, ...sources.map((file) => basename(file))], { cwd: consumer });
  for (const name of fixtures) run(node, [`${name}.mjs`], { cwd: consumer });
}

/** A standalone language loads the core without any English. Looks at all it imports, before a bundler trims that. */
async function checkStandaloneLanguage(consumer) {
  const { metafile } = await esbuild({
    absWorkingDir: consumer, entryPoints: ["tamiku.mjs"], bundle: true, metafile: true,
    format: "esm", platform: "node", treeShaking: false, write: false,
  });
  const dist = "node_modules/@unglish/word-generator/dist/";
  const loaded = Object.keys(metafile.inputs).map((path) => path.replace(dist, ""));
  const allowed =
    /^(tamiku\.mjs|core\/.+|utils\/.+|types\.js|config\/(builtin-ids|copy-settings|language|optional-setting)\.js)$/;
  assert.ok(loaded.includes("core/index.js"), "Tamiku did not load the installed core");
  assert.deepEqual(loaded.filter((path) => !allowed.test(path)), [], "Tamiku loads more than the core");
}

/** Bundled, the package makes the same words, and a helper alone stays small. */
async function checkBundles(consumer) {
  // The pool starts its workers from a file next to its own, so it stays outside the bundle.
  const external = ["@unglish/word-generator/parallel"];
  const bundlers = {
    esbuild: (entry, outdir) => esbuild({
      entryPoints: [entry], outdir, bundle: true, minify: true, format: "esm", platform: "node", external,
    }),
    Vite: (entry, outDir) => vite({
      root: consumer, configFile: false, logLevel: "error",
      build: {
        outDir, emptyOutDir: false, lib: { entry: [entry], formats: ["es"] },
        rollupOptions: { external: [/^node:/, ...external] },
      },
    }),
  };
  const helper = join(consumer, "helper.mjs");
  writeFileSync(helper, "export { createSeededRng } from \"@unglish/word-generator\";\n");
  for (const [name, bundle] of Object.entries(bundlers)) {
    console.log(`running the consumer from a bundle made by ${name}`);
    const out = join(consumer, name);
    await bundle(join(consumer, "packed-engines.mjs"), out);
    run(node, [join(out, "packed-engines.js")], { cwd: consumer });
    await bundle(helper, out);
    const { size } = statSync(join(out, "helper.js"));
    assert.ok(size < 1000, `${name} makes ${size} bytes of createSeededRng alone. It should leave the engine out.`);
  }
}

// Outside the repository, so that the package cannot find the repository's own node_modules.
const consumer = mkdtempSync(join(tmpdir(), "unglish-engine-smoke-"));
try {
  console.log(`consumer: ${consumer}`);
  run(node, ["-v"]);
  run("npm", ["run", "build"]);
  await checkSideEffects();
  const tarball = pack(consumer);
  writeFileSync(join(consumer, "package.json"), JSON.stringify({ type: "module", private: true }));
  run("npm", ["install", tarball], { cwd: consumer });
  for (const file of [
    ".cursor/skills/verify-word-generator/drive.mjs", "scripts/fixtures/packed-engines.mjs",
    "src/core/golden-output.joint-rime-onset.json", "src/core/golden-output.british-english.json",
  ]) copyFileSync(join(root, file), join(consumer, basename(file)));
  for (const feature of process.argv.slice(2)) run(node, ["drive.mjs", feature], { cwd: consumer });

  run(node, ["packed-engines.mjs"], { cwd: consumer });
  // Node would otherwise hand this option on to the pool's workers, which start from a file.
  const env = { ...process.env, NODE_OPTIONS: "--input-type=module" };
  run(node, ["-e", readFileSync(join(consumer, "packed-engines.mjs"), "utf8")], { cwd: consumer, env });
  checkTypeScript(consumer);
  await checkStandaloneLanguage(consumer);
  await checkBundles(consumer);
  console.log("package smoke OK");
} finally {
  rmSync(consumer, { recursive: true, force: true });
  console.log(`removed consumer: ${consumer}`);
}
