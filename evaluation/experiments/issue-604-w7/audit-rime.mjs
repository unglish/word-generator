import { strict as assert } from "node:assert";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { generateWord } from "../../../src/index.ts";

const variants = ["control", "sameVowel", "sameLength"];
const imported = await Promise.all(
  process.argv.slice(2).map((dir) => import(pathToFileURL(resolve(dir, "src/index.ts")))),
);
const generators = [generateWord, ...imported.map((m) => m.generateWord)];
assert.equal(generators.length, 3);
const rows = JSON.parse(readFileSync("src/core/engines/data/e2-engine-tables-v1.json", "utf8")).rimeByPos;
const attested = {};
for (const pos of ["mono", "final"]) attested[pos] = new Set(rows[pos].map((r) => r.outcome));
const tallies = () => ({
  count: 0,
  unattested: 0,
  rimes: {},
  changed: 0,
  differentAttempt: 0,
  fallback: 0,
  attempts: 0,
  changedWhenAttested: 0,
  missingFixed: 0,
  sameIndexOnFix: 0,
  sameCodaLengthOnFix: 0,
  missingIntroduced: 0,
  missingRetained: 0,
  mpt: 0,
  longMpt: 0,
  distinct: 0,
});
const summary = Object.fromEntries(variants.map((v) => [v, tallies()]));
const distinct = variants.map(() => new Set());
const long = new Set(["i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"]);
const caseRows = [];
const draw = (generate, seed) => {
  const w = generate({ seed, trace: true });
  const t = w.trace,
    s = t.selection;
  const raw = t.stages.find((stage) => stage.name === "engineDraws").after;
  const { nucleus, coda } = raw.at(-1);
  const rime = nucleus.concat(coda).join(" ");
  const missing = !attested[raw.length === 1 ? "mono" : "final"].has(rime);
  if (seed % 1000 === 0 || missing) {
    const plain = generate({ seed });
    assert.equal(plain.written.clean, w.written.clean);
    assert.equal(plain.pronunciation, w.pronunciation);
  }
  return {
    spelling: w.written.clean,
    ipa: w.pronunciation,
    rime,
    coda: coda.length,
    missing,
    attempts: s.attemptsExecuted,
    winner: s.selectedAttempt,
    fallback: s.status === "fallback",
    mpt: coda.join(" ") === "m p t",
    key: t.random.key,
    repairs: t.repairs.map((r) => r.rule),
    affixes: [t.morphology?.prefix, t.morphology?.suffix],
  };
};
for (let seed = 3000000; seed < 3200000; seed++) {
  const words = generators.map((g) => draw(g, seed));
  const a = words[0];
  for (const [i, w] of words.entries()) {
    const r = summary[variants[i]];
    r.count++;
    assert.equal(w.key, a.key);
    assert(w.attempts <= 20 && w.winner < w.attempts);
    if (w.missing) {
      r.unattested++;
      r.rimes[w.rime] = (r.rimes[w.rime] ?? 0) + 1;
    }
    distinct[i].add(w.spelling);
    const changed = w.spelling !== a.spelling || w.ipa !== a.ipa;
    r.changed += Number(changed);
    r.changedWhenAttested += Number(!a.missing && changed);
    r.differentAttempt += Number(w.winner !== a.winner);
    r.attempts += w.attempts;
    r.fallback += Number(w.fallback);
    r.mpt += Number(w.mpt);
    r.longMpt += Number(w.mpt && long.has(w.rime.split(" ")[0]));
    if (a.missing && !w.missing) {
      r.missingFixed++;
      r.sameIndexOnFix += Number(w.winner === a.winner);
      r.sameCodaLengthOnFix += Number(w.coda === a.coda);
    }
    r.missingRetained += Number(a.missing && w.missing);
    r.missingIntroduced += Number(!a.missing && w.missing);
  }
  if (words.some((w) => w.missing || w.spelling !== a.spelling || w.ipa !== a.ipa))
    caseRows.push({ seed, words });
  if ((seed + 1) % 25000 === 0)
    console.log(
      seed + 1 - 3000000,
      variants.map((v) => summary[v].unattested),
    );
}
for (const [i, v] of variants.entries()) summary[v].distinct = distinct[i].size;
writeFileSync("audit-rime.json", JSON.stringify(summary, null, 2) + "\n");
writeFileSync("audit-cases.jsonl", caseRows.map((c) => JSON.stringify(c)).join("\n") + "\n");
console.log(summary);
