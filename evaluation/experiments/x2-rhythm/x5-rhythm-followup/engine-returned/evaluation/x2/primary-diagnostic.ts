import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { createGunzip } from "node:zlib";
import { createGenerator, type WordGenerator } from "../../src/index.js";
import type { Word } from "../../src/types.js";
import { withExperimentalRootStress, type SampleStress } from "../../src/core/experimental-root-stress.js";
import { loadSurfaceScorer, projectSurface } from "../quality/uci/reference.js";
import { profiles, targets } from "./config.js";
import { returnedStrategy } from "./rhythm.js";
import { strategies } from "./strategies.js";

const [, , directory, fits, archiveCapacity, output] = process.argv;
assert(directory && fits && archiveCapacity && output);
const input: Record<string, { byPrimaryAndFold: Record<string, { roots: number }> }> =
  JSON.parse(await readFile(archiveCapacity, "utf8"));
const counts = input["lexicon-bare/bare/supplied/4"].byPrimaryAndFold;
const dictionary = [623, 1340, 966, 26];
const targetTotal = 2957;
function adapted(sample: SampleStress, fold: number): SampleStress {
  const primary = [0, 1, 2, 3].map(p => [0, 1, 2, 3, 4].reduce(
    (n, i) => n + (i === fold ? 0 : counts[`${p}/${i}`].roots), 0));
  const total = primary.reduce((n, count) => n + count, 0);
  const excess = Math.max(0, primary[0] - total * dictionary[0] / targetTotal);
  const move = excess / primary[0];
  const need = [1, 2].map(p => Math.max(0, total * dictionary[p] / targetTotal - primary[p]));
  const toSecond = need[0] / (need[0] + need[1]);
  return options => {
    const template = sample(options);
    if (template?.length !== 4 || template[0] !== "ˈ" || options.rand() >= move) return template;
    const to = options.rand() < toSecond ? 1 : 2;
    return template.map((mark, i) => i === to ? "ˈ" : i === 0 ? undefined : mark);
  };
}
const scorer = await loadSurfaceScorer();
function score(word: Word) {
  const projection = projectSurface(word);
  return projection.kind === "projected" ? scorer.scorer.score(projection.phones).bigram.percentile : null;
}
function replay(factory: WordGenerator, options: typeof profiles[number]["options"], key: string) {
  const draws = [key.slice(0, 8), key.slice(8)].map(x => Number.parseInt(x, 16) / 2 ** 32);
  const word = factory.generateWord({ ...options, trace: true, rand: () => {
    const next = draws.shift();
    assert(next !== undefined);
    return next;
  } });
  assert(word.trace?.random?.key === key && !draws.length);
  return word;
}
const results = {};
for (const name of (await readdir(directory)).filter(n => n.startsWith("production-") && n.endsWith(".jsonl.gz")).sort()) {
  const meta: { fold: number; profile: string } = JSON.parse(
    await readFile(join(directory, name.replace(".jsonl.gz", ".json")), "utf8"));
  const profile = profiles.find(p => p.id === meta.profile);
  assert(profile);
  const variants = await strategies(fits, meta.fold);
  assert(variants.C.kind === "early");
  const place = await returnedStrategy(meta.fold);
  assert(place);
  const baseline = createGenerator(withExperimentalRootStress(targets.production, {
    stress: variants.C, placeReturnedSecondary: place,
  }));
  const relocation = createGenerator(withExperimentalRootStress(targets.production, {
    stress: { ...variants.C, sample: adapted(variants.C.sample, meta.fold) },
    placeReturnedSecondary: place,
  }));
  const counts: Record<string, number> = {};
  const add = (key: string, value = 1) => { counts[key] = (counts[key] ?? 0) + value; };
  const examples: { key: string; base: Word; trial: Word }[] = [];
  const input = createReadStream(join(directory, name)).pipe(createGunzip());
  for await (const line of createInterface({ input })) {
    const row: { key: string; arms: { A: { bi: number | null }; C: { syllables: number } } } = JSON.parse(line);
    if (row.arms.C.syllables !== 4) continue;
    const base = replay(baseline, profile.options, row.key);
    const trial = replay(relocation, profile.options, row.key);
    const prior = base.lexical?.root, after = trial.lexical?.root;
    assert(prior?.length === 4 && after?.length === 4);
    const digest = (word: Word) => word.syllables.map(s => s.nucleus.map(v => v.sound)).map(s => s.join("+")).join("/");
    for (const [label, root] of [["base", prior], ["trial", after]] as const) {
      const p = root.findIndex(s => s.stress === "ˈ");
      add(`${label}/p${p}`);
      add(`${label}/retained`, Number(root.some(s => s.stress === "ˌ")));
      for (const [i, slot] of root.entries()) {
        if (slot.stress !== "ˌ") continue;
        add(`${label}/secondary`);
        add(`${label}/s${i}`);
        if (Math.abs(i - p) === 1) add(`${label}/adjacent`);
      }
    }
    add("pairs");
    const changed = beforeAfter(base, trial);
    for (const [name, flag] of Object.entries(changed)) if (flag) add(name);
    if (digest(base) !== digest(trial)) add("vowelChange");
    if (changed.winner && examples.length < 3) examples.push({ key: row.key, base, trial });
    const left = score(base), right = score(trial);
    if (left !== null && right !== null && row.arms.A.bi !== null) {
      add("scored");
      add("P-relative", right - left);
      add("A-relative", right - row.arms.A.bi);
    }
  }
  Object.assign(results, { [name]: { counts, examples } });
  console.log("completed primary replay", name);
}
await writeFile(output, JSON.stringify(results) + "\n");

function beforeAfter(base: Word, trial: Word) {
  return {
    winner: base.trace?.selection?.selectedAttempt !== trial.trace?.selection?.selectedAttempt,
    spelling: base.written.clean !== trial.written.clean,
    primaryRepair: JSON.stringify(base.trace?.repairs.filter(r => r.rule === "repairStressedNuclei"))
      !== JSON.stringify(trial.trace?.repairs.filter(r => r.rule === "repairStressedNuclei")),
  };
}
