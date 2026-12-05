/** Two paired keys where respelling keeps an initial multisyllable /aɪ/. */
import assert from "node:assert/strict";
import "../../../../src/core/engines/sound-first.ts";
import { createGenerator, englishConfig } from "../../../../src/index.ts";

const config = { ...englishConfig, rootEngine: "sound-first" };
const current = createGenerator(config);
const respell = createGenerator({ ...config, experimentalWrittenTargeting: "respell" });
const cases = [
  { profile: "lexicon-bare", mode: "lexicon", morphology: false, seed: 2380207674, draw: 147, key: "afacae7034c7f07a" },
  { profile: "text-default", mode: "text", morphology: true, seed: 4167471042, draw: 3, key: "379e2efbed03b3a8" }
];

function replay(g, item) {
  const samples = [item.key.slice(0, 8), item.key.slice(8)].map(part => parseInt(part, 16) / 2 ** 32);
  let used = 0;
  const w = g.generateWord({ mode: item.mode, morphology: item.morphology, rand: () => samples[used++], trace: true });
  assert.equal(used, 2);
  assert.equal(w.trace.random.key, item.key);
  return w;
}

const output = cases.map(item => {
  const left = replay(current, item), right = replay(respell, item);
  const trace = right.trace.writtenTargeting;
  const attempt = trace.attempts[right.trace.selection.selectedAttempt];
  assert.notEqual(left.lexical.root[0].nucleus[0].sound, "aɪ");
  assert.equal(right.lexical.root[0].nucleus[0].sound, "aɪ");
  assert.ok(trace.selectedSpelling > 0);
  const summarize = word => ({
    spelling: word.written.clean, ipa: word.pronunciation, selectedAttempt: word.trace.selection.selectedAttempt,
    attemptsExecuted: word.trace.selection.attemptsExecuted, selectedScore: word.trace.selection.selected.score,
  });
  return {
    ...item, control: summarize(left), respell: summarize(right), selectedSpelling: trace.selectedSpelling,
    sameRootCandidates: attempt.candidates.map(x=>({index:x.index, written:x.written, score:x.score, acceptedBy:x.acceptedBy})),
    selectedRoot: attempt.root, resolvedAffixes: attempt.affixes,
  };
});
console.log(JSON.stringify(output,null,2));
