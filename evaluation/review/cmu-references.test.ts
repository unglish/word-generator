import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { expect, it } from "vitest";
import { scoreArpabetWords } from "../../src/phonotactic/score.js";
import { parseCmuRecords, selectCompatibleCmu } from "../corpus/cmu.js";
import { countPhoneTransitions, createReference, scoreSelectedEntries } from "../corpus/cmu-references.js";
import { canonicalJson, jsonDigest } from "../corpus/identity.js";
import { buildJointReference, JOINT_ENTRY_DIGEST, JOINT_REFERENCE_DIGEST, type JointReference } from "../corpus/joint.js";

const published: JointReference = JSON.parse(gunzipSync(readFileSync(
  resolve("evaluation/experiments/cmu-matched-reference/reference.json.gz"))).toString("utf8")).artifact.reference;
const select = (text: string) => selectCompatibleCmu(parseCmuRecords(text)).entries;

it("names the published reference that every build must reproduce", () => {
  expect(jsonDigest(published)).toBe(JOINT_REFERENCE_DIGEST);
  expect(published.population).toMatchObject({ accepted: 117485, entryDigest: JOINT_ENTRY_DIGEST });
});

it("counts letters, lengths, phones and stress once per selected spelling", () => {
  const { characters, lengths, phones, population } = buildJointReference("cat K AE1 T\ncat(2) K AH0 T\nabout AH0 B AW1 T\nhmm HH M\n");
  expect(population).toMatchObject({ accepted: 2, excluded: { alternate_pronunciation: 1, no_vowel: 1 } });
  expect(characters.letters).toEqual({ total: 8, counts: { c: 1, a: 2, t: 2, b: 1, o: 1, u: 1 } });
  expect(characters.trigrams.counts).toEqual({ cat: 1, abo: 1, bou: 1, out: 1 });
  expect(lengths.bySyllables).toEqual({
    1: { written: { total: 1, counts: { 3: 1 } }, phones: { total: 1, counts: { 3: 1 } } },
    2: { written: { total: 1, counts: { 5: 1 } }, phones: { total: 1, counts: { 4: 1 } } },
  });
  expect(phones.native.counts).toEqual({ K: 1, AE1: 1, T: 2, AH0: 1, B: 1, AW1: 1 });
  expect(phones.base.counts.AH).toBe(1);
  expect(phones.stressPatterns.counts).toEqual({ 1: 1, "0 1": 1 });
});

it("writes each reference with the population it counts, and a digest of its contents", async () => {
  const entries = select("a AH0\n");
  for (const kind of ["length", "phoneme", "transition", "score"] as const) {
    const { digest, artifact } = await createReference(kind, published, entries);
    expect(digest).toBe(jsonDigest(artifact));
    expect(artifact).toMatchObject({ source: published.source, population: published.population, policy: "cmu-ascii-first-v1",
      license: { path: "evaluation/review/wordlikeness/artifacts/CMUDICT-LICENSE.txt" } });
  }
  const { artifact } = await createReference("phoneme", published, entries);
  expect(artifact).toMatchObject({ phones: { comparison: { mapped: { total: 742333 }, unmapped: { total: 0 } } } });
});

it("counts neighbouring phones inside each word and at its edges, with and without stress", () => {
  const { native, base, ...rest } = countPhoneTransitions(select("a AH0 ER0\nb AH1 ER1\nc AH2 ER2\nd T T AH0\n"));
  expect(rest).toMatchObject({ entries: 4, phoneEvents: 9 });
  expect(native.counts.AH0).toEqual({ ER0: 1, "#": 1 });
  expect(native.counts.T).toEqual({ T: 1, AH0: 1 });
  expect(base.counts.AH).toEqual({ ER: 3, "#": 1 });
  expect(base.counts["#"]).toEqual({ AH: 3, T: 1 });
  expect(base.rowTotals).toEqual({ "#": 4, AH: 4, ER: 3, T: 2 });
  expect([native.total, base.total]).toEqual([13, 13]);
  expect(base.vocabulary).toEqual(["#", "AH", "ER", "T"]);
});

it("keeps every score row in source order, and the scorer's own averages plus a maximum", () => {
  const entries = select("same BAD\nSAME S EY1 M\ncat K AE1 T\nyes Y EH1 S\n");
  const batch = scoreArpabetWords(["S EY M", "K AE T", "Y EH S"]);
  const { rows, summary, transitionEvents } = scoreSelectedEntries(entries);
  expect(rows.map(({ ordinal, line, spelling, arpabet }) => [ordinal, line, spelling, arpabet]))
    .toEqual([[0, 2, "same", "S EY M"], [1, 3, "cat", "K AE T"], [2, 4, "yes", "Y EH S"]]);
  expect(rows.map(({ total, perTransition }) => [total, perTransition])).toEqual(batch.words.map(({ score, perBigram }) => [score, perBigram]));
  expect(transitionEvents).toBe(12);
  expect(summary.total).toEqual({ ...batch.total, max: Math.max(...batch.words.map(({ score }) => score)) });
});

it("has stable JSON identities and refuses silent JSON loss", () => {
  expect(jsonDigest({ b: 2, a: 1 })).toBe(jsonDigest({ a: 1, b: 2 }));
  for (const value of [NaN, Infinity, undefined, { a: undefined }, new Set([1])]) expect(() => canonicalJson(value)).toThrow();
});

it("refuses a dictionary other than the pinned one, and names its arguments when they are missing", async () => {
  const directory = await mkdtemp(join(tmpdir(), "cmu-references-"));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, ["--import", "tsx", "evaluation/corpus/cmu-references.ts", ...args], { encoding: "utf8" });
  try {
    const source = join(directory, "wrong.dict"), out = join(directory, "out.json");
    await writeFile(source, "cat K AE1 T\n");
    expect(run("length", "--source", source, "--out", out).stderr).toContain("differs from the pinned file");
    await expect(readFile(out)).rejects.toThrow(/ENOENT/);
    expect(run("words", "--source", source, "--out", out).stderr).toContain("Use length|phoneme|transition|score --source PINNED_CMU");
  } finally { await rm(directory, { recursive: true }); }
});
