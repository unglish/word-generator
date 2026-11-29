import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { createGunzip } from "node:zlib";
import { createGenerator, type WordGenerator } from "../../src/index.js";
import { withExperimentalRootStress, type ExperimentalStress } from "../../src/core/experimental-root-stress.js";
import type { SyllableSnapshot } from "../../src/core/trace.js";
import type { Syllable } from "../../src/types.js";
import { isCheckedOpenFinalAllowed, isNucleusWordPositionAllowed, nucleusWordEdges } from "../../src/core/nucleus-position.js";
import { profiles, targets, type Arm } from "./config.js";
import { add, createRootPolicyAudit } from "./rime-audit.js";
import { returnedStrategy } from "./rhythm.js";
import { strategies } from "./strategies.js";

const [, , dir, fits, out, requestedTrial, requestedArm] = process.argv;
assert(dir && fits && out);
const trial = (["preset", "length-only", "support32", "secondary-min3", "closed-only"] as const).find(t => t === (requestedTrial ?? "preset"));
const trialArm = (["B", "C", "D"] as const).find(a => a === requestedArm);
assert(trial);
const phones = new Map(targets.production.phonemes.map(p => [p.sound, p]));
const phone = (sound: string) => {
  const value = phones.get(sound);
  assert(value, sound);
  return value;
};
const typed = (s: SyllableSnapshot): Syllable => ({
  onset: s.onset.map(phone), nucleus: s.nucleus.map(phone), coda: s.coda.map(phone), stress: s.stress,
});
interface ArmRow { root: SyllableSnapshot[]; spelling: string; selected: number }
interface Draw { draw: number; key: string; arms: Record<Arm, ArmRow> }
const strata: Record<string, Record<string, number>> = {};
const witnesses: unknown[] = [];
for (const name of (await readdir(dir)).filter(n => n.endsWith(".jsonl.gz")).sort()) {
  const meta: { cell: "production" | "control"; profile: string; cohort: "development" | "validation"; fold: number } = JSON.parse(await readFile(join(dir, name.replace(".jsonl.gz", ".json")), "utf8"));
  const profile = profiles.find(p => p.id === meta.profile);
  assert(profile);
  const config = meta.cell === "production" ? targets.production : targets.control;
  const variants: Record<Arm, ExperimentalStress> = await strategies(fits, meta.cohort === "validation" ? 5 : meta.fold, trial, trialArm);
  const place = await returnedStrategy(meta.cohort === "validation" ? 5 : meta.fold);
  const factories = new Map<string, WordGenerator>(Object.entries(variants).map(([arm, stress]) =>
    [arm, createGenerator(withExperimentalRootStress(config, { stress }))]));
  const audit = createRootPolicyAudit(config);
  const input = createReadStream(join(dir, name)).pipe(createGunzip());
  for await (const line of createInterface({ input })) {
    const { draw, key, arms }: Draw = JSON.parse(line);
    for (const [arm, record] of Object.entries(arms)) {
      const label = `${meta.cell}/${meta.profile}/${arm}`;
      const counts = strata[label] ??= {};
      add(counts, "words");
      const writer = record.root;
      for (const [i, slot] of writer.entries()) {
        add(counts, "slots");
        for (const rule of audit(writer, i)) {
          add(counts, `flag/${rule}`);
          if (rule !== "edge") continue;
          const generator = factories.get(arm)!;
          const rand = key.match(/.{8}/g)!.map(part => Number.parseInt(part, 16) / 2 ** 32);
          const word = generator.generateWord({ ...profile.options, trace: true, rand: () => {
            const next = rand.shift();
            assert(next !== undefined);
            return next;
          } });
          assert.equal(rand.length, 0);
          assert.equal(word.written.clean, record.spelling);
          assert.equal(word.trace?.selection?.selectedAttempt, record.selected);
          assert(word.lexical && word.trace);
          const assembled = word.trace.stages.find(stage => stage.name === "repairFinalStressedNuclei");
          const pos = word.lexical.rootSyllableStart + i;
          for (const [j, vowel] of slot.nucleus.entries()) {
            const v = phone(vowel);
            const allows = (edges: ReturnType<typeof nucleusWordEdges>) => isNucleusWordPositionAllowed(v, edges)
              && (!config.forbidOpenCheckedFinal || isCheckedOpenFinalAllowed(v, edges));
            const rootEdges = nucleusWordEdges(typed(slot), i, writer.length, j);
            if (allows(rootEdges)) continue;
            const repair = word.trace.repairs.find(r => r.rule === "repairFinalStressedNuclei"
              && r.nucleusReplacement?.syllableIndex === i && r.nucleusReplacement.nucleusIndex === j && r.after === vowel);
            const edges = assembled && nucleusWordEdges(typed(assembled.after[pos]), pos, assembled.after.length, j);
            const explained = Boolean(edges && repair?.nucleusReplacement
              && allows(edges) && JSON.stringify(edges) === JSON.stringify(repair.nucleusReplacement.edges));
            add(counts, explained ? "edge/assembled-provenance" : "edge/unaccounted");
            witnesses.push({ label, draw, key, i, j, vowel, rootEdges, edges, repair, explained, spelling: record.spelling });
          }
        }
      }
    }
  }
  console.log("writer audit", name);
}
await writeFile(out, JSON.stringify({ strata, witnesses }, null, 2) + "\n");
