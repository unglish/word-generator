/**
 * Records how the root search of many words went, and compares two versions of the generator word for word.
 * docs/rejection-accounting.md explains the report.
 *
 *   npm run audit:rejections -- --out report.json [--generator-root /path/to/another/checkout] [--compare earlier.json]
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual, parseArgs } from "node:util";
import type { SelectionTrace } from "../src/core/trace.js";
import type { Word } from "../src/types.js";
import { isMain } from "./lib/cli.js";

type GeneratorApi = Pick<typeof import("../src/index.js"), "generateWord" | "createSeededRng">;
type Counts = Record<string, number>;

const profiles = [
  {
    id: "lexicon-default",
    options: { morphology: true },
    seeds: [69212153, 101601885, 3921817393, 3948943232, 2089697863],
  },
  {
    id: "lexicon-bare",
    options: { morphology: false },
    seeds: [2380207674, 772709128, 1304238451, 1696751198, 1498885173],
  },
  {
    id: "monosyllables-bare",
    options: { morphology: false, syllableCount: 1 },
    seeds: [462530651, 62358955, 3297327738, 2001884366, 2353354178],
  },
];
const protocol = { id: "rejection-accounting-v3", wordsPerStream: 1000, profiles };

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const sumCounts = (bins: { count: number }[]) => sum(bins.map(({ count }) => count));
const countPhones = ({ syllables }: Word) =>
  sum(syllables.map(({ onset, nucleus, coda }) => onset.length + nucleus.length + coda.length));

function add(counts: Counts, key: string | number, count = 1): void {
  counts[key] = (counts[key] ?? 0) + count;
}

function isAffixed({ trace }: Word): boolean {
  return Boolean(trace?.morphology?.prefix || trace?.morphology?.suffix);
}

/** Spelling rules of earlier versions that add letters after selection has measured the root. */
const LATER_RULES = ["medialOnsetDoubling", "medialClosureSpelling"];

/** The lengths that selection saw, for a word without affixes. */
function rootLengths(word: Word) {
  const edits = word.trace?.baseSpelling?.edits ?? [];
  const added = edits.map(({ rule, before, after }) => LATER_RULES.includes(rule) ? after.length - before.length : 0);
  return {
    syllables: word.syllables.length,
    phonemes: countPhones(word),
    letters: word.written.clean.length - sum(added),
  };
}

export function validateSelection(word: Word, selection: SelectionTrace): void {
  const { attemptsExecuted, selectedAttempt, rejectedAttempts } = selection;
  const accepted = selection.status === "accepted";
  const { syllables, phonemes, letters } = selection.selected;
  const reasons = Object.values(selection.rejectionReasons);
  const consistent = [
    attemptsExecuted >= 1 && attemptsExecuted <= selection.criteria.maxAttempts,
    selectedAttempt >= 0 && selectedAttempt < attemptsExecuted,
    !accepted || selectedAttempt === attemptsExecuted - 1,
    accepted === (selection.acceptedBy !== null),
    rejectedAttempts === attemptsExecuted - Number(accepted),
    word.trace?.attempts === attemptsExecuted - 1,
    sumCounts(selection.proposedLengths) + sumCounts(selection.prunedLengths) === attemptsExecuted,
    // Only a word without affixes has the lengths of its root.
    isAffixed(word) || isDeepStrictEqual({ syllables, phonemes, letters }, rootLengths(word)),
    reasons.every(count => count >= 0 && count <= rejectedAttempts) && sum(reasons) >= rejectedAttempts,
  ];
  if (!consistent.every(Boolean)) throw new Error("Inconsistent selection trace.");
}

interface Stratum {
  words: number;
  attemptsExecuted: number;
  fallbacks: number;
  proposedLengths: Counts;
  selectedLengths: Counts;
}

