import assert from "node:assert/strict";
import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { finished } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { createGenerator, createSeededRng } from "../../src/index.js";
import { withExperimentalRootStress, type AttemptObservation } from "../../src/core/experimental-root-stress.js";
import { snapshotSyllable } from "../../src/core/trace.js";
import type { Word, WordGenerationOptions } from "../../src/types.js";
import type { WordGenerator } from "../../src/index.js";
import { loadSurfaceScorer, projectSurface } from "../quality/uci/reference.js";
import { add, createRimeAudit } from "./rime-audit.js";
import { createAttemptAudit, inspect } from "./attempt-audit.js";
import { arms, BASE, profiles, protocol, targets, type Arm } from "./config.js";
import { returnedStrategy } from "./rhythm.js";
import { strategies, type Trial } from "./strategies.js";

const { values } = parseArgs({ options: {
  out: { type: "string" }, fits: { type: "string" }, fold: { type: "string" },
  count: { type: "string" }, cell: { type: "string" }, profile: { type: "string" },
  cohort: { type: "string", default: "development" }, finalist: { type: "string" },
  trial: { type: "string", default: "preset" }, "trial-arm": { type: "string" },
  "only-trial-arm": { type: "boolean" },
} });
const { out, fits, cohort } = values;
assert(out && fits && (cohort === "development" || cohort === "validation"));
const fold = Number(values.fold);
assert(Number.isInteger(fold) && fold >= 0 && fold < (cohort === "validation" ? 15 : 5));
const count = Number(values.count ?? protocol.wordsPerReplicate);
assert(Number.isInteger(count) && count > 0);
const finalist = arms.find(arm => arm === values.finalist && arm !== "A");
const trialArm = arms.find(arm => arm === values["trial-arm"] && arm !== "A");
const trial = (["preset", "length-only", "support32", "secondary-min3", "closed-only"] satisfies Trial[]).find(t => t === values.trial);
assert(trial);
assert(cohort !== "validation" || (finalist && (trial === "preset" || trialArm === finalist)));
const only = values["only-trial-arm"];
assert(!only || ((trial !== "preset" || process.env.X2_RHYTHM_VARIANT) && trialArm && cohort === "development" && !finalist));
const order: readonly Arm[] = only && trialArm ? [trialArm] : finalist ? ["A", "B", "P", finalist] : arms;
const variants = await strategies(fits, cohort === "validation" ? 5 : fold, trial, trialArm);
const place = await returnedStrategy(cohort === "validation" ? 5 : fold);
const reference = await loadSurfaceScorer();
await mkdir(out, { recursive: true });

function byReplayKey(generator: WordGenerator, options: WordGenerationOptions, key: string) {
  const draws = [key.slice(0, 8), key.slice(8)].map(hex => Number.parseInt(hex, 16) / 2 ** 32);
  const word = generator.generateWord({ ...options, trace: true, rand: () => {
    const draw = draws.shift();
    assert(draw !== undefined);
    return draw;
  } });
  assert.equal(draws.length, 0);
  return word;
}

function project(word: Word, template: string) {
  assert(word.lexical && word.trace?.selection);
  const surface = projectSurface(word);
  const score = surface.kind === "projected" ? reference.scorer.score(surface.phones) : null;
  const ipa = word.pronunciation;
  const root = word.lexical.root.map(snapshotSyllable);
  const phones = word.syllables.flatMap(({ onset, nucleus, coda }) => [...onset, ...nucleus, ...coda]);
  return {
    spelling: word.written.clean, ipa, root, template, syllables: root.length,
    retainedSecondary: root.some(({ stress }) => stress === "ˌ"),
    schwas: phones.filter(p => p.sound === "ə").length, phones: phones.length,
    morphology: word.trace.morphology?.template ?? "disabled",
    selected: word.trace.selection.selectedAttempt, executed: word.trace.selection.attemptsExecuted,
    accepted: word.trace.selection.acceptedBy, rootLengths: word.trace.selection.selected,
    uni: score?.unigram.percentile ?? null, bi: score?.bigram.percentile ?? null,
    unigramRaw: score?.unigram.raw ?? null, bigramRaw: score?.bigram.raw ?? null,
    eligible: surface.kind === "projected" ? "yes" : surface.reason,
  };
}

