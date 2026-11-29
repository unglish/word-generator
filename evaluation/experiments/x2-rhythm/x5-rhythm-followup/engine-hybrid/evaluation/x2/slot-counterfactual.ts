import assert from "node:assert/strict";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createGenerator, type WordGenerator } from "../../src/index.js";
import type { Word } from "../../src/types.js";
import { withExperimentalRootStress } from "../../src/core/experimental-root-stress.js";
import { withStageDrawHook } from "../../src/core/stage-streams.js";
import { profiles, targets } from "./config.js";
import { strategies } from "./strategies.js";

const [, , audit, fits, output] = process.argv;
assert(audit && fits && output);
assert(!process.env.X2_RHYTHM_VARIANT);
type Witness = { key: string; fold: number; slot: number; word: Word };

function replay(generator: WordGenerator, options: typeof profiles[number]["options"], key: string, selected: number) {
  const draws = [key.slice(0, 8), key.slice(8)].map(hex => Number.parseInt(hex, 16) / 2 ** 32);
  const surfaceRolls: number[] = [];
  const word = withStageDrawHook(({ stage, attempt }, roll) => {
    if (stage === "render_pronunciation" && attempt === selected) surfaceRolls.push(roll);
    return roll;
  }, () => generator.generateWord({ ...options, trace: true, rand: () => {
    const roll = draws.shift();
    assert(roll !== undefined);
    return roll;
  } }));
  assert.equal(draws.length, 0);
  assert.equal(word.trace?.random?.key, key);
  return { word, surfaceRolls };
}

const results = [];
for (const name of (await readdir(audit)).filter(n => /^lexicon-.+\.json$/.test(n)).sort()) {
  const input: { witnesses: Record<string, Witness> } = JSON.parse(await readFile(join(audit, name), "utf8"));
  for (const [label, witness] of Object.entries(input.witnesses)) {
    if (!label.endsWith("/returned-contextual-inert")) continue;
    const profile = profiles.find(p => label.startsWith(p.id));
    assert(profile && witness.word.trace?.selection);
    const selected = witness.word.trace.selection.selectedAttempt;
    const { P } = await strategies(fits, witness.fold);
    assert(P.kind === "early");
    const baseline = createGenerator(withExperimentalRootStress(targets.production, { stress: P }));
    let attempt = 0;
    const changed = createGenerator(withExperimentalRootStress(targets.production, {
      stress: { ...P, rhythm: { phase: "after-alternation", place: ({ syllables }) => {
        const retained = syllables.flatMap((s, i) => s.stress === "ˌ" ? [i] : []);
        if (attempt++ !== selected) return retained;
        assert(!syllables[witness.slot].stress && !retained.length);
        return [witness.slot];
      } } },
    }));
    const prior = replay(baseline, profile.options, witness.key, selected);
    assert.equal(JSON.stringify(prior.word), JSON.stringify(witness.word));
    const candidate = replay(changed, profile.options, witness.key, selected);
    assert(candidate.word.lexical && candidate.word.trace?.selection && prior.word.lexical);
    const vowels = (word: Word) => word.syllables.map(s => s.nucleus.map(v => v.sound));
    const start = candidate.word.lexical.rootSyllableStart;
    results.push({
      label, key: witness.key, fold: witness.fold, slot: witness.slot, selected,
      survives: candidate.word.trace.selection.selectedAttempt === selected
        && candidate.word.syllables[start + witness.slot].stress === "ˌ"
        && candidate.word.lexical.root[witness.slot].stress === "ˌ",
      winnerChanged: candidate.word.trace.selection.selectedAttempt !== selected,
      spellingChanged: candidate.word.written.clean !== prior.word.written.clean,
      surfaceVowelsChanged: JSON.stringify(vowels(candidate.word)) !== JSON.stringify(vowels(prior.word)),
      prior, candidate,
    });
  }
  console.log("completed slot replay", name);
}
await writeFile(output, JSON.stringify(results) + "\n");
