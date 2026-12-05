/**
 * Usage from anywhere: bun assess.mjs projections-directory fresh-output-directory.
 * All paths besides those two inputs resolve against the pinned experiment checkout.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createGunzip, gunzipSync, gzipSync } from "node:zlib";
import { countNeighborEvents, fitIdentity } from "../../../corpus/fit-tables.ts";
import { cmuLegacyEnglishAdapter } from "../../../corpus/variety-adapter.ts";
import { loadReference, projectSurface } from "../../../quality/uci/reference.ts";
import { fitUci } from "../../../quality/uci/scorer.ts";
import { fitMembership } from "../../../quality/uci/guide.ts";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const rootObject = "archive/issue-555-e2:evaluation/experiments/e2-vowel-neighbor-fit/counts-surface.json.gz";
const rootBytes = gunzipSync(execFileSync("git", ["-C", repo, "show", rootObject]));
const rootSha = createHash("sha256").update(rootBytes).digest("hex");
if (rootSha !== "26250b52492d0f6cf14920db98ff6d8e6552438c971b3c5f825ad00a690fc306")
  throw Error("Unexpected root reference");
const corpus = JSON.parse(rootBytes);
const reference = await loadReference();
const scorer = fitUci(reference.descriptor, reference.rows);
const membership = fitMembership(reference.rows, reference.spellings);

const [inputDirectory, outputDirectory, follow] = process.argv.slice(2);
if (follow && follow !== "--follow") throw Error("Unknown option " + follow);
if (!inputDirectory || !outputDirectory) throw Error("Expected projections and output directory arguments");
mkdirSync(outputDirectory);
const rawFamilies = ["phonemes", "vowelNext", "previousVowel", "interlude"];
const selected = ["control", "noTarget", "respell"];
const armNames = ["firstProposal", ...selected];
const comparisons = [
  ["control", "noTarget"],
  ["control", "respell"],
  ["noTarget", "respell"],
];
const allComparisons = [...comparisons, ...selected.map((arm) => ["firstProposal", arm])];

function newTables() {
  return Object.fromEntries(rawFamilies.map((k) => [k, { total: 0, counts: Object.create(null) }]));
}
function slots(rows) {
  if (!Array.isArray(rows) || !rows.length) throw Error("Missing syllables " + JSON.stringify(rows));
  return {
    syllables: rows.map((s) => {
      const out = { stress: s.stress };
      for (const pos of ["onset", "nucleus", "coda"]) {
        if (!Array.isArray(s[pos])) throw Error("Missing syllable slot");
        out[pos] = s[pos].map((phone) => (typeof phone === "string" ? { sound: phone } : phone));
        if (out[pos].some((p) => typeof p.sound !== "string")) throw Error("Missing segment");
      }
      return out;
    }),
  };
}
function observed(arm) {
  return slots(arm.root.syllables ?? arm.root);
}
function rootKey(word) {
  return JSON.stringify(
    word.syllables.map((s) => [
      s.stress ?? "",
      ...["onset", "nucleus", "coda"].map((pos) => s[pos].map((p) => p.sound)),
    ]),
  );
}
function countMap(target, key, value = 1) {
  target[key] = (target[key] ?? 0) + value;
}
function mergeTables(target, source) {
  for (const k of rawFamilies) {
    target[k].total += source[k].total;
    for (const [key, value] of Object.entries(source[k].counts)) countMap(target[k].counts, key, value);
  }
}
function totalVariation(a, b) {
  if (!a.total || !b.total) throw Error("Empty histogram");
  let distance = 0;
  for (const key of new Set([...Object.keys(a.counts), ...Object.keys(b.counts)])) {
    distance += Math.abs((a.counts[key] ?? 0) / a.total - (b.counts[key] ?? 0) / b.total);
  }
  return distance / 2;
}
function tableDistances(a, b) {
  return Object.fromEntries(rawFamilies.map((k) => [k, totalVariation(a[k], b[k])]));
}
function median(values) {
  if (!values.length) return null;
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}
function emptyArm() {
  return { tables: newTables(), projected: 0, rare: 0, percentiles: [], pairTokens: {}, pairTotal: 0 };
}
function emptyPair() {
  return {
    rootChanged: 0,
    sameMappedPhones: 0,
    sameCV: 0,
    sameSpellingAndMappedPhones: 0,
    projected: 0,
    rareGained: 0,
    rareLost: 0,
    pairPercentileDeltas: [],
    higher: 0,
    lower: 0,
  };
}
function sample() {
  return {
    draws: 0,
    arms: Object.fromEntries(armNames.map((k) => [k, emptyArm()])),
    pairs: Object.fromEntries(allComparisons.map(([a, b]) => [a + "To" + b, emptyPair()])),
  };
}
function surface(arm) {
  const result = projectSurface(slots(arm.surfaceSyllables));
  if (result.kind !== "projected") return null;
  const { phones } = result;
  return {
    phones,
    percentile: scorer.score(phones).bigram.percentile,
    rare: membership.rarePairs(phones).length > 0,
  };
}
function record(batch, row) {
  const rootPhones = {},
    shapes = {},
    spellings = {},
    roots = {},
    surfaces = {},
    mapped = new Map(),
    cached = new Map();
  for (const name of armNames) {
    const arm = name === "firstProposal" ? row.firstProposal : row.arms[name];
    if (!arm || (name === "firstProposal" && arm.index !== 0)) throw Error("Missing paired arm " + name);
    const state = batch.arms[name];
    const word = observed(arm);
    const key = rootKey(word);
    roots[name] = key;
    if (!mapped.has(key)) mapped.set(key, cmuLegacyEnglishAdapter.mapGenerated(word));
    const phones = mapped.get(key);
    countNeighborEvents(state.tables, phones, 1);
    rootPhones[name] = phones.map(fitIdentity).join(" ");
    shapes[name] = phones.map((p) => (p.kind === "vowel" ? "V" : "C")).join("");
    spellings[name] = arm.word;
    if (name === "firstProposal") continue;
    const surfaceKey = JSON.stringify(arm.surfaceSyllables);
    if (!cached.has(surfaceKey)) cached.set(surfaceKey, surface(arm));
    const measurement = cached.get(surfaceKey);
    surfaces[name] = measurement;
    if (!measurement) continue;
    state.projected++;
    if (measurement.rare) state.rare++;
    if (measurement.percentile !== null) state.percentiles.push(measurement.percentile);
    for (let i = 1; i < measurement.phones.length; i++) {
      countMap(state.pairTokens, measurement.phones[i - 1] + " " + measurement.phones[i]);
      state.pairTotal++;
    }
  }
  for (const [a, b] of allComparisons) {
    const pair = batch.pairs[a + "To" + b];
    if (roots[a] !== roots[b]) pair.rootChanged++;
    if (shapes[a] === shapes[b]) pair.sameCV++;
    if (rootPhones[a] === rootPhones[b]) {
      pair.sameMappedPhones++;
      if (a !== "firstProposal" && spellings[a] === spellings[b]) pair.sameSpellingAndMappedPhones++;
    }
    const before = surfaces[a],
      after = surfaces[b];
    if (!before || !after) continue;
    pair.projected++;
    if (!before.rare && after.rare) pair.rareGained++;
    if (before.rare && !after.rare) pair.rareLost++;
    if (before.percentile === null || after.percentile === null) continue;
    const delta = after.percentile - before.percentile;
    pair.pairPercentileDeltas.push(delta);
    if (delta > 0) pair.higher++;
    if (delta < 0) pair.lower++;
  }
  batch.draws++;
}
function combine(pool, batch) {
  pool.draws += batch.draws;
  for (const name of armNames) {
    const a = pool.arms[name],
      b = batch.arms[name];
    mergeTables(a.tables, b.tables);
    for (const k of ["projected", "rare", "pairTotal"]) a[k] += b[k];
    for (const [key, n] of Object.entries(b.pairTokens)) countMap(a.pairTokens, key, n);
    a.percentiles.push(...b.percentiles);
  }
  for (const [key, p] of Object.entries(batch.pairs)) {
    const target = pool.pairs[key];
    for (const k of [
      "projected",
      "rootChanged",
      "sameMappedPhones",
      "sameCV",
      "sameSpellingAndMappedPhones",
      "rareGained",
      "rareLost",
      "higher",
      "lower",
    ])
      target[k] += p[k];
    target.pairPercentileDeltas.push(...p.pairPercentileDeltas);
  }
}
function summarize(batch) {
  const { arms } = batch;
  const root = Object.fromEntries(
    armNames.map((name) => [
      name,
      {
        totals: Object.fromEntries(rawFamilies.map((f) => [f, arms[name].tables[f].total])),
        tvToEnglish: tableDistances(arms[name].tables, corpus.neighbor),
        tvToFirstProposal: tableDistances(arms[name].tables, arms.firstProposal.tables),
      },
    ]),
  );
  const surface = Object.fromEntries(
    selected.map((name) => {
      const a = arms[name];
      return [
        name,
        {
          projected: a.projected,
          withPercentile: a.percentiles.length,
          pairPercentileMedian: median(a.percentiles),
          rare: a.rare,
          rareRate: a.rare / a.projected,
          tokens: a.pairTotal,
        },
      ];
    }),
  );
  const result = {};
  for (const [a, b] of allComparisons) {
    const key = a + "To" + b,
      pair = batch.pairs[key];
    const out = {
      rootChanged: pair.rootChanged,
      sameMappedPhones: pair.sameMappedPhones,
      sameCV: pair.sameCV,
      sameSpellingAndMappedPhones: a === "firstProposal" ? null : pair.sameSpellingAndMappedPhones,
      rootTv: tableDistances(arms[a].tables, arms[b].tables),
      rootEnglishTvDelta: Object.fromEntries(
        rawFamilies.map((f) => [f, root[b].tvToEnglish[f] - root[a].tvToEnglish[f]]),
      ),
    };
    if (a !== "firstProposal") {
      const deltas = pair.pairPercentileDeltas;
      const keys = new Set([...Object.keys(arms[a].pairTokens), ...Object.keys(arms[b].pairTokens)]);
      const tokenDeltas = [...keys]
        .map((token) => {
          const left = (arms[a].pairTokens[token] ?? 0) / arms[a].pairTotal,
            right = (arms[b].pairTokens[token] ?? 0) / arms[b].pairTotal;
          return { token, before: left, after: right, delta: right - left };
        })
        .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || x.token.localeCompare(y.token));
      Object.assign(out, {
        pairedSurfaces: pair.projected,
        rareGained: pair.rareGained,
        rareLost: pair.rareLost,
        rareRateDelta: (pair.rareGained - pair.rareLost) / pair.projected,
        pairedRanks: deltas.length,
        pairPercentileDeltaMean: deltas.length ? deltas.reduce((x, y) => x + y, 0) / deltas.length : null,
        pairPercentileDeltaMedian: median(deltas),
        higher: pair.higher,
        lower: pair.lower,
        surfacePairsTv: tokenDeltas.reduce((n, x) => n + Math.abs(x.delta), 0) / 2,
        largestTokenShares: tokenDeltas.slice(0, 6),
      });
    }
    result[key] = out;
  }
  return { draws: batch.draws, root, surface, comparisons: result };
}

const protocol = JSON.parse(readFileSync(join(repo, "evaluation/quality/protocol.json")));
const profileSeeds = Object.fromEntries(
  protocol.profiles.filter((x) => x.id !== "monosyllables-bare").map((x) => [x.id, x.seeds.development]),
);
profileSeeds["text-bare"] = profileSeeds["text-default"];
const output = {
  sources: {
    rootObject,
    rootSha,
    rootObservations: corpus.observations,
    rootTypes: corpus.roots,
    surfaceReference: reference.descriptorSha256,
    surfaceRows: reference.rows.length,
    referenceRare: membership.referenceRarePairRate,
  },
  profiles: {},
};
const frequencies = {};
for (const [profile, seeds] of Object.entries(profileSeeds)) {
  const pool = sample(),
    perSeed = {};
  for (const seed of seeds) {
    const file = join(inputDirectory, profile + "-" + seed + ".jsonl.gz");
    if (follow) {
      const deadline = Date.now() + 20 * 60 * 1000;
      while (!existsSync(file) && Date.now() < deadline) await delay(1000);
    }
    const batch = sample();
    const lines = createInterface({
      input: createReadStream(file).pipe(createGunzip()),
      crlfDelay: Infinity,
    });
    for await (const line of lines) {
      const row = JSON.parse(line);
      if (row.profile !== profile || row.seed !== seed || row.draw !== batch.draws)
        throw Error("Unexpected coordinate in " + file);
      record(batch, row);
    }
    if (batch.draws !== protocol.wordsPerReplicate) throw Error("Incomplete stream " + file);
    combine(pool, batch);
    perSeed[seed] = summarize(batch);
    console.error(profile, seed, batch.draws);
  }
  output.profiles[profile] = { pooled: summarize(pool), perSeed };
  console.error(profile, JSON.stringify(output.profiles[profile].pooled.surface));
  frequencies[profile] = Object.fromEntries(
    armNames.map((name) => [
      name,
      { root: pool.arms[name].tables, surfacePairCounts: pool.arms[name].pairTokens },
    ]),
  );
}
writeFileSync(join(outputDirectory, "summary.json"), JSON.stringify(output, null, 2) + "\n");
writeFileSync(join(outputDirectory, "pooled-counts.json.gz"), gzipSync(JSON.stringify(frequencies) + "\n"));
