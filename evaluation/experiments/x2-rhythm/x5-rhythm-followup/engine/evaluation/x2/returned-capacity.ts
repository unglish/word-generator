import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip, gunzipSync } from "node:zlib";
import {
  inferSyllables, onsetInventories, type Syllabification,
} from "../corpus/syllabified-reference.js";
import { cmuLegacyEnglishAdapter, type MappedPhone } from "../corpus/variety-adapter.js";
import { createGenerator } from "../../src/index.js";
import type { Syllable, Word } from "../../src/types.js";
import { withExperimentalRootStress } from "../../src/core/experimental-root-stress.js";
import { allowsSecondaryStress } from "../../src/core/stress-repair.js";
import { snapshotSyllable } from "../../src/core/trace.js";
import { matchesPhoneme } from "../../src/utils/phonemes.js";
import { targets, profiles } from "./config.js";
import { strategies } from "./strategies.js";

export function sameNucleus(left: Syllable, right: Syllable): boolean {
  return left.nucleus.length === right.nucleus.length
    && left.nucleus.every((vowel, i) => vowel.sound === right.nucleus[i].sound);
}

const config = targets.production;
const reduction = config.pronunciation.vowelReduction;
const rules = new Map(reduction?.rules.map(rule => [rule.source, rule]));
const nucleusRules = config.pronunciation.stress.nucleus;

function ruleStatus(syllable: Syllable, index: number, final: number, rootFinal: number) {
  const result = new Set<string>();
  for (const vowel of syllable.nucleus) {
    const rule = rules.get(vowel.sound);
    if (!reduction?.enabled || !rule) continue;
    const finalProbability = index === final || index === rootFinal ? rule.finalProbability : undefined;
    if (vowel.tense && finalProbability === undefined) continue;
    const positional = index === 0 ? reduction.positionalModifiers?.wordInitial
      : index === final ? reduction.positionalModifiers?.wordFinal : reduction.positionalModifiers?.wordMedial;
    const probability = finalProbability ?? rule.probability * (positional ?? 1);
    const coda = syllable.coda[0];
    const codaMultiplier = coda && rule.codaModifiers?.find(filter => matchesPhoneme(coda, filter))?.multiplier;
    if (Math.round(probability * (codaMultiplier ?? 1)) > 0) result.add("active");
    else if (codaMultiplier === 0) result.add("coda-zero");
    else result.add("position-zero");
  }
  return result.has("active") ? "active" : result.has("coda-zero") ? "coda-zero"
    : result.has("position-zero") ? "position-zero" : "immune";
}

const [, , directory, fits, dictionaryPath, topup, output, foldArg, requestedProfile] = process.argv;
assert(directory && fits && dictionaryPath && topup && output);
assert(!process.env.X2_RHYTHM_VARIANT, "Capacity replay must use original C");
const dict = gunzipSync(await readFile(dictionaryPath)).toString().trimEnd().split("\n")
  .map((line): { phones: MappedPhone[] } => JSON.parse(line));
const inventories = onsetInventories([], dict.map(row => row.phones), () => {
  throw new Error("This audit uses audited-min3");
});
interface Cell { probability: number; weights: [number, number][] }
const weights: Record<string, Record<string, Cell>> = JSON.parse(await readFile(topup, "utf8"));
const cells: Record<string, Record<string, number>> = {};
const witnesses = new Map<string, { key: string; fold: number; slot: number; word: Word }>();
const report = (stratum: string, key: string, amount = 1) => {
  const cell = cells[stratum] ??= {};
  cell[key] = (cell[key] ?? 0) + amount;
};

