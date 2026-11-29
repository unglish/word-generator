import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { performance } from "node:perf_hooks";
import { createGenerator, createSeededRng } from "../../src/index.js";
import { withExperimentalRootStress } from "../../src/core/experimental-root-stress.js";
import { arms, profiles, protocol, targets, type Arm } from "./config.js";
import { returnedStrategy } from "./rhythm.js";
import { strategies, type Trial } from "./strategies.js";

const [, , fits, out, cohort = "development", trial = "preset", trialArm, finalist] = process.argv;
assert(fits && out);
assert(cohort === "development" || cohort === "validation");
function parseTrial(value: string): Trial {
  if (value === "preset" || value === "length-only" || value === "support32" || value === "secondary-min3" || value === "closed-only") return value;
  throw new Error("Unknown trial");
}
const candidate = arms.find(a => a === trialArm);
const order: readonly Arm[] = finalist ? ["A", arms.find(a => a === finalist)!] : arms;
assert(order.every(Boolean));
const rows = [];
for (const [cell, config] of Object.entries(targets)) {
  for (const profile of profiles) {
    for (const [round, seed] of profile.seeds[cohort].slice(0, 5).entries()) {
      const variants = await strategies(fits, cohort === "validation" ? 5 : round, parseTrial(trial), candidate);
      const place = await returnedStrategy(cohort === "validation" ? 5 : round);
      const generators = order.map(arm => createGenerator(withExperimentalRootStress(config, { stress: variants[arm], placeReturnedSecondary: arm === "C" ? place : undefined })));
      for (const generator of generators) {
        const rand = createSeededRng(seed ^ 0xfa7e490d);
        for (let warm = 0; warm < 1000; warm++) generator.generateWord({ ...profile.options, rand });
      }
      for (let position = 0; position < order.length; position++) {
        const i = (position + round) % order.length;
        const rand = createSeededRng(seed);
        const options = { ...profile.options, rand };
        let checksum = 0;
        const start = performance.now();
        for (let draw = 0; draw < protocol.wordsPerReplicate; draw++) {
          checksum += generators[i].generateWord(options).written.clean.length;
        }
        const ms = performance.now() - start;
        rows.push({ cell, profile: profile.id, round, seed, arm: order[i], position,
          n: protocol.wordsPerReplicate, wordsPerSecond: protocol.wordsPerReplicate * 1000 / ms, ms, checksum });
      }
      console.log("timed", cell, profile.id, round);
    }
  }
}
await writeFile(out, JSON.stringify(rows, null, 2) + "\n");