function collectStream(api: GeneratorApi, { id, options }: typeof profiles[number], seed: number) {
  const rng = api.createSeededRng(seed);
  let rngCalls = 0;
  const rand = () => { rngCalls++; return rng(); };
  const outputHash = createHash("sha256");
  const selectedIndexHash = createHash("sha256");
  const outcomes: Counts = {};
  const rejectionReasons: Counts = {};
  const attemptsExecuted: Counts = {};
  const selectedAttempts: Counts = {};
  const strata: Record<string, Stratum> = {};
  const witnesses: Record<string, { drawIndex: number; word: Word }> = {};
  for (let drawIndex = 0; drawIndex < protocol.wordsPerStream; drawIndex++) {
    const word = api.generateWord({ ...options, rand, trace: true });
    const { trace, ...output } = word;
    const selection = trace?.selection;
    if (!selection) throw new Error("This generator does not trace its root search.");
    validateSelection(word, selection);
    outputHash.update(`${JSON.stringify(output)}\n`);
    selectedIndexHash.update(`${selection.selectedAttempt}\n`);

    const outcome = selection.acceptedBy ?? "fallback";
    witnesses[outcome] ??= { drawIndex, word };
    add(outcomes, outcome);
    add(selectedAttempts, selection.selectedAttempt);
    add(attemptsExecuted, selection.attemptsExecuted);
    for (const [reason, count] of Object.entries(selection.rejectionReasons)) add(rejectionReasons, reason, count);

    const key = `${trace.morphology?.template ?? "bare"}/syllables:${word.syllables.length}`;
    const stratum = strata[key] ??=
      { words: 0, attemptsExecuted: 0, fallbacks: 0, proposedLengths: {}, selectedLengths: {} };
    stratum.words++;
    stratum.attemptsExecuted += selection.attemptsExecuted;
    stratum.fallbacks += Number(outcome === "fallback");
    for (const { syllables, phonemes, letters, count } of selection.proposedLengths) {
      add(stratum.proposedLengths, `${syllables}/${phonemes}/${letters}`, count);
    }
    add(stratum.selectedLengths, `${word.syllables.length}/${countPhones(word)}/${word.written.clean.length}`);
  }
  return {
    profile: id,
    seed,
    /** Two generators that agree on these made the same words from the same random numbers. */
    fingerprint: {
      outputDigest: outputHash.digest("hex"),
      selectedIndexDigest: selectedIndexHash.digest("hex"),
      rngCalls,
      nextRngValue: rng(),
    },
    outcomes, rejectionReasons, attemptsExecuted, selectedAttempts, strata, witnesses,
  };
}

/** A digest of the generator's source files, because a checkout can have changes that no commit names. */
function digestSources(root: string): string {
  const hash = createHash("sha256");
  const files = readdirSync(join(root, "src"), { recursive: true, encoding: "utf8" })
    .filter(path => /\.(ts|js|json)$/.test(path) && !/\.(test|bench)\./.test(path)).sort();
  for (const path of files) hash.update(`${path}\n`).update(readFileSync(join(root, "src", path)));
  return hash.digest("hex");
}

async function main(): Promise<void> {
  const { values } = parseArgs({ options: {
    "generator-root": { type: "string", default: resolve(import.meta.dirname, "..") },
    out: { type: "string" },
    compare: { type: "string" },
  } });
  if (!values.out) throw new Error("--out is required.");
  const root = resolve(values["generator-root"]);
  const api: GeneratorApi = await import(pathToFileURL(join(root, "src/index.ts")).href);
  const streams = profiles.flatMap(profile => profile.seeds.map(seed => {
    console.log(`${profile.id}: ${seed}, ${protocol.wordsPerStream} words`);
    return collectStream(api, profile, seed);
  }));
  /** Reports compare only if these are equal. */
  const method = {
    protocol, node: process.version,
    evaluatorDigest: createHash("sha256").update(readFileSync(import.meta.filename)).digest("hex"),
  };
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const report = { method, generator: { commit, sourceDigest: digestSources(root) }, streams };
  mkdirSync(dirname(resolve(values.out)), { recursive: true });
  writeFileSync(values.out, `${JSON.stringify(report)}\n`, { flag: "wx" });
  console.log(`Saved the root searches of ${streams.length * protocol.wordsPerStream} words: ${values.out}`);

  if (!values.compare) return;
  const baseline: typeof report = JSON.parse(readFileSync(values.compare, "utf8"));
  if (!isDeepStrictEqual(baseline.method, method)) {
    throw new Error("Both reports need the same protocol, evaluator and Node version.");
  }
  const changed = streams.filter((stream, i) => !isDeepStrictEqual(stream.fingerprint, baseline.streams[i].fingerprint));
  console.log(`Output, selected-index, and RNG parity: ${changed.length ? "FAIL" : "PASS"}`);
  for (const { profile, seed } of changed) console.log(`- ${profile}/${seed}`);
  process.exitCode = changed.length ? 1 : 0;
}

if (isMain(import.meta.url)) await main();
