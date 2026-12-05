import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const generationCommit = "413d69c3f0764da4ed902553be8bff8316aa3944";
const protocolPath = "evaluation/quality/protocol.json";
const priorKeysDigest = "1dad95ae0f66c8c0147e252c36e3df6da3843761aeb8eda5627cb6f0d4f1026f";
const sampleId = "issue-588-post-merge-reading-v1";
const fittedId = "joint-rime-onset";
const soundFirstId = "sound-first";
const pairsPerStream = 4;
const keyPattern = /^[0-9a-f]{16}$/u;
const packetRoot = fileURLToPath(new URL("..", import.meta.url));
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { check: { type: "boolean" }, preflight: { type: "boolean" } },
});
assert(positionals.length <= 1 && !(values.check && values.preflight),
  "Usage: generate.mjs [SOURCE_CHECKOUT] [--preflight | --check]");
const checkout = resolve(positionals[0] ?? ".");
const git = (...args) => execFileSync("git", ["-C", checkout, ...args], { encoding: "utf8" });
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

// Check the working bytes that the runtime will import, including untracked files.
const treeEntries = git("ls-tree", "-r", "-z", generationCommit, "--",
  "src", protocolPath, "package.json").split("\0").filter(Boolean);
assert(treeEntries.length > 0, "The pinned generator tree is missing.");
const sourceFiles = [];
for (const entry of treeEntries) {
  const [metadata, path] = entry.split("\t");
  const [mode, type, expected] = metadata.split(" ");
  const file = join(checkout, path);
  assert(type === "blob" && (mode === "100644" || mode === "100755") && lstatSync(file).isFile(),
    `Expected a regular tracked file at ${path}.`);
  const bytes = readFileSync(file);
  const actual = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
  assert.equal(actual, expected, `${path} differs from ${generationCommit}.`);
  if (path.startsWith("src/")) sourceFiles.push(path);
}
const srcDirectory = join(checkout, "src");
const filesOnDisk = readdirSync(srcDirectory, { recursive: true, withFileTypes: true })
  .filter((entry) => !entry.isDirectory())
  .map((entry) => relative(checkout, join(entry.parentPath, entry.name)).split("\\").join("/"));
assert.deepEqual(filesOnDisk.sort(), sourceFiles.sort(), "The source file list differs from the pinned tree.");

const priorKeysBytes = readFileSync(join(packetRoot, "facilitator", "v2-word-keys.txt"));
assert.equal(sha256(priorKeysBytes), priorKeysDigest, "The v2 exclusion list changed.");
const priorKeys = new Set(priorKeysBytes.toString("utf8").trim().split("\n"));
assert.equal(priorKeys.size, 20);
assert([...priorKeys].every((key) => keyPattern.test(key)));

const protocol = JSON.parse(readFileSync(join(checkout, protocolPath), "utf8"));
const profile = protocol.profiles.find(({ id }) => id === "lexicon-default");
assert.equal(protocol.id, "linguistic-quality-v1");
assert.equal(protocol.wordsPerReplicate, 10_000);
assert.deepEqual(profile.options, { mode: "lexicon", morphology: true });
const developmentSeeds = profile.seeds.development;
assert.equal(developmentSeeds.length, 5);
assert.equal(new Set(developmentSeeds).size, 5);
console.log(`Pinned source ${generationCommit}, ${sourceFiles.length} source files, ${developmentSeeds.length} development streams, ${priorKeys.size} v2 exclusions.`);
if (values.preflight) process.exit(0);

const fromCheckout = (path) => import(pathToFileURL(join(checkout, path)).href);
const { createGenerator, createSeededRng, englishConfig } = await fromCheckout("src/index.ts");
await fromCheckout("src/core/engines/sound-first.ts");
assert.equal(englishConfig.rootEngine, fittedId);
const fitted = createGenerator({ ...englishConfig, rootEngine: fittedId });
const soundFirst = createGenerator({ ...englishConfig, rootEngine: soundFirstId });

function ranked(pairs, purpose) {
  return pairs.map((pair) => ({
    pair,
    hash: createHash("sha256").update(`${sampleId}\0${purpose}\0${pair.key}`).digest(),
  })).sort((a, b) => Buffer.compare(a.hash, b.hash)).map(({ pair }) => pair);
}

