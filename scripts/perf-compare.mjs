#!/usr/bin/env node
/**
 * Paired performance gate: times another checkout and this one in turn on the same machine, and fails when this one
 * is slower by more than 5%. With --warn-only it warns instead.
 *
 *   npm run perf:compare -- --base <other-checkout> [--warn-only]
 *
 * A fixed words/sec floor cannot work on shared CI runners: the same commit measures anywhere from ~2,600 to ~7,700
 * words/sec depending on which host the job lands on. Pairing cancels the host out. Rounds alternate the order, so
 * drift within the job (thermal, noisy neighbours) hits both sides equally, and the gate uses the median of the
 * rounds' ratios, which one disturbed round cannot move.
 *
 * Calibration on ubuntu-latest (10 runs of one commit against itself): median ratios 0.986-1.015. Injected slowdowns
 * of 5/10/20% measured +3-4%, +9% and +16%. The 5% limit sits at roughly 5 standard deviations of the A/A noise.
 *
 * The other checkout can reuse this one's node_modules (symlink it).
 */
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const ROUNDS = 10;
const MAX_RATIO = 1.05;

const { values } = parseArgs({
  options: { base: { type: "string" }, "warn-only": { type: "boolean", default: false } },
});
const { base: other, "warn-only": warnOnly } = values;
if (!other) throw new Error("--base <other-checkout> is required.");

/** Milliseconds that the generator in `checkout` takes for the same words. */
function sample(checkout) {
  const args = ["--import", "tsx", join(import.meta.dirname, "perf-sample.ts"), checkout];
  return Number(execFileSync(process.execPath, args, { encoding: "utf8" }));
}

const ratios = Array.from({ length: ROUNDS }, (_, round) => {
  const order = [["base", other], ["head", "."]];
  if (round % 2) order.reverse();
  const times = Object.fromEntries(order.map(([side, checkout]) => [side, sample(checkout)]));
  const ratio = times.head / times.base;
  const [base, head] = [times.base.toFixed(0), times.head.toFixed(0)];
  console.log(`round ${round + 1}: base ${base} ms, head ${head} ms, head/base ${ratio.toFixed(3)}`);
  return ratio;
}).sort((a, b) => a - b);

const median = (ratios[ROUNDS / 2 - 1] + ratios[ROUNDS / 2]) / 2;
// A failed measurement is not a number, and no comparison with it is true.
const passed = median <= MAX_RATIO;
const verdict = passed ? "pass" : warnOnly ? "WARNING" : "FAIL";
const range = `${ratios[0].toFixed(3)}-${ratios[ROUNDS - 1].toFixed(3)}`;
const summary = `Median head/base time ${median.toFixed(3)} (limit ${MAX_RATIO}), range ${range}: ${verdict}`;
console.log(summary);
// GitHub shows these beside the run.
if (verdict === "WARNING") console.log(`::warning title=Generator performance regression::${summary}`);
const { GITHUB_STEP_SUMMARY } = process.env;
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `### Paired perf gate\n\n${summary}\n`);
process.exitCode = verdict === "FAIL" ? 1 : 0;
