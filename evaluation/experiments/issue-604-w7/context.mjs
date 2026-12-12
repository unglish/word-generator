import { aligned } from "./reference.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";
import { generateWord } from "../../../src/index.ts";
const trial = await import(pathToFileURL(resolve(process.argv[3], "src/index.ts")));
const rimes = JSON.parse(readFileSync("src/core/engines/data/e2-engine-tables-v1.json")).rimeByPos;
const sets = Object.fromEntries(
  ["mono", "final"].map((pos) => [pos, new Set(rimes[pos].map((x) => x.outcome))]),
);
const long = new Set(["i:", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "u"]);
const bin = (n) => Math.min(n, 4) - 1;
const totals = () => ({
  bins: [0, 0, 0, 0],
  medialKS: 0,
  nasalMedialKS: 0,
  finalLongK: 0,
  finalKS: 0,
  finalRhoticKS: 0,
  missing: {},
  unseen: 0,
  attempts: 0,
  fallback: 0,
});
const [reference, control, candidate] = [totals(), totals(), totals()];
function count(root, stats) {
  const n = root.at(-1).syllable + 1,
    b = bin(n);
  stats.bins[b]++;
  const sounds = root.map((p) => p.sound);
  let anyKS = false,
    anyNasal = false;
  for (let i = 0; i < root.length; i++) {
    if (i + 2 < root.length && sounds[i] === "k" && sounds[i + 1] === "s") {
      anyKS = true;
      if (["ŋ", "n"].includes(sounds[i - 1])) anyNasal = true;
    }
  }
  stats.medialKS += Number(anyKS);
  stats.nasalMedialKS += Number(anyNasal);
  if (sounds.slice(-2).join(" ") === "k s") {
    stats.finalKS++;
    if (sounds.at(-3) === "ɚ") stats.finalRhoticKS++;
  }
  if (n > 1 && sounds.at(-1) === "k" && long.has(sounds.at(-2)) && root.at(-2).stress === "unstressed")
    stats.finalLongK++;
}
for (const row of aligned)
  count(
    row.pairs.flatMap((p) => p.sounds),
    reference,
  );
const inspect = (word, stats) => {
  const t = word.trace,
    s = t.selection;
  const drawn = t.stages.find((s) => s.name === "engineDraws").after;
  const rime = drawn.at(-1).nucleus.concat(drawn.at(-1).coda).join(" ");
  const missing = !sets[drawn.length === 1 ? "mono" : "final"].has(rime);
  if (missing) {
    stats.unseen++;
    stats.missing[rime] = (stats.missing[rime] ?? 0) + 1;
  }
  stats.fallback += Number(s.status === "fallback");
  stats.attempts += s.attemptsExecuted;
  const root = word.lexical.root.flatMap((s, syllable) =>
    ["onset", "nucleus", "coda"].flatMap((slot) =>
      s[slot].map((p) => ({
        sound: p.sound,
        slot,
        syllable,
        stress: s.stress === "ˈ" ? "primary" : s.stress === "ˌ" ? "secondary" : "unstressed",
      })),
    ),
  );
  count(root, stats);
  return {
    word: word.written.clean,
    ipa: word.pronunciation,
    root: root.map((s) => s.sound).join(" "),
    missing,
    rime,
    selected: s.selectedAttempt,
    attempts: s.attemptsExecuted,
    drawn,
    repairs: t.repairs,
    structural: t.structural,
    morphology: t.morphology,
    spelling: t.graphemeSelections.map((g) => [g.phoneme, g.selected]),
  };
};
let changed = 0,
  rootChanged = 0,
  fixes = 0,
  regressions = 0;
const witnesses = [];
for (let seed = 2604000; seed < 2624000; seed++) {
  const opts = { seed, trace: true };
  const a = inspect(generateWord(opts), control),
    b = inspect(trial.generateWord(opts), candidate);
  if (a.word !== b.word || a.ipa !== b.ipa) changed++;
  if (a.root !== b.root) rootChanged++;
  if (a.missing && !b.missing) fixes++;
  if (!a.missing && b.missing) regressions++;
  if (a.missing !== b.missing || [2604199, 2604168, 2604076].includes(seed)) witnesses.push({ seed, a, b });
}
assert.deepEqual(control.bins, candidate.bins);
const result = { reference, control, candidate, changed, rootChanged, fixes, regressions };
console.log(result);
writeFileSync("context.json", JSON.stringify(result, null, 2) + "\n");
writeFileSync("context-traces.jsonl", witnesses.map((r) => JSON.stringify(r)).join("\n") + "\n");
