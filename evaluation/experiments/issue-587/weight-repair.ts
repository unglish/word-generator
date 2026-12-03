import assert from "node:assert/strict";
import { DEFAULT_ROOT_REPAIRS } from "../../../src/config/language.js";
import { englishConfig } from "../../../src/config/english.js";
import { buildRuntime } from "../../../src/core/generate.js";
import { runRootRepairs } from "../../../src/core/repair.js";
import { excludedAfterOnset, permitsRootNucleus } from "../../../src/core/rime-compatibility.js";
import { analyzeSyllableWeight } from "../../../src/core/syllable-weight.js";
import type { Phoneme, Syllable, Word } from "../../../src/types.js";
import { configClusterLicense, type SyllableIndices } from "../../corpus/syllabified-reference.js";
import type { MappedPhone } from "../../corpus/variety-adapter.js";

type Counts = Record<string, number>;

function increment(counts: Counts, key: string) {
  counts[key] = (counts[key] ?? 0) + 1;
}

function rootWithSplit(phones: readonly Phoneme[], split: readonly SyllableIndices[]): Syllable[] {
  return split.map(s => ({
    onset: s.onset.map(i => phones[i]), nucleus: s.nucleus.map(i => phones[i]), coda: s.coda.map(i => phones[i]),
  }));
}

function sounds(phones: readonly Phoneme[]): string {
  return phones.map(p => p.sound).join(" ");
}

