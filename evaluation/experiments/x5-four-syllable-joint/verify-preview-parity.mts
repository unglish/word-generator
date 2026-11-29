import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createGenerator as createBase, englishConfig as baseConfig } from "./base/src/index.js";
import { withExperimentalRootStress as withBaseExperiment } from "./base/src/core/experimental-root-stress.js";
import { createGenerator, createSeededRng, englishConfig } from "./engine-preview/src/index.js";
import { withExperimentalRootStress } from "./engine-preview/src/core/experimental-root-stress.js";
import { strategies as baseStrategies } from "./base/evaluation/x2/strategies.js";
import { jointStrategies } from "./engine-preview/evaluation/x2/joint-strategies.js";

const seedPath = new URL("./development-seeds.json", import.meta.url);
const seeds: unknown = JSON.parse(await readFile(seedPath, "utf8"));
assert(seeds && typeof seeds === "object" && "lexicon-bare" in seeds);
const bare = seeds["lexicon-bare"];
assert(Array.isArray(bare) && typeof bare[0] === "number");
const fit = new URL("./preview-final-fit.json", import.meta.url).pathname;
const baseURL = new URL("./base/", import.meta.url);
const engineURL = new URL("./engine-preview/", import.meta.url);
process.env.X2_RHYTHM_VARIANT = "stable-topup";
process.env.X2_RHYTHM_FIT = "evaluation/x2/fits/stable-topup.json";

process.chdir(baseURL.pathname);
const old = await baseStrategies("evaluation/x2/fits", 5);
process.chdir(engineURL.pathname);
const next = await jointStrategies(fit);
const original = createBase(baseConfig);
const regular = createGenerator(englishConfig);
const baseline = createBase(withBaseExperiment(baseConfig, { stress: old.C }));
const recreated = createGenerator(withExperimentalRootStress(englishConfig, { stress: next.C }));
const joint = createGenerator(withExperimentalRootStress(englishConfig, { stress: next.N }));
const ending = createGenerator(withExperimentalRootStress(englishConfig, { stress: next.E }));

const rng = createSeededRng(bare[0]);
const same = { production: 0, originalStable: 0, jointOutOfScope: 0 };
for (const mode of ["lexicon", "text"] as const) {
  for (const morphology of [false, true]) {
    for (let syllableCount = 0; syllableCount <= 7; syllableCount++) {
      for (let i = 0; i < 25; i++) {
        const rolls = [rng(), rng()];
        const options = () => {
          let draw = 0;
          return { mode, morphology, syllableCount, rand: () => {
            assert(draw < 2);
            return rolls[draw++];
          }, trace: true };
        };
        assert.deepEqual(original.generateWord(options()), regular.generateWord(options()));
        same.production++;
        const word = baseline.generateWord(options());
        assert.deepEqual(word, recreated.generateWord(options()));
        same.originalStable++;
        if (mode === "text" || word.lexical?.root.length !== 4) {
          assert.deepEqual(word, joint.generateWord(options()));
          assert.deepEqual(word, ending.generateWord(options()));
          same.jointOutOfScope++;
        }
      }
    }
  }
}
console.log(JSON.stringify(same, null, 2));
