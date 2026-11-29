import assert from "node:assert/strict";
import { resolve } from "node:path";
import { createGenerator } from "./engine-preview/src/index.js";
import { withExperimentalRootStress, type AttemptObservation } from "./engine-preview/src/core/experimental-root-stress.js";
import { profiles, targets } from "./engine-preview/evaluation/x2/config.js";
import { jointStrategies, labels } from "./engine-preview/evaluation/x2/joint-strategies.js";

const [, , targetName, profileName, armName, key, variantFit] = process.argv;
assert(targetName === "production" || targetName === "control");
assert(/^[a-f0-9]{16}$/.test(key));
const profile = profiles.find(p => p.id === profileName);
const arm = labels.find(value => value === armName);
assert(profile && arm);
const engine = new URL("./engine-preview/", import.meta.url);
const fit = variantFit ? resolve(variantFit) : new URL("./preview-final-fit.json", import.meta.url).pathname;
process.chdir(engine.pathname);
process.env.X2_RHYTHM_VARIANT = "stable-topup";
process.env.X2_RHYTHM_FIT = "evaluation/x2/fits/stable-topup.json";
const strategies = await jointStrategies(fit);
const attempts: AttemptObservation[] = [];
const generator = createGenerator(withExperimentalRootStress(targets[targetName], {
  stress: strategies[arm],
  observeAttempt: attempt => attempts.push(attempt),
}));
const run = (trace: boolean) => {
  const rolls = [key.slice(0, 8), key.slice(8)].map(hex => Number.parseInt(hex,16) / 2 ** 32);
  const word = generator.generateWord({ ...profile.options, trace, rand: () => {
    const roll = rolls.shift();
    assert(roll !== undefined);
    return roll;
  } });
  assert.equal(rolls.length, 0);
  return word;
};
const word = run(true);
assert.equal(word.trace?.random?.key, key);
assert.equal(attempts.length, word.trace.selection?.attemptsExecuted);
const { trace: _trace, ...rest } = word;
assert.deepEqual(run(false), rest);
console.log(JSON.stringify({ arm, key, targetName, profileName, word, attempts }, null, 2));