export function createWeightRepairStudy() {
  const license = configClusterLicense(englishConfig);
  const runtime = buildRuntime(englishConfig);
  const repairs = englishConfig.rootRepairs ?? DEFAULT_ROOT_REPAIRS;
  const policy = runtime.resolvedStress.syllableWeight;
  const rimes = runtime.nucleusRepair.rimes;
  const totals = {
    roots: 0, boundaries: 0, movedBoundaries: 0,
    rootsWithLexicalWeightChange: 0, rootsWithStressStageWeightChange: 0,
    lexicalWeightAtMovedBoundaries: {} as Counts, stressStageWeightAtMovedBoundaries: {} as Counts,
    leftStressAtLexicalWeightChange: {} as Counts, leftStressAtStressStageWeightChange: {} as Counts,
    suppliedVsDerivedConfigLicense: { moved: {} as Counts, unchanged: {} as Counts },
    structuralReplayAtMovedBoundaries: {} as Counts,
    observedStructuralStagesAtMovedBoundaries: {} as Counts,
    rootsWithSuppliedReplayEdit: 0, rootsWithDerivedReplayEdit: 0,
    syllables: 0, incidentToMovedBoundary: 0, lexicalRimeAtIncidentSyllables: {} as Counts,
    observedNucleusReplacementsAtIncidentSyllables: {} as Counts,
  };

  // The four deterministic root repairs mutate their own slot arrays. These clones retain
  // the exact selected lexical phones, including vowels that followed stress assignment.
  function replay(root: Syllable[]): Syllable[] {
    const syllables = root.map(s => ({ onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
    runRootRepairs({ syllables }, repairs, runtime);
    return syllables;
  }

  function legalAt(phones: readonly MappedPhone[], split: readonly SyllableIndices[], index: number) {
    const left = split[index];
    const right = split[index + 1];
    return license({
      leftNucleus: phones[left.nucleus[0]], rightNucleus: phones[right.nucleus[0]],
      coda: left.coda.map(i => phones[i]), onset: right.onset.map(i => phones[i]), syllableCount: split.length,
    });
  }

  function validRime(root: Syllable[], i: number) {
    const syllable = root[i];
    const codaBans = excludedAfterOnset(syllable.onset, "coda", rimes.onsetRime);
    return permitsRootNucleus(syllable.nucleus[0].sound, syllable, root[i + 1]?.onset, rimes)
      && !syllable.coda.some(phone => codaBans?.has(phone.sound));
  }

  function replayEditedBoundary(original: Syllable[], replayed: Syllable[], index: number) {
    return sounds(original[index].coda) !== sounds(replayed[index].coda)
      || sounds(original[index + 1].onset) !== sounds(replayed[index + 1].onset);
  }

  function observe(word: Word, phones: readonly MappedPhone[], supplied: readonly SyllableIndices[],
    derived: readonly SyllableIndices[]) {
    const root = word.lexical?.root;
    const trace = word.trace;
    assert(root && trace?.stressWeight, "Expected bare lexical root and selected attempt's stress-weight trace");
    assert.equal(root.length, derived.length);
    assert.equal(root.length, supplied.length);
    const rawPhones = root.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda]);
    const next = rootWithSplit(rawPhones, derived);
    const actualStress = trace.stressWeight;
    const structuralStages = trace.stages.filter(s => repairs.some(rule => rule === s.name));
    assert.equal(structuralStages.length, repairs.length);
    const before = replay(root);
    const after = replay(next);
    totals.roots++;
    let lexicalSwitch = false;
    let stressStageSwitch = false;
    let suppliedReplayEdit = false;
    let derivedReplayEdit = false;
    const incident = new Set<number>();
    const boundaries = supplied.slice(0, -1).map((indices, i) => {
      const moved = indices.coda.length !== derived[i].coda.length;
      const left = root[i];
      const baselineStress = left.stress === "ˈ" ? "primary" : left.stress === "ˌ" ? "secondary" : "unstressed";
      const suppliedWeight = analyzeSyllableWeight(left, i, policy).operational.weight;
      const derivedWeight = analyzeSyllableWeight(next[i], i, policy).operational.weight;
      // Weight is taken before nucleus replacement in the shipping pipeline. Recover
      // those precise nuclei separately; final lexical vowels can differ in quantity.
      const logged = actualStress.syllables[i];
      assert.equal(logged.coda.join(" "), sounds(left.coda));
      const preStressNucleus = logged.nucleus.map(n => {
        const phoneme = runtime.phonemeBySound.get(n.sound);
        assert(phoneme, `Unknown traced nucleus ${n.sound}`);
        return phoneme;
      });
      const weightBefore = analyzeSyllableWeight({ ...left, nucleus: preStressNucleus }, i, policy).operational.weight;
      assert.equal(weightBefore, logged.operational.weight);
      const weightAfter = analyzeSyllableWeight({ ...next[i], nucleus: preStressNucleus }, i, policy).operational.weight;
      const suppliedLegal = legalAt(phones, supplied, i);
      const derivedLegal = moved ? legalAt(phones, derived, i) : suppliedLegal;
      const suppliedRepairWouldEdit = replayEditedBoundary(root, before, i);
      const derivedRepairWouldEdit = replayEditedBoundary(next, after, i);
      suppliedReplayEdit ||= suppliedRepairWouldEdit;
      derivedReplayEdit ||= derivedRepairWouldEdit;
      totals.boundaries++;
      increment(totals.suppliedVsDerivedConfigLicense[moved ? "moved" : "unchanged"],
        `${suppliedLegal ? "pass" : "fail"}->${derivedLegal ? "pass" : "fail"}`);
      if (moved) {
        totals.movedBoundaries++;
        incident.add(i);
        incident.add(i + 1);
        increment(totals.lexicalWeightAtMovedBoundaries, `${suppliedWeight}->${derivedWeight}`);
        increment(totals.stressStageWeightAtMovedBoundaries, `${weightBefore}->${weightAfter}`);
        if (suppliedWeight !== derivedWeight) {
          lexicalSwitch = true;
          increment(totals.leftStressAtLexicalWeightChange, baselineStress);
        }
        if (weightBefore !== weightAfter) {
          stressStageSwitch = true;
          increment(totals.leftStressAtStressStageWeightChange, baselineStress);
        }
        increment(totals.structuralReplayAtMovedBoundaries,
          `${suppliedRepairWouldEdit ? "edit" : "keep"}->${derivedRepairWouldEdit ? "edit" : "keep"}`);
        for (const stage of structuralStages) {
          if (stage.before[i].coda.join(" ") !== stage.after[i].coda.join(" ")
            || stage.before[i + 1].onset.join(" ") !== stage.after[i + 1].onset.join(" ")) {
            increment(totals.observedStructuralStagesAtMovedBoundaries, stage.name);
          }
        }
      }
      return { suppliedWeight, derivedWeight, baselineStress, suppliedLegal, derivedLegal,
        stressStageSuppliedWeight: weightBefore, stressStageDerivedWeight: weightAfter,
        suppliedRepairWouldEdit, derivedRepairWouldEdit };
    });

    totals.rootsWithLexicalWeightChange += Number(lexicalSwitch);
    totals.rootsWithStressStageWeightChange += Number(stressStageSwitch);
    totals.rootsWithSuppliedReplayEdit += Number(suppliedReplayEdit);
    totals.rootsWithDerivedReplayEdit += Number(derivedReplayEdit);
    totals.syllables += root.length;
    totals.incidentToMovedBoundary += incident.size;
    for (const i of incident) {
      increment(totals.lexicalRimeAtIncidentSyllables,
        `${validRime(root, i) ? "pass" : "fail"}->${validRime(next, i) ? "pass" : "fail"}`);
    }
    // Count each actual structured replacement once, even if both adjacent splits move.
    for (const event of trace.repairs) {
      if (event.nucleusReplacement && incident.has(event.nucleusReplacement.syllableIndex)) {
        increment(totals.observedNucleusReplacementsAtIncidentSyllables, event.rule);
      }
    }
    return boundaries;
  }

  return { observe, totals };
}
