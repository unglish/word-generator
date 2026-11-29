import assert from "node:assert/strict";
import { createGenerator } from "../../src/index.js";
import { withExperimentalRootStress, type AttemptObservation } from "../../src/core/experimental-root-stress.js";
import { arms, profiles, targets } from "./config.js";
import { returnedStrategy } from "./rhythm.js";
import { strategies } from "./strategies.js";

const [, , fits, foldArg, profileId, target, armArg, key] = process.argv;
const fold = Number(foldArg);
const profile = profiles.find(p => p.id === profileId);
const arm = arms.find(a => a === armArg);
assert(fits && Number.isInteger(fold) && fold >= 0 && fold <= 5 && profile && arm);
assert(target === "production" || target === "control");
assert(/^[\da-f]{16}$/.test(key));
const variants = await strategies(fits, fold);
const place = await returnedStrategy(fold);
const attempts: AttemptObservation[] = [];
const generator = createGenerator(withExperimentalRootStress(targets[target], {
  stress: variants[arm], placeReturnedSecondary: arm === "C" ? place : undefined,
  observeAttempt: ({ attempt, plans, trace }) => attempts.push({ attempt, plans, trace }),
}));
const draws = [key.slice(0, 8), key.slice(8)].map(part => Number.parseInt(part, 16) / 2 ** 32);
const word = generator.generateWord({ ...profile.options, trace: true, rand: () => {
  const draw = draws.shift();
  assert(draw !== undefined);
  return draw;
} });
assert.equal(draws.length, 0);
assert.equal(word.trace?.random?.key, key);
console.log(JSON.stringify({ word, attempts }, null, 2));
