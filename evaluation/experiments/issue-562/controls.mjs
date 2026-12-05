import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(process.argv[2] ?? "./main");
const { createGenerator, createSeededRng, englishConfig, generateWord } = await import(pathToFileURL(resolve(root, "src/index.ts")).href);
const protocol = JSON.parse(readFileSync(resolve(root, "evaluation/quality/protocol.json"), "utf8"));
const withoutSchedule = () => {
  const { letterLengthRelaxedAfter, ...syllableStructure } = englishConfig.syllableStructure;
  return { ...englishConfig, syllableStructure };
};
const lexiconOnly = {
  text: createGenerator(withoutSchedule()),
  lexicon: createGenerator({ ...englishConfig }),
};
const disabled = createGenerator(withoutSchedule());
const digest = createHash("sha256");
const options = { mode: "lexicon", morphology: false, trace: true, syllableCount: 1 };
const preopening = generateWord({ ...options, seed: 957 });
assert.equal(preopening.trace.selection.selectedAttempt, 4);
assert.equal(preopening.trace.selection.acceptedBy, "exact");
assert(preopening.trace.selection.proposedLengths.some(bin => bin.syllables === 1 && bin.letters === 2));
assert.deepEqual(preopening, disabled.generateWord({ ...options, seed: 957 }));
let scheduledProbe;
for (let seed = 1; seed <= 2_000; seed++) {
  const a = generateWord({ ...options, seed });
  if (a.trace.selection.scheduledRelaxedAfter !== 5) continue;
  const b = disabled.generateWord({ ...options, seed });
  if (a.trace.selection.attemptsExecuted >= b.trace.selection.attemptsExecuted) continue;
  assert.deepEqual(lexiconOnly.lexicon.generateWord({ ...options, seed }), a);
  assert.deepEqual(lexiconOnly.text.generateWord({ ...options, mode: "text", seed }), disabled.generateWord({ ...options, mode: "text", seed }));
  assert.deepEqual(a.trace.selection.criteria, b.trace.selection.criteria);
  scheduledProbe = { seed, with: a.trace.selection, without: b.trace.selection, withWord: a.written.clean, withoutWord: b.written.clean };
  break;
}
assert(scheduledProbe);
function fromKey(key) {
  const chunks = key.match(/.{8}/g);
  return () => parseInt(chunks.shift(), 16) / 2 ** 32;
}
const profiles = protocol.profiles.filter(profile => profile.id !== "monosyllables-bare");
const text = profiles.find(profile => profile.id === "text-default");
profiles.push({ ...text, id: "text-bare", options: { ...text.options, morphology: false } });
const checks = [];
for (const profile of profiles) {
  for (const seed of profile.seeds.development) {
    const rand = createSeededRng(seed);
    let observedScheduled = 0;
    for (let index = 0; index < 512; index++) {
      const tracedOptions = { ...profile.options, trace: true, rand };
      const shared = generateWord(tracedOptions);
      const key = shared.trace.random.key;
      const b = disabled.generateWord({ ...tracedOptions, rand: fromKey(key) });
      const c = lexiconOnly[profile.options.mode].generateWord({ ...tracedOptions, rand: fromKey(key) });
      assert.deepEqual(c, profile.options.mode === "lexicon" ? shared : b);
      if (shared.trace.selection.scheduledRelaxedAfter === 5) observedScheduled++;
      else assert.deepEqual(shared, b);
      const { trace, ...surfaceOutput } = shared;
      assert.deepEqual(generateWord({ ...tracedOptions, trace: false, rand: fromKey(key) }), surfaceOutput);
      digest.update(JSON.stringify(c) + "\n");
    }
    checks.push({ profile: profile.id, seed, pairedKeys: 512, observedScheduled });
  }
}
console.log(JSON.stringify({ equivalentControls: checks, combinedEquivalentTraceHash: digest.digest("hex"), preopening: preopening.trace.selection, scheduledProbe }, null, 2));
