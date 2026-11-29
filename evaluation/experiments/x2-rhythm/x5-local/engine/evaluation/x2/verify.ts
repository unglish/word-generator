import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { createGenerator, generateWord, createSeededRng } from "../../src/index.js";
import { withExperimentalRootStress } from "../../src/core/experimental-root-stress.js";
import { rootNucleusRedrawStream, withStageDrawHook, type StreamId } from "../../src/core/stage-streams.js";
import { createGenerator as pristineFactory, englishConfig as pristineEnglish, generateWord as pristineDefault } from "../../../base/src/index.js";
import { profiles, targets } from "./config.js";
import { strategies } from "./strategies.js";

const [, , fits, out] = process.argv;
assert(fits && out);
let defaultParity = 0;
let controlParity = 0;
let traceUntracedParity = 0;
let alignedRolls = 0;
let testedRedraws = 0;
const hash = createHash("sha256");
for (const [cell, config] of Object.entries(targets)) {
  const standard = createGenerator(config);
  const pristine = pristineFactory(cell === "production" ? pristineEnglish : {
    ...pristineEnglish,
    syllableStructure: { ...pristineEnglish.syllableStructure, letterLengthTargets: undefined, letterLengthRelaxedAfter: undefined },
  });
  for (const profile of profiles) {
    for (const [fold, seed] of profile.seeds.development.entries()) {
      const arms = await strategies(fits, fold);
      const rand = createSeededRng(seed);
      const generators = Object.entries(arms).map(([id, stress]) =>
        [id, createGenerator(withExperimentalRootStress(config, { stress }))] as const);
      for (let draw = 0; draw < 1000; draw++) {
        const input = [rand(), rand()];
        const options = (trace: boolean) => {
          let i = 0;
          return { ...profile.options, trace, rand: () => {
            assert(i < input.length);
            return input[i++];
          } };
        };
        const base = cell === "production" ? pristineDefault(options(true)) : pristine.generateWord(options(true));
        const standardWord = cell === "production" ? generateWord(options(true)) : standard.generateWord(options(true));
        assert.equal(JSON.stringify(standardWord), JSON.stringify(base));
        assert.deepEqual(standard.generateWord(options(true)), base);
        if (cell === "production") defaultParity++;
        else controlParity++;
        hash.update(JSON.stringify(standardWord) + "\n");
        if (draw >= 100) continue;
        const stages = new Map<string, Map<string, number[]>>();
        for (const [id, generator] of generators) {
          const rolls = new Map<string, number[]>();
          stages.set(id, rolls);
          const observer = ({ stage, attempt }: StreamId, roll: number) => {
            const key = `${attempt}/${stage}`;
            const history = rolls.get(key) ?? [];
            history.push(roll);
            rolls.set(key, history);
            return roll;
          };
          const { trace, ...observed } = withStageDrawHook(observer, () => generator.generateWord(options(true)));
          assert(trace?.random);
          assert.deepEqual(observed, generator.generateWord(options(false)));
          traceUntracedParity++;
          if (id === "A") {
            const { trace: original, ...plain } = base;
            assert.deepEqual(observed, plain);
            assert.deepEqual({ ...trace, stages: trace.stages.filter(s => s.name !== "rawRootSelection") }, original);
          }
          testedRedraws += trace.repairs.filter(r => r.rule === "x2Eligibility/redrawn").length;
        }
        for (const id of ["C", "D"]) {
          for (const [key, rolls] of stages.get(id)!) {
            if (!key.endsWith("/select_segments")) continue;
            const late = stages.get("B")!.get(key);
            if (!late) continue;
            const common = Math.min(late.length, rolls.length);
            assert.deepEqual(late.slice(0, common), rolls.slice(0, common));
            alignedRolls += common;
          }
        }
      }
    }
  }
}
const key = { hi: 0x12345678, lo: 0x9abcdef0 };
const redraws = [0, 1, 2].flatMap(attempt => [0, 1, 2].map(slot => rootNucleusRedrawStream(key, attempt, slot)()));
assert.equal(new Set(redraws).size, redraws.length);
assert.equal(redraws[4], rootNucleusRedrawStream(key, 1, 1)());
assert(testedRedraws > 0 && alignedRolls > 0);
await writeFile(out, JSON.stringify({
  defaultParity, controlParity, traceUntracedParity, alignedRolls, testedRedraws,
  parityDigest: hash.digest("hex"), redraws,
}, null, 2) + "\n");
