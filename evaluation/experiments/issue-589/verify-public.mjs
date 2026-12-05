import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../../../src/core/engines/sound-first.ts';
import { createGenerator, createSeededRng, englishConfig } from '../../../src/index.ts';

const protocol = JSON.parse(readFileSync(new URL('../../quality/protocol.json', import.meta.url)));
const bands = englishConfig.syllableStructure.letterLengthTargets;
const profiles = protocol.profiles.filter(p => p.id !== 'monosyllables-bare');
const text = profiles.find(p => p.id === 'text-default');
const cases = [...profiles, { ...text, id: 'text-bare', options: { mode: 'text', morphology: false } }];
const draws = Number(process.argv[2] ?? 750);
assert(Number.isInteger(draws) && draws > 0);
const witnesses = {};
let verified = 0;

function letterPenalty(syllables, length) {
  const closest = Object.keys(bands).map(Number).sort((a, b) => Math.abs(a - syllables) - Math.abs(b - syllables) || a - b)[0];
  const [min, idealMin, idealMax, max] = bands[closest];
  if (length < min) return 1 + min - length;
  if (length > max) return 1 + length - max;
  return Math.max(0, idealMin - length, length - idealMax) / 2;
}

function phonemeCount(syllables) {
  return syllables.reduce((n, s) => n + s.onset.length + s.nucleus.length + s.coda.length, 0);
}

function lexicalShape(syllables) {
  return syllables.map(s => [s.stress, ...['onset', 'nucleus', 'coda'].map(part => s[part].map(p => p.sound ?? p))]);
}

