/** npm run fit:inflections [-- --out FILE] */
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { createGenerator, createSeededRng, englishConfig } from "../../src/index.js";
import { targetProbability } from "../../src/core/morphology/inflections.js";
import { resolveAllomorph } from "../../src/core/morphology/attach.js";
import {
  adjustedOdds, boundedShift, calibrateLength, calibrateShift, type CalibrationSample, finalOnly,
  fitEqualLengthTransfers, lengthAdjustment, type LengthCalibration, lengthShift, lengthTransfer, savedSyllables,
  rimeAdjustment, sOnlyOddsLimit, splitRimeCalibration, syllableAdjustment,
} from "./inflection-fit.js";
import { fitInflections, readInflectionReference, scoreInflections } from "./inflection-reference.js";

const { values } = parseArgs({ options: {
  out: { type: "string", default: "evaluation/corpus/english-inflections-v1.json" },
} });
const { source, digest, observations, rimes, suffixed } = readInflectionReference();
console.table(scoreInflections(observations));

// Calibrate on a separate continuous stream. The unscaled generator records
// the actual pre-attachment estimate on the winning attempt, even on a keep.
const model = fitInflections(observations);
const generator = createGenerator({ ...englishConfig, morphology: { ...englishConfig.morphology!, fittedSuffixes: undefined, fittedInflections: model } });
const calibration = { seed: 658, draws: 20000 };
const rand = createSeededRng(calibration.seed);
// Use the actual allomorphs to evaluate the cost of switching from -s.
// For example, -ed adds a syllable after /t/ and -s adds one after /s/.
interface FinalGroup {
  mono: boolean;
  cost: number;
  unstressed: boolean;
}

const groups = new Map<string, FinalGroup>();
const suffixes = englishConfig.morphology!.suffixes;
const targets = suffixes.filter(suffix => model.targets.includes(suffix.written));
const alternative = suffixes.find(suffix => suffix.written === model.alternative)!;
const targetWeight = targets.reduce((sum, suffix) => sum + suffix.frequency, 0);
for (const phone of englishConfig.phonology.phonemes) {
  const size = (suffix: typeof alternative) => resolveAllomorph(suffix, phone, undefined).resolved.syllableCount;
  const cost = targets.reduce((sum, suffix) => sum + suffix.frequency * size(suffix), 0) / targetWeight - size(alternative);
  for (const level of ["M", "P", "S", "U"]) {
    groups.set(`final ${level} ${phone.sound}`, { mono: level === "M", cost, unstressed: level === "U" });
  }
}
const coverage = observations.length / suffixed;
const prior = observations.filter(row => row.ending !== model.alternative).length / observations.length;
const finalTotals = new Map<string, number>();
for (const { final, total } of rimes.values()) finalTotals.set(final, (finalTotals.get(final) ?? 0) + total);
const adjustments = new Map([...rimes]
  .filter(([key]) => Object.hasOwn(model.counts, key))
  .map(([key, { final, total }]) => {
    const adjustment = rimeAdjustment(model.counts[key], total, coverage, prior);
    const group = groups.get(final)!;
    const shared = !group.mono && group.cost === 1 ? lengthAdjustment(adjustment, model.counts[key]) : adjustment;
    return [key, { final, adjustment, shared }] as const;
  }));
const samples: (LengthCalibration & FinalGroup)[] = [];
const decisions: { final: string; contexts: string[] }[] = [];
const fullCost = new Map<string, CalibrationSample[]>();
for (let i = 0; i < calibration.draws; i++) {
  const decision = generator.generateWord({ rand, trace: true }).trace!.morphology!.inflection;
  const final = decision?.contexts.find(key => groups.has(key));
  if (!decision || !final) continue;
  decisions.push({ final, contexts: decision.contexts });
  const rime = decision.contexts.find(key => adjustments.has(key));
  const parent = rime ? adjustments.get(rime) : undefined;
  const group = groups.get(final)!;
  samples.push({ probability: decision.fitted, adjustment: parent?.adjustment ?? finalOnly, ...group });
  if (group.mono || group.cost !== 1) continue;
  const shared = parent?.shared ?? finalOnly;
  const syllable = decision.contexts.find(key => key.startsWith("syllable "));
  const local = syllable && parent ? syllableAdjustment(shared, model.counts[syllable]) : undefined;
  const rows = fullCost.get(final) ?? [];
  rows.push({ probability: decision.fitted, adjustment: local ?? shared });
  fullCost.set(final, rows);
}