function eligiblePairs(seed) {
  const fittedOptions = { ...profile.options, rand: createSeededRng(seed), trace: true };
  const soundFirstOptions = { ...profile.options, rand: createSeededRng(seed), trace: true };
  const candidates = [];
  for (let draw = 0; draw < protocol.wordsPerReplicate; draw++) {
    const a = fitted.generateWord(fittedOptions);
    const b = soundFirst.generateWord(soundFirstOptions);
    assert.equal(a.trace.engine, fittedId);
    assert.equal(b.trace.engine, soundFirstId);
    const key = a.trace.random.key;
    assert(keyPattern.test(key));
    assert.equal(key, b.trace.random.key, `Different word keys at seed ${seed}, draw ${draw}.`);
    const rootSyllables = a.lexical.root.length;
    if (priorKeys.has(key) || rootSyllables < 3 || b.lexical.root.length !== rootSyllables ||
      a.written.clean === b.written.clean) continue;
    candidates.push({
      seed, draw, key, rootSyllables,
      fitted: { spelling: a.written.clean, ipa: a.pronunciation },
      soundFirst: { spelling: b.written.clean, ipa: b.pronunciation },
    });
  }
  assert(candidates.length >= pairsPerStream, `Too few eligible pairs for seed ${seed}.`);
  console.log(`Development seed ${seed}: ${candidates.length} eligible of ${protocol.wordsPerReplicate} pairs.`);
  return candidates;
}

const selected = developmentSeeds.flatMap((seed) => {
  const sample = ranked(eligiblePairs(seed), "sample").slice(0, pairsPerStream);
  return ranked(sample, "side").map((pair, index) => ({
    ...pair, fittedSide: index < pairsPerStream / 2 ? "A" : "B",
  }));
});
const displayed = ranked(selected, "order");
assert.equal(displayed.length, 20);
assert.equal(new Set(displayed.map(({ key }) => key)).size, 20);
assert.equal(displayed.filter(({ fittedSide }) => fittedSide === "A").length, 10);
assert(displayed.every(({ key }) => !priorKeys.has(key)));

const reading = [
  "# Read these invented words aloud",
  "",
  "Read both words in each pair aloud as you would on first seeing the spellings.",
  "",
  "For **Easier to read**, choose the word you could sound out more readily. For **More English-like**, choose the word that sounded more plausible as a new English word.",
  "",
  "Return two lists of 20 votes each, in pair order. Put **Easier to read** first and **More English-like** second. Use A, B, or T for a tie.",
  "",
  "| Pair | A | B | Easier to read | More English-like |",
  "| ---: | --- | --- | --- | --- |",
];
const pronunciations = [
  "# Intended pronunciations",
  "",
  "Open this sheet after you finish the reading sheet. The pair numbers and A/B positions are the same. If you read IPA, note any words you pronounced differently.",
  "",
  "| Pair | A | B |",
  "| ---: | --- | --- |",
];
const engineKey = [
  "# Engine key",
  "",
  "Open this key after you record the reading responses.",
  "",
  `The fitted English engine is \`${fittedId}\`. The other side uses \`${soundFirstId}\`. Both ran at \`${generationCommit}\`.`,
  "",
  "| Pair | Fitted side | Word key | Development seed | Draw (zero-based) | Root syllables |",
  "| ---: | --- | --- | ---: | ---: | ---: |",
];
for (const [index, pair] of displayed.entries()) {
  const number = index + 1;
  const [a, b] = pair.fittedSide === "A" ? [pair.fitted, pair.soundFirst] : [pair.soundFirst, pair.fitted];
  reading.push(`| ${number} | ${a.spelling} | ${b.spelling} | | |`);
  pronunciations.push(`| ${number} | /${a.ipa}/ | /${b.ipa}/ |`);
  engineKey.push(`| ${number} | ${pair.fittedSide} | \`${pair.key}\` | ${pair.seed} | ${pair.draw} | ${pair.rootSyllables} |`);
}
reading.push("", "[Open the intended pronunciations after you finish](pronunciations.md)");
for (const [path, lines] of [
  ["reader/reading-sheet.md", reading],
  ["reader/pronunciations.md", pronunciations],
  ["facilitator/engine-key.md", engineKey],
]) {
  const file = join(packetRoot, path);
  const content = lines.join("\n") + "\n";
  if (values.check) {
    assert.equal(readFileSync(file, "utf8"), content, `${path} differs from regeneration.`);
  } else {
    writeFileSync(file, content);
  }
  console.log(`${sha256(content)}  ${path}`);
}
