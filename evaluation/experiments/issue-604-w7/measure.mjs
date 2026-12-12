import { writeFileSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { createSeededRng, createGenerator, englishConfig } from "../../../src/index.ts";
import { projectSurface, loadReference } from "../../quality/uci/reference.ts";
import { arms, generators } from "./arms.mjs";

const [id, controlPath, countText] = process.argv.slice(2);
const protocol = JSON.parse(readFileSync(new URL("../../quality/protocol.json", import.meta.url)));
const profile = protocol.profiles.find((p) => p.id === id);
assert(["lexicon-default", "lexicon-bare"].includes(id));
const control = await import(pathToFileURL(resolve(controlPath, "src/index.ts")));
const noBand = createGenerator({
  ...englishConfig,
  syllableStructure: {
    ...englishConfig.syllableStructure,
    letterLengthTargets: undefined,
    letterLengthRelaxedAfter: undefined,
  },
});
const { spellings } = await loadReference();
const trigrams = new Set(
  spellings.flatMap((s) => Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3))),
);
const unseen = (s) =>
  Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3)).some((t) => !trigrams.has(t));
const total = countText ? Number(countText) : protocol.wordsPerReplicate;
const sum = (bins) => bins.reduce((s, b) => s + b.count, 0);
const rootIds = (w) =>
  w.lexical.root.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound)).join(" ");
const projection = (w) => [w.written, w.pronunciation, rootIds(w)];
function summarize(w) {
  const t = w.trace,
    s = t.selection,
    e = t.writtenTargeting,
    m = t.morphology,
    surface = projectSurface(w);
  assert.equal(surface.kind, "projected");
  assert.equal(sum(s.proposedLengths) + sum(s.prunedLengths), s.attemptsExecuted);
  assert.equal(t.attempts, s.attemptsExecuted - 1);
  assert(s.selectedAttempt < s.attemptsExecuted && s.attemptsExecuted <= 20);
  if (s.status === "fallback") assert.equal(s.attemptsExecuted, 20);
  if (e) {
    assert.equal(e.attempts.length, s.attemptsExecuted);
    const selected = e.attempts[s.selectedAttempt].candidates[e.selectedSpelling];
    assert.deepEqual(selected.score, s.selected.score);
    assert.equal(selected.written.length, s.selected.letters);
    if (e.mode === "off") assert.equal(e.writerCalls, 1);
    for (const a of e.attempts) {
      assert(a.candidates.length <= 3);
      for (const c of a.candidates.slice(1)) {
        assert.deepEqual(c.root, a.root);
        assert.deepEqual(c.assembled, a.assembled);
        assert.deepEqual(c.affixes, a.affixes);
      }
    }
  }
  return {
    spelling: w.written.clean,
    ipa: w.pronunciation,
    root: rootIds(w),
    phones: surface.phones.join(" "),
    template: m?.template ?? "bare",
    prefix: m?.prefix,
    suffix: m?.suffix,
    n: s.selected.syllables,
    letters: s.selected.letters,
    unseen: unseen(w.written.clean),
    attempts: s.attemptsExecuted,
    winner: s.selectedAttempt,
    fallback: s.status === "fallback",
    calls: e?.writerCalls ?? sum(s.proposedLengths),
    vetoes: e?.writerVetoes ?? s.rejectedAttempts - s.rejectionReasons.phonemeTarget,
    retry: e?.selectedSpelling ?? 0,
    soft: s.acceptedBy === "relaxed",
    ch: t.graphemeSelections.some((g) => g.phoneme === "k" && g.selected === "ch"),
    repairs: t.repairs.map((r) => r.rule),
  };
}
for (const seed of profile.seeds.development) {
  const sample = [],
    streams = arms.map(() => createSeededRng(seed)),
    check = control.createSeededRng(seed),
    cmp = createSeededRng(seed);
  const plain = arms.map(() => createSeededRng(seed));
  for (let index = 0; index < total; index++) {
    const words = generators.map((g, i) =>
      g.generateWord({ ...profile.options, trace: true, rand: streams[i] }),
    );
    const key = words[0].trace.random.key;
    if (index < 100) {
      const before = control.generateWord({ ...profile.options, trace: true, rand: check });
      assert.deepEqual(words[0], before);
      const noTarget = noBand.generateWord({ ...profile.options, trace: true, rand: cmp });
      assert.deepEqual(projection(words[2]), projection(noTarget));
      assert.equal(words[2].trace.selection.selectedAttempt, noTarget.trace.selection.selectedAttempt);
      assert.equal(words[2].trace.selection.attemptsExecuted, noTarget.trace.selection.attemptsExecuted);
      for (const [i, g] of generators.entries())
        assert.deepEqual(
          projection(words[i]),
          projection(g.generateWord({ ...profile.options, rand: plain[i] })),
        );
    }
    for (const w of words) {
      assert.equal(w.trace.random.key, key);
      assert.equal(w.trace.targetPhonemeCount, words[0].trace.targetPhonemeCount);
      assert.equal(w.trace.syllableCount, words[0].trace.syllableCount);
      assert.equal(w.trace.morphology?.template, words[0].trace.morphology?.template);
    }
    sample.push(JSON.stringify({ seed, index, key, words: words.map(summarize) }));
  }
  const name = id + "-" + seed + ".jsonl.gz";
  writeFileSync(name, gzipSync(sample.join("\n") + "\n"));
  console.log(name, sample.length);
}