function check(word) {
  const { selection, writtenTargeting: policy, targetPhonemeCount: target, random } = word.trace;
  const { attempts, mode } = policy;
  const cap = mode === 'respell' ? 3 : 1;
  const note = (name, a, c) => { witnesses[name] ??= { key: random.key, mode, root: a.index, spelling: c?.index, word: word.written.clean }; };
  assert(attempts.length >= 1 && attempts.length <= 20);
  assert.equal(selection.attemptsExecuted, attempts.length);
  assert.equal(word.trace.attempts, attempts.length - 1);
  let soundRejections = 0, writerVetoes = 0, writers = 0;
  const expected = [];
  const writerStreams = new Set();
  let firstAccepted;
  for (const [i, a] of attempts.entries()) {
    assert.equal(a.index, i);
    const distance = Math.abs(phonemeCount(a.root) - target);
    assert(a.candidates.length <= cap);
    if (distance === 0) assert(a.candidates.length > 0);
    for (const [j, c] of a.candidates.entries()) {
      writers++;
      assert.equal(c.index, j);
      assert(!writerStreams.has(c.entropyIndex), 'each writer call needs a separate random stream');
      writerStreams.add(c.entropyIndex);
      assert.deepEqual(c.root, a.root);
      assert.deepEqual(c.assembled, a.assembled);
      assert.deepEqual(c.affixes, a.affixes);
      assert.equal(c.score.phonemeDistance, distance);
      const penalty = mode === 'off' ? 0 : letterPenalty(a.root.length, c.written.length);
      assert.equal(c.score.letterPenalty, penalty);
      const rule = englishConfig.syllableStructure.letterLengthRelaxedAfter?.[a.root.length]?.[c.written.length];
      const accept = distance ? null : !penalty ? 'exact' : (i >= 3 && penalty <= 0.5) || i >= rule ? 'relaxed' : null;
      assert.equal(c.acceptedBy, accept);
      assert.equal(c.phase, distance ? 'exhaustion' : 'selection');
      const entry = { i, j, distance, penalty, accept };
      expected.push(entry);
      if (accept) {
        assert.equal(firstAccepted, undefined);
        firstAccepted = entry;
        assert.equal(j + 1, a.candidates.length);
        assert.equal(i + 1, attempts.length);
      }
    }
    const outcome = distance ? 'sound-rejection' : firstAccepted ? 'accepted' : 'writer-veto';
    assert.equal(a.outcome, outcome);
    if (distance) soundRejections++;
    if (outcome === 'writer-veto') {
      writerVetoes++;
      assert.equal(a.candidates.length, cap);
    }
  }
  assert.equal(policy.soundRejections, soundRejections);
  assert.equal(policy.writerVetoes, writerVetoes);
  assert.equal(policy.writerCalls, writers);
  assert.equal(attempts.length, soundRejections + writerVetoes + Number(!!firstAccepted));
  if (!firstAccepted) {
    assert.equal(attempts.length, 20);
    const minimum = Math.min(...attempts.map(a => Math.abs(phonemeCount(a.root) - target)));
    const tied = attempts.filter(a => Math.abs(phonemeCount(a.root) - target) === minimum);
    if (mode === 'respell') assert(tied.every(a => a.candidates.length));
    else assert.equal(tied[0].candidates.length, 1);
  }
  const pick = firstAccepted ?? expected.toSorted((a, b) => a.distance - b.distance || a.penalty - b.penalty || a.i - b.i || a.j - b.j)[0];
  assert.deepEqual([selection.selectedAttempt, policy.selectedSpelling, selection.acceptedBy], [pick.i, pick.j, pick.accept]);
  const winner = attempts[pick.i], c = winner.candidates[pick.j];
  assert.deepEqual(lexicalShape(word.lexical.root), lexicalShape(winner.root));
  assert.deepEqual(lexicalShape(word.lexical.syllables), lexicalShape(winner.assembled));
  assert.equal(word.lexical.rootSyllableStart, winner.affixes.rootSyllableStart);
  for (const part of ['prefix', 'suffix']) {
    const delivered = word.trace.morphology?.realization?.[part];
    const chosen = winner.affixes[part];
    if (!chosen) { assert.equal(delivered, undefined); continue; }
    // Written attachment can change s to es while preserving the selected sounds.
    const { written, ...deliveredForm } = delivered.resolved;
    const { written: inputWritten, ...chosenForm } = chosen.resolved;
    assert.deepEqual({ ...delivered, resolved: deliveredForm }, { ...chosen, resolved: chosenForm });
    if (written !== inputWritten) note('writtenAffixAlternation', winner, c);
  }
  assert.equal(selection.selected.letters, c.written.length);
  if (pick.j > 0 && pick.accept) {
    assert.notEqual(c.written, winner.candidates[0].written);
    note('acceptedRespelling', winner, c);
  }
  if (pick.j > 0 && winner.affixes.suffix) note('respellingWithResolvedSuffix', winner, c);
  if (writerVetoes && soundRejections) note('bothRejectionsOnOneBudget', winner, c);
  if (!pick.accept && pick.i < 19) note('earlyFallbackWinner', winner, c);
  if (!pick.accept && soundRejections === 20) note('allSoundMisses', winner, c);
  if (winner.affixes.suffix && c.written.length !== word.written.clean.length) note('scoreExcludesWrittenSuffix', winner, c);
  verified++;
}

for (const profile of cases) {
  for (const mode of ['off', 'respell']) {
    const engine = createGenerator({ ...englishConfig, rootEngine: 'sound-first', experimentalWrittenTargeting: mode });
    const rand = createSeededRng(profile.seeds.development[0]);
    const replay = createSeededRng(profile.seeds.development[0]);
    for (let i = 0; i < draws; i++) {
      const word = engine.generateWord({ ...profile.options, rand, trace: true });
      try {
        check(word);
        if (i < 100) {
          const { trace, ...withoutTrace } = word;
          assert.deepEqual(withoutTrace, engine.generateWord({ ...profile.options, rand: replay }));
        }
      } catch (cause) {
        throw new Error(`${profile.id} ${mode} draw ${i} key ${word.trace.random.key}`, { cause });
      }
    }
  }
}
if (draws >= 750) {
  for (const name of ['acceptedRespelling', 'respellingWithResolvedSuffix', 'bothRejectionsOnOneBudget', 'earlyFallbackWinner', 'scoreExcludesWrittenSuffix']) assert(witnesses[name], name);
}
console.log(JSON.stringify({ verified, untracedReplays: 8 * Math.min(100, draws), witnesses }, null, 2));
