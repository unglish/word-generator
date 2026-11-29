import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { createGunzip } from "node:zlib";
import { createGenerator, type WordGenerator } from "../../src/index.js";
import { withExperimentalRootStress, type ExperimentalStress } from "../../src/core/experimental-root-stress.js";
import type { Word } from "../../src/types.js";
import { arms, profiles, targets, type Arm } from "./config.js";
import { wholeRimeEqual } from "./attempt-audit.js";
import { returnedStrategy } from "./rhythm.js";
import { strategies } from "./strategies.js";

const [, , dir, fits, out, requestedTrial, requestedArm] = process.argv;
assert(dir && fits && out);
const trial = (["preset", "length-only", "support32", "secondary-min3", "closed-only"] as const)
  .find(t => t === (requestedTrial ?? "preset"));
const trialArm = arms.find(a => a === requestedArm && a !== "A");
assert(trial);
type Counts = Record<string, number>;
interface FileMeta {
  cell: keyof typeof targets;
  fold: number;
  cohort: "development" | "validation";
  arms: Record<string, { counts: Counts }>;
}
interface Sample {
  draw: number;
  key: string;
  arms: Record<string, { selected: number; morphology: string; spelling: string; ipa: string }>;
}
interface Tally { slots: number; survived: number }
const result: Record<string, Record<string, { first: Tally; all: Tally; selected: Tally; affixedFirstWordsReplayed: number }>> = {};
for (const name of (await readdir(dir)).filter(n => n.endsWith(".jsonl.gz")).sort()) {
  const id = name.replace(".jsonl.gz", "");
  const meta: FileMeta = JSON.parse(await readFile(join(dir, id + ".json"), "utf8"));
  const armResults: typeof result[string] = {};
  result[id] = armResults;
  for (const [arm, { counts }] of Object.entries(meta.arms)) {
    const bare = (scope: string): Tally => ({
      slots: counts[`${scope}/generatePronunciation/slots`] ?? 0,
      survived: counts[`${scope}/generatePronunciation/survived`] ?? 0,
    });
    const selected = {
      slots: counts["deliveredSurface/overall/slots"],
      survived: counts["deliveredSurface/overall/net/same"],
    };
    const bareAll = bare("all");
    const bareSelected = bare("selected");
    armResults[arm] = {
      first: bare("first"), selected,
      all: { slots: bareAll.slots + selected.slots - bareSelected.slots,
        survived: bareAll.survived + selected.survived - bareSelected.survived },
      affixedFirstWordsReplayed: 0,
    };
  }
  const profile = profiles.find(p => id.includes(p.id));
  assert(profile);
  if (profile.id !== "lexicon-default") continue;
  const config = targets[meta.cell];
  const variants: Record<Arm, ExperimentalStress> = await strategies(fits, meta.cohort === "validation" ? 5 : meta.fold, trial, trialArm);
  const place = await returnedStrategy(meta.cohort === "validation" ? 5 : meta.fold);
  const factories: Map<string, WordGenerator> = new Map(arms.map(arm =>
    [arm, createGenerator(withExperimentalRootStress(config, { stress: variants[arm], placeReturnedSecondary: arm === "C" ? place : undefined }))]));
  const input = createReadStream(join(dir, name)).pipe(createGunzip());
  for await (const line of createInterface({ input })) {
    const { key, arms }: Sample = JSON.parse(line);
    for (const [arm, row] of Object.entries(arms)) {
      if (row.selected !== 0 || row.morphology === "bare") continue;
      const rand = key.match(/.{8}/g)!.map(part => Number.parseInt(part, 16) / 2 ** 32);
      const word: Word = factories.get(arm)!.generateWord({ ...profile.options, trace: true, rand: () => {
        const roll = rand.shift();
        assert(roll !== undefined);
        return roll;
      } });
      assert.equal(rand.length, 0);
      assert.equal(word.trace?.random?.key, key);
      assert.equal(word.trace?.selection?.selectedAttempt, 0);
      assert.equal(word.written.clean, row.spelling);
      assert.equal(word.pronunciation, row.ipa);
      const { trace, lexical } = word;
      assert(trace?.summary.morphologyApplied && lexical);
      const raw = trace.stages.find(stage => stage.name === "rawRootSelection")?.after;
      const surface = trace.stages.find(stage => stage.name === "generatePronunciation")?.after;
      assert(raw && surface);
      const suffix = trace.morphology?.realization?.suffix?.resolved;
      const suffixCoda = suffix?.syllableCount === 0
        ? suffix.syllables?.length
          ? suffix.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda])
          : suffix.phonemes
        : [];
      const output = surface.slice(lexical.rootSyllableStart, lexical.rootSyllableStart + raw.length);
      assert.equal(output.length, raw.length);
      if (suffixCoda.length) {
        const last = output.at(-1)!;
        assert.deepEqual(last.coda.slice(-suffixCoda.length), suffixCoda);
        output[output.length - 1] = { ...last, coda: last.coda.slice(0, -suffixCoda.length) };
      }
      const summary = armResults[arm];
      summary.affixedFirstWordsReplayed++;
      summary.first.slots += raw.length;
      summary.first.survived += raw.filter((s, i) => wholeRimeEqual(s, output[i])).length;
    }
  }
  console.log("surface coverage verified", name);
}
await writeFile(out, JSON.stringify(result, null, 2) + "\n");
