/**
 * Isolated one-cell calibration and out-of-fit development check.
 * Usage: bun refit.mjs fresh-output-directory.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import "../../../../src/core/engines/sound-first.ts";
import { registerRootEngine } from "../../../../src/core/engines/registry.ts";
import { soundFirstConfigFromLanguage } from "../../../../src/core/engines/language-adapters.ts";
import { createSoundFirstEngine } from "../../../../src/core/engines/sound-first-engine.ts";
import { loadSoundFirstTables } from "../../../../src/core/engines/sound-first-data.ts";
import { loadFittedEngineTables } from "../../../../src/core/engines/fitted-data.ts";
import { createGenerator, createSeededRng, englishConfig } from "../../../../src/index.ts";
import { cmuLegacyEnglishAdapter } from "../../../corpus/variety-adapter.ts";
import { countNeighborEvents } from "../../../corpus/fit-tables.ts";
import { loadReference, projectSurface } from "../../../quality/uci/reference.ts";
import { fitUci } from "../../../quality/uci/scorer.ts";
import { fitMembership } from "../../../quality/uci/guide.ts";

const out = process.argv[2];
if (!out) throw Error("Expected a fresh output directory");
mkdirSync(out);
const repo = fileURLToPath(new URL("../../../../", import.meta.url));
const protocol = JSON.parse(readFileSync(join(repo, "evaluation/quality/protocol.json")));
const profiles = protocol.profiles.filter((x) =>
  ["text-default", "lexicon-default", "lexicon-bare"].includes(x.id),
);
const lex = profiles.find((x) => x.id === "lexicon-bare"),
  text = profiles.find((x) => x.id === "text-default");
profiles.push({ ...text, id: "text-bare", options: { mode: "text", morphology: false } });
const size = protocol.wordsPerReplicate;
const phone = "aɪ";
const inputTables = loadFittedEngineTables();
const families = ["phonemes", "vowelNext", "previousVowel", "interlude"];
const rootReference = JSON.parse(
  gunzipSync(
    execFileSync("git", [
      "-C",
      repo,
      "show",
      "archive/issue-555-e2:evaluation/experiments/e2-vowel-neighbor-fit/counts-surface.json.gz",
    ]),
  ),
).neighbor;
const surfaceRef = await loadReference(),
  uci = fitUci(surfaceRef.descriptor, surfaceRef.rows),
  guide = fitMembership(surfaceRef.rows, surfaceRef.spellings);
const input = { ...englishConfig, rootEngine: "sound-first" };
const current = createGenerator(input);
const off = createGenerator({ ...input, experimentalWrittenTargeting: "off" });
const respell = createGenerator({ ...input, experimentalWrittenTargeting: "respell" });

function empty() {
  return { multi: 0, eligible: 0, count: 0, expected: 0 };
}
function add(stats, syllables) {
  if (syllables.length < 2) return;
  stats.multi++;
  const s = syllables[0],
    sound = (p) => p?.sound ?? p;
  const context = "init|" + (sound(s.onset.at(-1)) ?? "#");
  const rows = inputTables.nucleusByOnset[context];
  if (!rows) return;
  stats.eligible++;
  stats.count += Number(sound(s.nucleus[0]) === phone);
  stats.expected +=
    (rows.find((r) => r.outcome === phone)?.weight ?? 0) / rows.reduce((n, r) => n + r.weight, 0);
}
function merge(target, source) {
  for (const field of Object.keys(source)) target[field] += source[field];
}
function report(s) {
  return {
    ...s,
    share: s.count / s.eligible,
    expectedShare: s.expected / s.eligible,
    difference: (s.count - s.expected) / s.eligible,
  };
}

const estimates = {},
  sum = Object.fromEntries(["control", "first", "off", "respell"].map((k) => [k, empty()]));
for (const seed of lex.seeds.development.slice(0, 3)) {
  const cell = Object.fromEntries(Object.keys(sum).map((k) => [k, empty()]));
  for (const [arm, g] of [
    ["control", current],
    ["off", off],
    ["respell", respell],
  ]) {
    const rand = createSeededRng(seed);
    for (let i = 0; i < size; i++) {
      const w = g.generateWord({ ...lex.options, rand, trace: arm === "off" });
      add(cell[arm], w.lexical.root);
      if (arm === "off") add(cell.first, w.trace.writtenTargeting.attempts[0].root);
    }
  }
  for (const k of Object.keys(sum)) merge(sum[k], cell[k]);
  estimates[seed] = Object.fromEntries(Object.entries(cell).map(([k, v]) => [k, report(v)]));
  console.error("calibration", seed);
}
const calibration = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, report(v)]));
const odds = (p) => p / (1 - p);
const ratio = odds(calibration.respell.expectedShare) / odds(calibration.respell.share);
const multiplier = Math.max(0.8, Math.min(1.25, ratio));
const firstExcessOnEverySeed = Object.values(estimates).every((s) => s.first.difference > 0);
const chooserExcessOnEverySeed = Object.values(estimates).every(
  (s) =>
    s.respell.difference > 0 &&
    s.respell.difference > s.control.difference &&
    s.respell.difference > s.first.difference,
);
const result = {
  version: 1,
  phone,
  scope: "init|* exact and class onset-to-nucleus rows; one multiplier",
  size,
  estimates,
  calibration,
  firstExcessOnEverySeed,
  chooserExcessOnEverySeed,
  ratio,
  multiplier,
  confirmation: {},
};
writeFileSync(join(out, "refit.json"), JSON.stringify(result, null, 2) + "\n");
if (!chooserExcessOnEverySeed) {
  console.log(
    "Chooser-induced excess failed to replicate in all three discovery streams; calibration stopped.",
  );
  process.exit(0);
}
const leased = structuredClone(inputTables);
for (const tbl of [leased.nucleusByOnset, leased.nucleusByOnsetClass])
  for (const [context, choices] of Object.entries(tbl))
    if (context.startsWith("init|"))
      for (const row of choices) if (row.outcome === phone) row.weight *= multiplier;
registerRootEngine({
  id: "sound-first",
  configFromLanguage(language) {
    return { ...soundFirstConfigFromLanguage(language, loadSoundFirstTables()), model: leased };
  },
  create: createSoundFirstEngine,
});
// All comparison generators already own an independent runtime built from the original tables.
const calibrated = createGenerator({ ...input, experimentalWrittenTargeting: "respell" });
function state() {
  return {
    cell: empty(),
    first: empty(),
    tables: Object.fromEntries(families.map((k) => [k, { counts: {}, total: 0 }])),
    projected: 0,
    ranked: 0,
    rankSum: 0,
    rare: 0,
  };
}
function consume(s, w) {
  add(s.cell, w.lexical.root);
  add(s.first, w.trace.writtenTargeting.attempts[0].root);
  countNeighborEvents(s.tables, cmuLegacyEnglishAdapter.mapGenerated({ syllables: w.lexical.root }), 1);
  const p = projectSurface(w);
  if (p.kind !== "projected") return;
  s.projected++;
  s.rare += Number(guide.rarePairs(p.phones).length > 0);
  const rank = uci.score(p.phones).bigram.percentile;
  if (rank === null) return;
  s.ranked++;
  s.rankSum += rank;
}
function tv(a, b) {
  const keys = new Set([...Object.keys(a.counts), ...Object.keys(b.counts)]);
  return (
    [...keys].reduce(
      (sum, k) => sum + Math.abs((a.counts[k] ?? 0) / a.total - (b.counts[k] ?? 0) / b.total),
      0,
    ) / 2
  );
}
function armSummary(s) {
  return {
    cell: report(s.cell),
    first: report(s.first),
    tables: Object.fromEntries(families.map((k) => [k, tv(s.tables[k], rootReference[k])])),
    projected: s.projected,
    ranked: s.ranked,
    pairPercentileMean: s.rankSum / s.ranked,
    rare: s.rare,
    rareRate: s.rare / s.projected,
  };
}
for (const profile of profiles) {
  const sets = {};
  for (const seed of profile.seeds.development.slice(3)) {
    const rand = createSeededRng(seed),
      other = createSeededRng(seed);
    const data = [state(), state()];
    let changed = 0;
    const digest = [createHash("sha256"), createHash("sha256")];
    for (let draw = 0; draw < size; draw++) {
      const before = respell.generateWord({ ...profile.options, rand, trace: true }),
        after = calibrated.generateWord({ ...profile.options, rand: other, trace: true });
      const words = [before, after];
      for (const [i, word] of words.entries()) {
        consume(data[i], word);
        digest[i].update(word.written.clean + "|" + word.pronunciation + "\n");
      }
      changed += Number(
        before.written.clean !== after.written.clean || before.pronunciation !== after.pronunciation,
      );
    }
    sets[seed] = {
      before: armSummary(data[0]),
      after: armSummary(data[1]),
      changed,
      fingerprints: digest.map((d) => d.digest("hex")),
    };
    console.error("development confirmation", profile.id, seed);
  }
  result.confirmation[profile.id] = sets;
  writeFileSync(join(out, "refit.json"), JSON.stringify(result, null, 2) + "\n");
}