// Retain the pooled adjustment for weak endings where only some targets
// add a syllable. Applying it to stressed roots overwhelms their local fit.
const partialCost = ({ mono, cost }: FinalGroup) => !mono && cost > 0 && cost < 1;
const pooled = calibrateShift(samples.filter(partialCost), prior);
const fixedShift = (group: FinalGroup) => group.unstressed && partialCost(group) ? pooled : undefined;
const balance = (mono: boolean) => calibrateLength(samples
  .filter(sample => sample.mono === mono)
  .map(sample => ({ ...sample, fixedShift: fixedShift(sample) })), prior);
const shifts = { pooled, mono: boundedShift(balance(true)), poly: balance(false) };
let lost = 0;
const limited = new Set<string>();
for (const [final, rows] of fullCost) {
  const reduction = savedSyllables(rows, shifts.poly, model.counts[final][0], finalTotals.get(final)! * coverage);
  if (reduction > 0) {
    lost += reduction;
    limited.add(final);
  }
}
function multiplier(final: string, adjustment = finalOnly): number {
  const group = groups.get(final)!;
  const shift = fixedShift(group) ?? lengthShift(group.cost, group.mono ? shifts.mono : shifts.poly);
  // Where -s adds a syllable, retain the local fit instead of favouring
  // -s again to compensate for the shorter forms after /t/ and /d/.
  const local = !group.mono && group.cost < 0 ? 0 : shift;
  const odds = limited.has(final)
    ? adjustment.correction * Math.exp(boundedShift(adjustment.weight * local))
    : adjustedOdds(adjustment, local);
  return Number(odds.toFixed(6));
}
const oddsByFinal = Object.fromEntries([...groups.keys()].filter(key => Object.hasOwn(model.counts, key))
  .map(key => [key, multiplier(key)]));
// Fit the broad shifts first. Rebalancing after a syllable correction would
// move the other endings in its group, even those with very little evidence.
const oddsByRime: Record<string, number> = {};
const oddsBySyllable: Record<string, number> = {};
for (const [rime, parent] of adjustments) {
  const { syllables } = rimes.get(rime)!;
  const { shared } = parent;
  const unsplit = multiplier(parent.final, shared);
  // When only -s occurs, no onset has evidence for -ed or -ing.
  // A syllable multiplier would override this limit in the sampler.
  const limit = sOnlyOddsLimit(model.counts[rime]);
  if (limit !== undefined) {
    oddsByRime[rime] = Math.min(unsplit, limit);
    continue;
  }
  const split = splitRimeCalibration(rime, syllables, model.counts, coverage, unsplit);
  oddsByRime[rime] = split ? Number(split.byRime.toFixed(6)) : unsplit;
  for (const key of syllables.keys()) {
    const counts = model.counts[key];
    if (!counts) continue;
    const local = split?.bySyllable.get(key);
    if (local !== undefined) {
      oddsBySyllable[key] = Number(local.toFixed(6));
      continue;
    }
    const adjustment = syllableAdjustment(shared, counts);
    if (adjustment) oddsBySyllable[key] = multiplier(parent.final, adjustment);
  }
}
const calibrated = { ...model, oddsByFinal, oddsByRime, oddsBySyllable };
const ingShare = targets.find(target => target.written === "ing")!.frequency / targetWeight;
const finals = Object.keys(oddsByFinal);
const equalLength = new Set(finals.filter(key => groups.get(key)!.cost === 1));
const transferByFinal = fitEqualLengthTransfers(observations, equalLength, ingShare);
const canLengthen = (key: string) => !equalLength.has(key) && !groups.get(key)!.mono;
let availableEd = 0;
for (const { final, contexts } of decisions) {
  if (canLengthen(final)) availableEd += targetProbability(calibrated, prior, contexts) * (1 - ingShare);
}
const transfer = lengthTransfer(lost, availableEd);
if (transfer) {
  for (const final of finals.filter(canLengthen)) transferByFinal[final] = transfer;
}
const table = { version: 1, source, digest, calibration, ...calibrated, transferByFinal };
await writeFile(values.out, JSON.stringify(table) + "\n");
console.log({ out: values.out, observations: observations.length, suffixed, contexts: Object.keys(model.counts).length, shifts, limited, lost, transfer });
