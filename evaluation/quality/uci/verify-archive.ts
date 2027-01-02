/** Checks the scorer against an independent calculation: the scores that #553 archived for the dictionary and for 45,904 generated words. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { gitBytes } from "../git.js";
import { loadReference, ROOT } from "./reference.js";
import { fitScorer, type Score } from "./scorer.js";
import { percentiles, share } from "./statistics.js";

const REFERENCE_SHA256 = "a05a7f0b90b3adca05cc396d47ea9e26ff503846d214d53641cd66966f8f028d";
const GENERATED_SHA256 = "58521d8e0ec77bda8dfeb13cc3956b473f10da1f341ab3c143b4854be1a95917";
const TRACES_SHA256 = "78bfa9248c6a2a0b21ad23be633a2682ac899650891f8b2b7d27a5103012f3a3";
const SCORES = "6f98ac5cd5d17a71e80df83cfe781ca77a7bcff5:review-exports/wordlikeness-research-evidence";
const TRACES = "140a4a8ed31e396ee055b8bd69f32819f0fb6b67:evaluation/experiments/issue-555-selection-strategy/data/regen.jsonl.gz";

function readArchive(path: string, sha: string): string[] {
  const bytes = gitBytes(ROOT, "show", path);
  if (createHash("sha256").update(bytes).digest("hex") !== sha) throw new Error(`${path} differs from its pinned SHA-256.`);
  return gunzipSync(bytes).toString("utf8").trimEnd().split(/\r?\n/);
}
/** The rows of a comma-separated file without quotes, without its header. */
const readRows = (path: string, sha: string): string[][] => readArchive(path, sha).slice(1).map(line => line.split(","));

/** The archive's columns after the phones. The dictionary's rows have no percentiles. */
function checkScore(word: string, { length, fold, unigram, bigram }: Score, [phones, , ...columns]: string[]): void {
  const expected = [phones, ...columns].map(value => value === "" ? null : Number(value));
  const actual = [length, fold, unigram.raw, bigram.raw, unigram.percentile, bigram.percentile];
  assert.deepEqual(actual.slice(0, expected.length), expected, word);
}

interface GeneratedWord { spelling: string; phones: string; score: Score }
interface ArchivedTrace {
  seed: number;
  draw: number;
  spelling: string;
  rootLen: number;
  syl: [onset: string, nucleus: string, coda: string, stress: string][];
}

/** The archived scores by root length. A later revision traced the same draws, and spelled some of them differently. */
function byRootLength(words: ReadonlyMap<string, GeneratedWord>) {
  const groups = new Map<number, Score[]>();
  let changedSpellings = 0;
  const lines = readArchive(TRACES, TRACES_SHA256);
  assert.equal(lines.length, words.size, "Every scored draw needs one trace.");
  for (const line of lines) {
    const { seed, draw, spelling, rootLen, syl }: ArchivedTrace = JSON.parse(line);
    const word = words.get(`${seed}/${draw}`);
    const phones = syl.flatMap(([onset, nucleus, coda]) => [onset, nucleus, coda]).filter(Boolean).join(" ");
    assert.equal(phones, word?.phones, `${seed}/${draw}`);
    if (!word) continue;
    if (spelling !== word.spelling) changedSpellings++;
    groups.set(rootLen, [...groups.get(rootLen) ?? [], word.score]);
  }
  const strata = [...groups].sort(([a], [b]) => a - b).map(([rootSyllables, scores]) => ({
    rootSyllables, draws: scores.length,
    unigram: percentiles(scores.map(({ unigram }) => unigram.percentile)),
    bigram: percentiles(scores.map(({ bigram }) => bigram.percentile)),
  }));
  return { changedSpellings, strata };
}

export async function verifyArchive(withRootStrata: boolean) {
  const { rows, spellings } = await loadReference();
  const scorer = fitScorer(rows, spellings);
  const reference = readRows(`${SCORES}/uci-reference.csv.gz`, REFERENCE_SHA256);
  assert.equal(reference.length, rows.length);
  for (const [index, [spelling, phones, ...columns]] of reference.entries()) {
    assert.deepEqual([spelling, phones], [spellings[index], rows[index].join(" ")]);
    checkScore(spelling, scorer.score(rows[index]), columns);
  }

  const words = new Map<string, GeneratedWord>();
  const generatedRows = readRows(`${SCORES}/uci-generated.csv.gz`, GENERATED_SHA256);
  for (const [seed, draw, spelling, phones, ...columns] of generatedRows) {
    const score = scorer.score(phones.split(" "));
    checkScore(`${seed}/${draw} ${spelling}`, score, columns);
    words.set(`${seed}/${draw}`, { spelling, phones, score });
  }
  const generated = [...words.values()], symbols = generated.map(({ phones }) => phones.split(" "));
  const summary = {
    unigram: percentiles(generated.map(({ score }) => score.unigram.percentile)),
    bigram: percentiles(generated.map(({ score }) => score.bigram.percentile)),
    trigram: percentiles(generated.map(({ score }) => score.trigram.percentile)),
    rarePair: share(symbols.filter(phones => scorer.rarePairs(phones).length).length, generated.length),
    referenceRarePair: share(scorer.referenceRarePairs, rows.length),
    realPronunciation: share(symbols.filter(scorer.isPronunciation).length, generated.length),
    realSpelling: share(generated.filter(({ spelling }) => scorer.isSpelling(spelling)).length, generated.length),
    duplicatePhones: share(generated.length - new Set(generated.map(({ phones }) => phones)).size, generated.length),
  };
  // #555 reported the same figures (`a4.py` and `b1.py` in archive/issue-555-selection-strategy), but `b1.py`
  // ranked trigrams and matched dictionary pronunciations against folds 0 to 3 only.
  assert.deepEqual(summary, {
    unigram: { median: 45.954692556634306, below10: summary.unigram.below10 },
    bigram: { median: 27.762237762237763, below10: share(11198, 45902) },
    trigram: { median: 5.741279069767442, below10: share(27234, 45902) },
    rarePair: share(3233, 45904), referenceRarePair: share(488, 45904),
    realPronunciation: share(2269, 45904), realSpelling: share(1578, 45904), duplicatePhones: share(45904 - 44132, 45904),
  });
  return { referenceRows: reference.length, generatedRows: generated.length, ...summary, ...(withRootStrata && byRootLength(words)) };
}
