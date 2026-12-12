import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { strict as assert } from "node:assert";
import { loadReference } from "../../quality/uci/reference.ts";
import { fitMembership } from "../../quality/uci/guide.ts";
import { fitUci } from "../../quality/uci/scorer.ts";
import { arms } from "./arms.mjs";

const protocol = JSON.parse(readFileSync(new URL("../../quality/protocol.json", import.meta.url)));
const reference = await loadReference();
const scorer = fitUci(reference.descriptor, reference.rows);
const membership = fitMembership(reference.rows, reference.spellings);
const real = new Map(reference.spellings.map((s, i) => [s, reference.rows[i].join(" ")]));
const median = (values) => {
  const a = values.filter((n) => n != null).sort((a, b) => a - b);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
};
const hash = (value) => createHash("sha256").update(value).digest("hex");
const report = {},
  ballot = [],
  key = [],
  sample = [],
  saves = [];
for (const profile of protocol.profiles.slice(0, 2)) {
  const rows = [],
    streams = [];
  for (const seed of profile.seeds.development) {
    const raw = gunzipSync(readFileSync(profile.id + "-" + seed + ".jsonl.gz"));
    const batch = raw
      .toString()
      .trim()
      .split("\n")
      .map((s) => JSON.parse(s));
    assert.equal(batch.length, protocol.wordsPerReplicate);
    for (const row of batch) {
      const cached = new Map();
      for (const w of row.words) {
        if (!cached.has(w.phones)) {
          const p = w.phones.split(" ");
          cached.set(w.phones, {
            quality: scorer.score(p).bigram.percentile,
            rare: membership.rarePairs(p).length > 0,
          });
        }
        Object.assign(w, cached.get(w.phones));
      }
      rows.push(row);
    }
    streams.push({ seed, sha256: hash(raw), byPolicy: summarize(batch) });
    sample.push({
      profile: profile.id,
      seed,
      draws: batch.slice(0, 40).map(({ key, words }) => [key, ...words.map((w) => [w.spelling, w.ipa])]),
    });
  }
  function summarize(data) {
    return Object.fromEntries(
      arms.map((arm, i) => {
        const words = data.map((r) => r.words[i]);
        const count = (f) => words.filter(f).length;
        const sum = (k) => words.reduce((s, w) => s + w[k], 0);
        const monos = words.filter((w) => w.n === 1 && w.template === "bare");
        const short = monos.map((w) => w.spelling.length);
        return [
          arm,
          {
            words: words.length,
            affixed: count((w) => w.template !== "bare"),
            mono: monos.length,
            letters: Array.from({ length: 10 }, (_, j) => short.filter((l) => l === j).length),
            changes: count((w, j) => w.spelling !== data[j].words[0].spelling),
            newSounds: count((w, j) => w.root !== data[j].words[0].root),
            firstEligible: count(
              (w, j) => data[j].words[2].fallback === false && w.winner === data[j].words[2].winner,
            ),
            attempts: sum("attempts"),
            calls: sum("calls"),
            vetoes: sum("vetoes"),
            fallback: count((w) => w.fallback),
            laterSpelling: count((w) => w.retry > 0),
            distinct: new Set(words.map((w) => w.spelling)).size,
            dictionary: count((w) => real.has(w.spelling)),
            matching: count((w) => real.get(w.spelling) === w.phones),
            unseen: count((w) => w.unseen),
            rarePairs: count((w) => w.rare),
            pairMedian: median(words.map((w) => w.quality)),
            ch: count((w) => w.ch),
            unusualStart: count((w) => /^(ps|pf|kh|gn)/.test(w.spelling)),
          },
        ];
      }),
    );
  }
  report[profile.id] = { pooled: summarize(rows), streams };
  const taken = new Set();
  for (const [a, b] of [
    [0, 4],
    [0, 2],
    [0, 3],
    [4, 2],
    [4, 3],
    [2, 3],
  ]) {
    const candidates = rows
      .filter(
        (r) =>
          !taken.has(r.key) &&
          r.words[a].spelling !== r.words[b].spelling &&
          (!profile.options.morphology || [a, b].every((k) => r.words[k].template !== "bare")),
      )
      .map((row) => ({ row, digest: hash("W7-pairs-" + a + "-" + b + "-" + row.key) }))
      .sort((x, y) => (x.digest < y.digest ? -1 : 1));
    assert(candidates.length >= 2);
    const flip = parseInt(candidates[0].digest.slice(-1), 16) % 2;
    for (const [position, { row, digest }] of candidates.slice(0, 2).entries()) {
      taken.add(row.key);
      const sides = position === flip ? [a, b] : [b, a];
      ballot.push({ order: digest, sides: sides.map((i) => row.words[i].spelling) });
      key.push({
        order: digest,
        profile: profile.id,
        seed: row.seed,
        index: row.index,
        key: row.key,
        sides: sides.map((i) => ({ policy: arms[i], ...row.words[i] })),
      });
    }
  }
  const found = rows.filter(
    (r) =>
      r.words[3].retry > 0 &&
      r.words[3].root === r.words[2].root &&
      r.words[0].root !== r.words[2].root &&
      (!profile.options.morphology || r.words[3].template !== "bare"),
  );
  saves.push(...found.slice(0, 4));
}
const sorted = (a) => a.sort((x, y) => (x.order < y.order ? -1 : 1));
for (const [name, data] of Object.entries({
  report,
  blind: sorted(ballot).map((b) => b.sides),
  key: sorted(key),
  sample,
  saves,
})) {
  writeFileSync(name + ".json", JSON.stringify(data, null, 2) + "\n");
}
for (const [name, { pooled }] of Object.entries(report)) console.log(name, JSON.stringify(pooled));

assert.equal(ballot.length, 24);
const html = readFileSync(new URL("./ballot.template.html", import.meta.url), "utf8");
const stats = [
  ["Current", "current"],
  ["Relax earlier", "moderate"],
  ["Sounds only", "off"],
  ["Respell", "respell"],
].map(([name, arm]) => {
  const m = report["lexicon-bare"].pooled[arm];
  return [name, (m.letters[2] + m.letters[3]) / m.mono];
});
stats.push(["Dictionary", (61 + 577) / 6846]);
writeFileSync(
  "ballot.html",
  html
    .replace("__PAIRS__", JSON.stringify(sorted(ballot).map((b) => b.sides)))
    .replace("__STATS__", JSON.stringify(stats)),
);
