import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createGenerator, createSeededRng } from "./engine/src/index.js";
import { createGenerator as createLate } from "./engine-late/src/index.js";
import { createGenerator as createWider } from "./engine-wider/src/index.js";
import { createGenerator as createPreview } from "./engine-preview/src/index.js";
import { createGenerator as createVowels } from "./engine-vowels/src/index.js";
import { withExperimentalRootStress } from "./engine/src/core/experimental-root-stress.js";
import { withExperimentalRootStress as withLate } from "./engine-late/src/core/experimental-root-stress.js";
import { withExperimentalRootStress as withWider } from "./engine-wider/src/core/experimental-root-stress.js";
import { withExperimentalRootStress as withPreview } from "./engine-preview/src/core/experimental-root-stress.js";
import { withExperimentalRootStress as withVowels } from "./engine-vowels/src/core/experimental-root-stress.js";
import { jointStrategies as earlyStrategies } from "./engine/evaluation/x2/joint-strategies.js";
import { jointStrategies as lateStrategies } from "./engine-late/evaluation/x2/joint-strategies.js";
import { jointStrategies as widerStrategies } from "./engine-wider/evaluation/x2/joint-strategies.js";
import { jointStrategies as previewStrategies } from "./engine-preview/evaluation/x2/joint-strategies.js";
import { jointStrategies as vowelStrategies } from "./engine-vowels/evaluation/x2/joint-strategies.js";
import { targets, profiles } from "./engine/evaluation/x2/config.js";
import { targets as lateTargets } from "./engine-late/evaluation/x2/config.js";
import { targets as widerTargets } from "./engine-wider/evaluation/x2/config.js";
import { targets as previewTargets } from "./engine-preview/evaluation/x2/config.js";
import { targets as vowelTargets } from "./engine-vowels/evaluation/x2/config.js";
import type { Word } from "./engine/src/types.js";

const [, , round, destination] = process.argv;
const block = Number(round);
assert(destination && Number.isInteger(block) && block >= 0 && block < 5);
const out = resolve(destination);
const root = new URL("./", import.meta.url).pathname;
const seeds: Record<string, number[]> = JSON.parse(await readFile(root + "development-seeds.json","utf8"));
process.env.X2_RHYTHM_VARIANT = "stable-topup";
process.env.X2_RHYTHM_FIT = "evaluation/x2/fits/stable-topup.json";
process.chdir(root+"engine");
const early = await earlyStrategies(root+"contour-fit.json");
process.chdir(root+"engine-late");
const late = await lateStrategies(root+"late-fit.json");
process.chdir(root+"engine-vowels");
const vowels = await vowelStrategies(root+"vowel-fit.json");
process.chdir(root+"engine-preview");
const preview = await previewStrategies(root+"preview-final-fit.json");
process.chdir(root+"engine-wider");
const wider = await widerStrategies(root+"wider-final-fit.json");

function mix(hash: number, word: Word) {
  const notation = word.written.clean + "/" + word.pronunciation;
  for (let i = 0; i < notation.length; i++) hash = Math.imul(hash ^ notation.charCodeAt(i), 16777619);
  return Math.imul(hash ^ 255, 16777619);
}
const rows = [];
let profileIndex = 0;
for (const target of ["production", "control"] as const) {
  const order = [
    ...(["A","B","C","J","E"] as const).map(arm =>
      ({ arm, generator: createGenerator(withExperimentalRootStress(targets[target],{stress:early[arm]})) })),
    { arm:"L", generator:createLate(withLate(lateTargets[target],{stress:late.L})) },
    { arm:"O", generator:createWider(withWider(widerTargets[target],{stress:wider.O})) },
    { arm:"N", generator:createPreview(withPreview(previewTargets[target],{stress:preview.N})) },
    { arm:"M", generator:createVowels(withVowels(vowelTargets[target],{stress:vowels.M})) },
  ];
  for (const profile of profiles) {
    const seed = seeds[profile.id][block];
    for (const { generator } of order) {
      const warm = { ...profile.options, rand: createSeededRng(seed ^ 0xfa7e490d) };
      for (let i = 0; i < 1000; i++) generator.generateWord(warm);
    }
    for (let position = 0; position < order.length; position++) {
      const { arm, generator } = order[(position + block + profileIndex * 2) % order.length];
      const options = { ...profile.options, rand: createSeededRng(seed) };
      let checksum = 2166136261;
      const cpu = process.cpuUsage();
      const start = performance.now();
      for (let i = 0; i < 10000; i++) checksum = mix(checksum, generator.generateWord(options));
      const duration = performance.now() - start;
      const used = process.cpuUsage(cpu);
      rows.push({ cpuMs:(used.user+used.system)/1000, wallMs:duration, target, profile: profile.id, block, seed, arm, position, checksum, wps: 10000 * 1000 / duration });
    }
    profileIndex++;
    console.log("timed",target,profile.id,block);
  }
}
await writeFile(out,JSON.stringify(rows)+"\n",{flag:"wx"});
