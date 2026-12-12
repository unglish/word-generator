import { writeFileSync } from "node:fs";
import { createSeededRng } from "../../../src/index.ts";
import { arms, generators } from "./arms.mjs";

function record(word) {
  const { random, selection, stages, graphemeSelections, structural, repairs, morphology } = word.trace;
  return {
    spelling: word.written.clean,
    pronunciation: word.pronunciation,
    random,
    selection,
    stages: stages.filter((stage) =>
      ["engineDraws", "generateSyllables", "assignStress", "repairStressedNuclei"].includes(stage.name),
    ),
    lexical: word.lexical.root.map((s) => ({
      stress: s.stress,
      phones: [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound),
    })),
    graphemes: graphemeSelections.map((g) => [g.phoneme, g.selected]),
    structural,
    repairs,
    morphology,
  };
}
const examples = [];
for (const seed of [2604056, 2604006, 2604250, 2604199, 2604076, 2605164]) {
  examples.push({ seed, word: record(generators[0].generateWord({ trace: true, seed })) });
}
for (const [seed, index, morphology] of [
  [2380207674, 0, false],
  [69212153, 148, true],
]) {
  const row = { seed, index, morphology };
  for (const policy of ["current", "moderate"]) {
    const rand = createSeededRng(seed);
    for (let i = 0; i < index * 2; i++) rand();
    row[policy] = record(generators[arms.indexOf(policy)].generateWord({ rand, trace: true, morphology }));
  }
  examples.push(row);
}
writeFileSync("examples.json", JSON.stringify(examples, null, 2) + "\n");