for (const name of (await readdir(directory)).filter(n => n.startsWith("production-") && n.endsWith(".jsonl.gz")).sort()) {
  const metadata: { fold: number; profile: string; count: number } = JSON.parse(
    await readFile(join(directory, name.replace(".jsonl.gz", ".json")), "utf8"));
  if ((foldArg && Number(foldArg) !== metadata.fold) || (requestedProfile && metadata.profile !== requestedProfile)) continue;
  const profile = profiles.find(p => p.id === metadata.profile);
  assert(profile);
  const { C } = await strategies(fits, metadata.fold);
  const generator = createGenerator(withExperimentalRootStress(config, { stress: C }));
  const input = createReadStream(join(directory, name)).pipe(createGunzip());
  let seen = 0;
  for await (const line of createInterface({ input })) {
    const observation: { key: string; draw: number; arms: { C: { syllables: number; root: unknown; ipa: string; spelling: string; selected: number } } } = JSON.parse(line);
    assert.equal(observation.draw, seen++);
    const archived = observation.arms.C;
    if (archived.syllables < 2 || archived.syllables > 4) continue;
    const key = observation.key;
    assert(/^[\da-f]{16}$/.test(key));
    const draws = [key.slice(0, 8), key.slice(8)].map(hex => Number.parseInt(hex, 16) / 2 ** 32);
    const word = generator.generateWord({ ...profile.options, trace: true, rand: () => {
      const draw = draws.shift();
      assert(draw !== undefined);
      return draw;
    } });
    const { trace, lexical } = word;
    assert(trace?.selection && lexical);
    assert.equal(draws.length, 0);
    assert.equal(trace.random?.key, key);
    assert.equal(trace.selection.selectedAttempt, archived.selected);
    assert.equal(word.written.clean, archived.spelling);
    assert.equal(word.pronunciation, archived.ipa);
    assert.deepEqual(JSON.parse(JSON.stringify(lexical.root.map(snapshotSyllable))), archived.root);
    const n = lexical.root.length;
    const primary = lexical.root.findIndex(s => s.stress === "ˈ");
    const cell = weights[metadata.fold][`${n}/${primary}`];
    assert(cell);
    const phones = cmuLegacyEnglishAdapter.mapGenerated({ syllables: lexical.root });
    const inferred: Syllabification = inferSyllables(phones, "audited-min3", inventories);
    const iLength = inferred.status === "inferred" ? inferred.syllables.length : "unavailable";
    const morphological = trace.summary.morphologyApplied ? "affixed" : "bare";
    const scope = [`${profile.id}/${metadata.fold}/${morphological}/supplied/${n}/${primary}`,
      `${profile.id}/${metadata.fold}/${morphological}/inferred/${iLength}/${primary}`];
    const count = (label: string, amount = 1) => scope.forEach(s => report(s, label, amount));
    count("roots");
    if (lexical.root.some(s => s.stress === "ˌ")) {
      count("retained");
      continue;
    }
    const start = lexical.rootSyllableStart;
    const families = new Set<string>();
    for (const [slot, root] of lexical.root.entries()) {
      if (root.stress || !allowsSecondaryStress(root, nucleusRules)) continue;
      const weight = cell.weights[slot][root.coda.length ? 1 : 0];
      const assembled = lexical.syllables[start + slot];
      const surface = word.syllables[start + slot];
      const stable = root.nucleus.every(v => !rules.has(v.sound));
      const match = !assembled.stress && !surface.stress
        && sameNucleus(root, assembled) && sameNucleus(root, surface);
      const status = ruleStatus(assembled, start + slot, word.syllables.length - 1, start + n - 1);
      count(`slot/${slot}/${root.nucleus.map(v => v.sound).join("+")}/${root.coda[0]?.sound ?? "open"}/${weight ? "weighted" : "zero-weight"}/${status}/${match ? "same-full" : "not-returned-as-full"}`);
      if (!weight) continue;
      const categories = [
        ...(stable ? ["archived"] : []),
        ...(match ? ["returned-full"] : []),
        ...(match && status !== "active" ? ["returned-inert"] : []),
        ...(match && status === "active" ? ["returned-active-survivor"] : []),
        ...(match && status !== "active" && !stable ? ["returned-contextual-inert"] : []),
      ];
      for (const category of categories) {
        count(`${category}/slots`);
        families.add(category);
        const witness = `${profile.id}/${morphological}/${n}/${slot}/${category}`;
        if (!witnesses.has(witness)) witnesses.set(witness, { key, fold: metadata.fold, slot, word });
      }
    }
    for (const category of families) count(`${category}/roots`);
    if (families.has("archived")) count("original-predicted-additions", cell.probability);
  }
  assert.equal(seen, metadata.count);
  console.log("completed capacity replay", name);
}
await writeFile(output, JSON.stringify({ cells, witnesses: Object.fromEntries(witnesses) }, null, 2) + "\n");
