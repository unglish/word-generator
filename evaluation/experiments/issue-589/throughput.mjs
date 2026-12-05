import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { performance } from 'node:perf_hooks';
import '../../../src/core/engines/sound-first.ts';
import { createGenerator, createSeededRng, englishConfig } from '../../../src/index.ts';

const protocol = JSON.parse(readFileSync(new URL('../../quality/protocol.json', import.meta.url)));
const text = protocol.profiles.find(profile => profile.id === 'text-default');
const profiles = [...protocol.profiles.filter(profile => profile.id !== 'monosyllables-bare'),
  { ...text, id: 'text-bare', options: { mode: 'text', morphology: false } }];
const config = { ...englishConfig, rootEngine: 'sound-first' };
const engines = {
  control: createGenerator(config),
  noTarget: createGenerator({ ...config, experimentalWrittenTargeting: 'off' }),
  respell: createGenerator({ ...config, experimentalWrittenTargeting: 'respell' }),
};
const orders = [
  ['control', 'noTarget', 'respell'], ['respell', 'control', 'noTarget'], ['noTarget', 'respell', 'control'],
  ['control', 'respell', 'noTarget'], ['noTarget', 'control', 'respell'], ['respell', 'noTarget', 'control'],
];
const draws = Number(process.argv[2] ?? 1500);
assert(Number.isSafeInteger(draws) && draws > 0);

function run(arm, profile, seed, count) {
  const engine = engines[arm];
  const options = { ...profile.options, rand: createSeededRng(seed) };
  let totalLetters = 0;
  const start = performance.now();
  for (let i = 0; i < count; i++) totalLetters += engine.generateWord(options).written.clean.length;
  const ms = performance.now() - start;
  return { arm, ms, wordsPerSecond: 1000 * count / ms, totalLetters };
}

function median(values) {
  const sorted = values.toSorted((a, b) => a - b);
  return (sorted[2] + sorted[3]) / 2;
}

for (const profile of profiles) {
  for (const arm of Object.keys(engines)) run(arm, profile, profile.seeds.development[0], 250);
}
const blocks = [];
for (const [index, order] of orders.entries()) {
  for (let offset = 0; offset < profiles.length; offset++) {
    const profile = profiles[(index + offset) % profiles.length];
    const seed = profile.seeds.development[index % profile.seeds.development.length];
    const runs = order.map(arm => run(arm, profile, seed, draws));
    blocks.push({ profile: profile.id, seed, runs });
  }
}
const summary = Object.fromEntries(profiles.map(({ id }) => {
  const rows = blocks.filter(block => block.profile === id);
  const rate = (row, arm) => row.runs.find(run => run.arm === arm).wordsPerSecond;
  return [id, Object.fromEntries(Object.keys(engines).map(arm => [arm, {
    medianWordsPerSecond: median(rows.map(row => rate(row, arm))),
    medianRatioToControl: median(rows.map(row => rate(row, arm) / rate(row, 'control'))),
  }]))];
}));
console.log(JSON.stringify({ node: process.version, cpu: cpus()[0].model, drawsPerArmPerBlock: draws,
  warmupPerArmPerProfile: 250, summary, blocks }, null, 2));
