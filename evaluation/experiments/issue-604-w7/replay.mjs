import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import { createSeededRng } from "../../../src/index.ts";
import { generators, arms } from "./arms.mjs";

const rows = JSON.parse(readFileSync("key.json", "utf8"));
for (const [number, record] of rows.entries()) {
  const { profile, seed, index, key, sides } = record;
  const results = [];
  for (const side of sides) {
    const generator = generators[arms.indexOf(side.policy)];
    const rand = createSeededRng(seed);
    for (let i = 0; i < 2 * index; i++) rand();
    const word = generator.generateWord({ rand, morphology: profile === "lexicon-default", trace: true });
    const trace = word.trace;
    assert.equal(trace.random.key, key);
    assert.equal(word.written.clean, side.spelling);
    assert.equal(word.pronunciation, side.ipa);
    assert.equal(trace.selection.selectedAttempt, side.winner);
    assert.equal(trace.selection.attemptsExecuted, side.attempts);
    results.push({
      policy: side.policy,
      word: side.spelling,
      ipa: word.pronunciation,
      selection: trace.selection,
      alternate: trace.writtenTargeting?.selectedSpelling,
      spelling: trace.graphemeSelections.map((g) => [g.phoneme, g.selected]),
      repairs: trace.repairs,
      structural: trace.structural,
      root: trace.stages.find((s) => s.name === "engineDraws")?.after,
      morphology: trace.morphology,
    });
  }
  console.log(JSON.stringify({ number: number + 1, seed, index, key, profile, results }));
}
