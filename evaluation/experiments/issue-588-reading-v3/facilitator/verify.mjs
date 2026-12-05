import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const source = resolve(process.argv[2] ?? ".");
const importSource = (path) => import(pathToFileURL(resolve(source, path)).href);
const readPacket = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const rows = (sheet) => sheet.split("\n").filter((line) => /^\| \d+ \|/u.test(line))
  .map((row) => row.split("|").slice(1, -1).map((cell) => cell.trim()));

const reading = readPacket("reader/reading-sheet.md");
const pronunciations = readPacket("reader/pronunciations.md");
const keyRows = rows(readPacket("facilitator/engine-key.md"));
const readingRows = rows(reading);
const pronunciationRows = rows(pronunciations);
const v2Keys = new Set(readPacket("facilitator/v2-word-keys.txt").trim().split("\n"));
const protocol = JSON.parse(readFileSync(resolve(source, "evaluation/quality/protocol.json"), "utf8"));
const profile = protocol.profiles.find(({ id }) => id === "lexicon-default");
const sideCounts = new Map(profile.seeds.development.map((seed) => [seed, { A: 0, B: 0 }]));
const displayedKeys = new Set();

assert.equal(keyRows.length, 20);
assert.equal(readingRows.length, 20);
assert.equal(pronunciationRows.length, 20);
assert.doesNotMatch(reading + pronunciations,
  /sound-first|joint-rime-onset|fitted|engine|[0-9a-f]{16}|facilitator/iu,
  "A reader-facing sheet identifies an engine or includes scheduling metadata.");
assert.match(reading, /\]\(pronunciations\.md\)/u);

const { generateWord, createGenerator, createSeededRng, englishConfig } = await importSource("src/index.ts");
await importSource("src/core/engines/sound-first.ts");
const fitted = generateWord;
const soundFirst = createGenerator({ ...englishConfig, rootEngine: "sound-first" }).generateWord;
for (const [index, [number, fittedSide, markedKey, seedCell, drawCell, countCell]] of keyRows.entries()) {
  const key = markedKey.slice(1, -1);
  assert.match(key, /^[0-9a-f]{16}$/u);
  assert(!displayedKeys.has(key) && !v2Keys.has(key), `Reused key ${key}.`);
  displayedKeys.add(key);

  const seed = Number(seedCell);
  const draw = Number(drawCell);
  const count = Number(countCell);
  assert(sideCounts.has(seed), `Seed ${seed} is outside the development schedule.`);
  assert(fittedSide === "A" || fittedSide === "B");
  sideCounts.get(seed)[fittedSide]++;
  assert(Number.isInteger(draw) && draw >= 0 && draw < protocol.wordsPerReplicate);
  assert(Number.isInteger(count) && count >= 3);

  // stage-streams/1 takes two values per scheduled word. Advance the public
  // RNG without generating skipped words, then require the trace key to agree.
  const scheduled = createSeededRng(seed);
  for (let i = 0; i < draw * 2; i++) scheduled();
  const high = scheduled();
  const low = scheduled();
  const replay = (generate) => {
    let calls = 0;
    const rand = () => [high, low][calls++];
    const word = generate({ ...profile.options, rand, trace: true });
    assert.equal(calls, 2);
    assert.deepEqual(word.trace.random, { scheme: "stage-streams/1", key });
    assert.equal(word.lexical.root.length, count);
    return word;
  };
  const fittedWord = replay(fitted);
  const soundFirstWord = replay(soundFirst);
  assert.equal(fittedWord.trace.engine, "joint-rime-onset");
  assert.equal(soundFirstWord.trace.engine, "sound-first");
  assert(soundFirstWord.trace.interludePlan && soundFirstWord.trace.derivedBoundaries);
  assert.notEqual(fittedWord.written.clean, soundFirstWord.written.clean);

  const variants = fittedSide === "A" ? [fittedWord, soundFirstWord] : [soundFirstWord, fittedWord];
  assert.equal(number, String(index + 1));
  assert.deepEqual(readingRows[index], [number, ...variants.map((word) => word.written.clean), "", ""]);
  assert.deepEqual(pronunciationRows[index], [number, ...variants.map((word) => `/${word.pronunciation}/`)]);
}
for (const counts of sideCounts.values()) assert.deepEqual(counts, { A: 2, B: 2 });
console.log("Verified 20 aligned pairs, 40 public traces, 20 fresh keys, and two fitted-A and two fitted-B rows per development stream.");