for (const [cell, config] of Object.entries(targets).filter(([key]) => !values.cell || values.cell === key)) {
  const audit = createRimeAudit(config);
  const auditAttempt = createAttemptAudit(config);
  for (const profile of profiles.filter(p => !values.profile || p.id === values.profile)) {
    const seed: number = profile.seeds[cohort][fold];
    const id = `${cell}-${profile.id}-${seed}`;
    const file = createWriteStream(join(out, id + ".jsonl.gz"), { flags: "wx" });
    const gzip = createGzip({ level: 3 });
    gzip.pipe(file);
    const exemplars = new Map<string, { key: string; draw: number; words: Word[] }>();
    const contexts = order.map(arm => {
      const attempts: AttemptObservation[] = [];
      const counts: Record<string, number> = {};
      const legality: Record<string, unknown> = {};
      const generator = createGenerator(withExperimentalRootStress(config, {
        stress: variants[arm], placeReturnedSecondary: arm === "C" ? place : undefined, observeAttempt: proposal => attempts.push(proposal),
      }));
      return { arm, generator, attempts, counts, legality, rand: createSeededRng(seed),
        written: new Set<string>(), ipa: new Set<string>() };
    });
    for (let draw = 0; draw < count; draw++) {
      const observations = contexts.map(context => {
        const { generator, rand, attempts, counts, legality } = context;
        const word = generator.generateWord({ ...profile.options, rand, trace: true });
        const trace = word.trace;
        assert(trace?.random && trace.selection);
        const selection = trace.selection;
        assert.equal(attempts.length, selection.attemptsExecuted);
        assert.equal(selection.proposedLengths.reduce((n, x) => n + x.count, 0)
          + selection.prunedLengths.reduce((n, x) => n + x.count, 0), attempts.length);
        const seen = attempts.splice(0).map(inspect);
        assert.equal(seen.filter(value => value.stages.has("generateWrittenForm")).length,
          selection.proposedLengths.reduce((n, x) => n + x.count, 0));
        for (const proposal of seen) {
          auditAttempt(proposal, counts, "all");
          if (proposal.attempt === 0) auditAttempt(proposal, counts, "first");
          if (proposal.attempt === selection.selectedAttempt) auditAttempt(proposal, counts, "selected");
        }
        audit(word, counts, false, legality);
        for (const repair of trace.repairs) {
          if (repair.rule === "repairFinalStressedNuclei") add(counts, "event/finalStress");
        }
        add(counts, `state/${selection.acceptedBy ?? "fallback"}`);
        add(counts, `attempt-count/${selection.attemptsExecuted}`);
        add(counts, `winner-index/${selection.selectedAttempt}`);
        const winner = seen[selection.selectedAttempt];
        const finalPlacement = trace.stages.find(stage => stage.name === "x2ReturnedSecondaryPlacement");
        const addedAtReturn = finalPlacement?.after.findIndex((s, i) => s.stress !== finalPlacement.before[i].stress);
        const returnedSlot = addedAtReturn === undefined ? undefined : addedAtReturn - (word.lexical?.rootSyllableStart ?? 0);
        const row = {
          ...project(word, winner.template),
          returnedSlot,
          stressStages: Object.fromEntries(
            ["applyStress", "repairNucleusWordPositions", "x2SecondaryPlacement", "alternateUnstressedRootNuclei"]
              .flatMap(name => {
                const snapshot = winner.stages.get(name)?.after;
                if (!snapshot) return [];
                return [[name, snapshot.map(s => [s.stress ?? ".", s.nucleus, s.coda.length])]];
              }),
          ),
        };
        add(counts, `lengths/${row.syllables}/${row.rootLengths.phonemes}/${row.rootLengths.letters}`);
        context.written.add(row.spelling);
        context.ipa.add(row.ipa);
        return { key: trace.random.key, seen, row, word };
      });
      const [a, b, c, d] = observations;
      assert(observations.every(item => item.key === a.key));
      assert(observations.every(item => item.row.syllables === a.row.syllables &&
        item.row.morphology === a.row.morphology));
      if (finalist) {
        const prior = observations[2];
        const candidate = observations[3];
        for (const [i, current] of candidate.seen.entries()) {
          const earlier = prior.seen[i];
          if (!earlier) continue;
          assert.deepEqual(current.plans, earlier.plans);
          for (const name of ["rawRootSelection", "applyStress", "repairNucleusWordPositions", "alternateUnstressedRootNuclei"]) {
            assert.deepEqual(current.stages.get(name)?.after, earlier.stages.get(name)?.after);
          }
          const placement = current.stages.get("x2SecondaryPlacement");
          if (!placement) continue;
          assert(placement.before.every((slot, index) =>
            !slot.stress || slot.stress === placement.after[index].stress));
        }
        const stages = candidate.word.trace?.stages;
        const late = stages?.find(s => s.name === "x2ReturnedSecondaryPlacement");
        const placed = late ?? stages?.find(s => s.name === "x2SecondaryPlacement");
        const withoutMarks = (syllables: Word["syllables"]) =>
          syllables.map(({ stress: _stress, ...segments }) => segments);
        if (candidate.row.syllables === 4) {
          assert.deepEqual(withoutMarks(prior.word.syllables), withoutMarks(candidate.word.syllables));
          assert.deepEqual(prior.word.written, candidate.word.written);
          assert.deepEqual(prior.word.trace?.selection, candidate.word.trace?.selection);
          assert.deepEqual(prior.word.trace?.morphology, candidate.word.trace?.morphology);
          assert.deepEqual(prior.word.trace?.repairs, candidate.word.trace?.repairs);
          assert.deepEqual(prior.word.trace?.graphemeSelections, candidate.word.trace?.graphemeSelections);
          assert.equal(prior.row.bi, candidate.row.bi);
          assert.equal(prior.row.uni, candidate.row.uni);
          if (late) {
            const changed = late.after.flatMap((s, i) => s.stress !== late.before[i].stress ? [i] : []);
            assert(changed.length === 1 && !late.before[changed[0]].stress && late.after[changed[0]].stress === "ˌ");
            assert(prior.word.lexical && candidate.word.lexical);
            const slot = changed[0] - candidate.word.lexical.rootSyllableStart;
            assert(!prior.word.lexical.root[slot].stress && candidate.word.lexical.root[slot].stress === "ˌ");
            assert(candidate.word.lexical.syllables[changed[0]].stress === "ˌ");
          }
        }
        const group = [a.row.syllables, prior.row.morphology === "bare" || prior.row.morphology === "disabled" ? "bare" : "affixed",
          candidate.row.selected === prior.row.selected ? "same" : "switch",
          candidate.row.bi === prior.row.bi ? "same-uci" : "changed-uci",
          candidate.row.spelling === prior.row.spelling ? "same-written" : "changed-written",
          placed?.after.some((s, i) => s.stress !== placed.before[i].stress) ? "added" : "idle"].join("/");
        if (!exemplars.has(group)) exemplars.set(group, { key: a.key, draw, words: observations.map(o => o.word) });
      }
      const pairCounts = contexts[0].counts;
      if (!only && !finalist && trial === "preset") {
        for (const [i, late] of b.seen.entries()) {
          if (a.seen[i]) {
            assert.deepEqual(a.seen[i].raw, late.raw);
            add(pairCounts, "pair/A-B/rawAttemptsEqual");
          }
          for (const early of [c, d]) {
            if (!early.seen[i]) continue;
            const counterpart = early.seen[i];
            assert.deepEqual(counterpart.plans, late.plans);
            if (!counterpart.trace.repairs.some(({ rule }) => rule === "x2Template/unsupported")) {
              assert.equal(counterpart.template, late.template);
            }
            const firstRedraw = counterpart.trace.repairs.find(({ rule }) => rule === "x2Eligibility/redrawn");
            const unaffected = firstRedraw ? Number(firstRedraw.detail) : late.raw.length;
            assert.deepEqual(counterpart.raw.slice(0, unaffected), late.raw.slice(0, unaffected));
            if (firstRedraw) assert.equal(firstRedraw.before, late.raw[unaffected].nucleus[0]);
            add(pairCounts, "pair/B-early/templateAndPrefixVerified");
          }
        }
        if (c.row.ipa !== b.row.ipa || d.row.ipa !== b.row.ipa) {
          for (const [arm, candidate] of [["C",c],["D",d]] as const) {
            if (candidate.row.ipa === b.row.ipa) continue;
            const group = `${arm}/${candidate.row.selected === b.row.selected ? "same-attempt" : "winner-switch"}`;
            if (!exemplars.has(group)) exemplars.set(group, { key: a.key, draw, words: observations.map(o => o.word) });
          }
        }
      }
      if (only && a.row.syllables >= 2 && a.row.syllables <= 4) {
        const template = a.row.template.includes("ˌ");
        const group = `${a.row.syllables}/${template}/${a.row.retainedSecondary}/${a.row.selected === 0}`;
        if (!exemplars.has(group)) exemplars.set(group, { key: a.key, draw, words: [a.word] });
      }
      const line = { draw, key: a.key, arms: Object.fromEntries(order.map((arm, i) => [arm, observations[i].row])) };
      if (!gzip.write(JSON.stringify(line) + "\n")) await once(gzip, "drain");
    }
    gzip.end();
    await finished(file);
    for (const sample of exemplars.values()) {
      for (const [i, ctx] of contexts.entries()) {
        const replay = byReplayKey(ctx.generator, profile.options, sample.key);
        assert.deepEqual(replay, sample.words[i]);
        ctx.attempts.length = 0;
      }
    }
    await writeFile(join(out, id + ".json"), JSON.stringify({
      base: BASE, fold, cohort, seed, cell, profile: profile.id, count, reference: reference.descriptorSha256,
      arms: Object.fromEntries(contexts.map(({ arm, counts, written, ipa, legality }) =>
        [arm, { counts, uniqueWritten: written.size, uniqueIpa: ipa.size, legality }])),
    }) + "\n");
    await writeFile(join(out, id + ".replays.json"), JSON.stringify(Object.fromEntries(exemplars)) + "\n");
    console.log(id, "paired draws", count, "replayed", exemplars.size);
  }
}
