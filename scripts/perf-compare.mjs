#!/usr/bin/env node
/**
 * Paired performance gate: times a base checkout and a head checkout back to
 * back on the same machine and reports when head is slower by more than a
 * relative threshold. Use --warn-only to make a measured regression advisory.
 *
 * A fixed words/sec floor cannot work on shared CI runners: the same commit
 * measures anywhere from ~2,600 to ~7,700 words/sec depending on which host
 * the job lands on. Pairing cancels the host out. Rounds alternate the order
 * (base-head, head-base, ...) so drift within the job (thermal, noisy
 * neighbours) hits both sides equally, and the gate uses the median of the
 * per-round head/base ratios, which one disturbed round cannot move.
 *
 * Calibration on ubuntu-latest (10 runs of one commit against itself): median
 * ratios 0.986-1.015. Injected slowdowns of 5/10/20% measured +3-4%, +9% and
 * +16%. The 5% default sits at roughly 5 standard deviations of the A/A noise.
 *
 * Usage:
 *   node scripts/perf-compare.mjs --base <dir> [--head .] [--rounds 10]
 *     [--words 5000] [--passes 3] [--max-slowdown 0.05] [--warn-only]
 *
 * Both directories must be checkouts of this repository with `src/index.ts`.
 * The base checkout can reuse head's node_modules (symlink it).
 */
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = path.dirname(fileURLToPath(import.meta.url));
const sampleScript = path.join(here, "perf-sample.ts");

const { values } = parseArgs({
  options: {
    base: { type: "string" },
    head: { type: "string", default: "." },
    rounds: { type: "string", default: "10" },
    words: { type: "string", default: "5000" },
    passes: { type: "string", default: "3" },
    "max-slowdown": { type: "string", default: "0.05" },
    "warn-only": { type: "boolean", default: false },
  },
});

if (!values.base) {
  console.error("perf-compare: --base <dir> is required");
  process.exit(2);
}

const rounds = Number(values.rounds);
const maxSlowdown = Number(values["max-slowdown"]);
// A NaN median or limit would compare false and pass, so reject bad numbers up front.
const positiveInt = (name) => Number.isSafeInteger(Number(values[name])) && Number(values[name]) > 0;
if (!["rounds", "words", "passes"].every(positiveInt) || !(Number.isFinite(maxSlowdown) && maxSlowdown >= 0)) {
  console.error("perf-compare: --rounds, --words and --passes must be positive integers; --max-slowdown a number >= 0");
  process.exit(2);
}

function sample(dir) {
  const out = execFileSync(
    process.execPath,
    ["--import", "tsx", sampleScript, dir, values.words, values.passes],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  const result = JSON.parse(out.trim().split("\n").at(-1));
  if (!Number.isFinite(result?.ms) || result.ms <= 0 || !Number.isSafeInteger(result.words) || result.words <= 0) {
    throw new Error(`Invalid performance sample from ${dir}: ${JSON.stringify(result)}`);
  }
  return result;
}

function median(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const wordsPerSec = ({ ms, words }) => Math.round((words / ms) * 1000);

const ratios = [];
console.log(`round  order      base w/s   head w/s   head/base time`);
for (let round = 0; round < rounds; round++) {
  const baseFirst = round % 2 === 0;
  const first = sample(baseFirst ? values.base : values.head);
  const second = sample(baseFirst ? values.head : values.base);
  const base = baseFirst ? first : second;
  const head = baseFirst ? second : first;
  const ratio = head.ms / base.ms;
  ratios.push(ratio);
  console.log(
    `${String(round + 1).padStart(5)}  ${baseFirst ? "base-head" : "head-base"}  ` +
      `${String(wordsPerSec(base)).padStart(8)}   ${String(wordsPerSec(head)).padStart(8)}   ${ratio.toFixed(3)}`,
  );
}

const med = median(ratios);
const slowdown = med - 1;
const regressed = slowdown > maxSlowdown;
const regressionVerdict = values["warn-only"] ? "WARNING" : "FAIL";
const verdict = regressed ? regressionVerdict : "pass";
console.log(
  `\nmedian head/base time ${med.toFixed(3)} (${slowdown >= 0 ? "+" : ""}${(slowdown * 100).toFixed(1)}%), ` +
    `range ${Math.min(...ratios).toFixed(3)}-${Math.max(...ratios).toFixed(3)}; ` +
    `limit +${(maxSlowdown * 100).toFixed(0)}% -> ${verdict}`,
);

if (regressed && values["warn-only"] && process.env.GITHUB_ACTIONS === "true") {
  console.log(`::warning title=Generator performance regression::Median generation time increased by ${(slowdown * 100).toFixed(1)}% (limit ${(maxSlowdown * 100).toFixed(1)}%).`);
}

if (process.env.GITHUB_STEP_SUMMARY) {
  const { appendFileSync } = await import("node:fs");
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `### Paired perf gate: ${verdict}\n\nMedian head/base time **${med.toFixed(3)}** ` +
      `(limit ${(1 + maxSlowdown).toFixed(2)}) over ${rounds} alternating rounds; ` +
      `range ${Math.min(...ratios).toFixed(3)}-${Math.max(...ratios).toFixed(3)}.\n`,
  );
}

process.exit(verdict === "FAIL" ? 1 : 0);
