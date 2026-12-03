/** Independent flat-phone recount. Uses its own split algorithm and the legacy engine as a positive control. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { createGenerator, createSeededRng, englishConfig, generateWord } from "../../../src/index.js";
import protocol from "../../quality/protocol.json" with { type: "json" };

const { values } = parseArgs({ options: { out: { type: "string" }, "words-per-seed": { type: "string" } } });
assert.ok(values.out, "Pass --out DIRECTORY");
const wordsPerSeed = Number(values["words-per-seed"] ?? protocol.wordsPerReplicate);
assert.ok(Number.isSafeInteger(wordsPerSeed) && wordsPerSeed > 0);
const profile = protocol.profiles.find(p => p.id === "lexicon-bare");
assert.ok(profile);
assert.deepEqual(profile.options, { mode: "lexicon", morphology: false });
const seeds = profile.seeds.development;

const inventoryBytes = readFileSync(new URL("./audited-onsets.json", import.meta.url));
const inventorySha256 = createHash("sha256").update(inventoryBytes).digest("hex");
assert.equal(inventorySha256, "13e7ae0617996a6dcdca562b0641db953b9eda99a9be8567232e8224a4021004");
const inventory: unknown = JSON.parse(inventoryBytes.toString());
assert.ok(Array.isArray(inventory) && inventory.every(token => typeof token === "string"));
const onsets = new Set<string>(inventory);
assert.ok(onsets.has(""));
assert.equal(onsets.size, 65);

// Independent of the adapter and inferSyllables. The consonants encode X5's comparison alphabet.
const consonants = new Map(Object.entries({
  j: "Y", w: "W", l: "L", r: "R", m: "M", n: "N", ŋ: "NG", f: "F", θ: "TH", h: "HH", v: "V",
  ð: "DH", z: "Z", ʒ: "ZH", s: "S", ʃ: "SH", tʃ: "CH", dʒ: "JH", p: "P", t: "T", k: "K", b: "B", d: "D", g: "G", ɡ: "G",
}));
const vowels = new Set("i: iː ɪ ɛ ə ɜ ɚ æ ɑ ɔ ʊ u ʌ eɪ aɪ əʊ ɔɪ aʊ".split(" "));

function split(sounds: readonly string[]) {
  const boundaries: { start: number; cut: number; cluster: string[] }[] = [];
  let previousVowel = -1;
  for (const [index, sound] of sounds.entries()) {
    if (!vowels.has(sound)) {
      assert.ok(consonants.has(sound), "Unknown inventory sound: " + sound);
      continue;
    }
    if (previousVowel >= 0) {
      const start = previousVowel + 1;
      const cluster = sounds.slice(start, index);
      const codes = cluster.map(s => consonants.get(s));
      let codaLength = 0;
      while (!onsets.has(codes.slice(codaLength).join(" "))) codaLength++;
      boundaries.push({ start, cut: start + codaLength, cluster });
    }
    previousVowel = index;
  }
  return boundaries;
}

function counts() {
  return {
    words: 0, polysyllables: 0, changedWords: 0, boundaries: 0, changedBoundaries: 0,
    empty: 0, singleton: 0, cluster: 0, changedEmpty: 0, changedSingleton: 0, changedCluster: 0,
    codaToOnset: 0, onsetToCoda: 0,
  };
}

const changedStratum = { empty: "changedEmpty", singleton: "changedSingleton", cluster: "changedCluster" } as const;

function run(engine: string, generate: typeof generateWord) {
  const totals = counts();
  const perSeed: Record<string, ReturnType<typeof counts>> = {};
  const examples: Record<string, unknown> = {};
  for (const seed of seeds) {
    const rand = createSeededRng(seed);
    const batch = counts();
    for (let draw = 0; draw < wordsPerSeed; draw++) {
      const word = generate({ mode: "lexicon", morphology: false, rand, trace: true });
      assert.ok(word.trace && word.lexical);
      assert.equal(word.trace.engine, engine);
      assert.equal(word.trace.summary.morphologyApplied, false);
      const root = word.lexical.root;
      assert.ok(root.every(s => s.nucleus.length === 1));
      const syllables = root.map(s => [...s.onset, ...s.nucleus, ...s.coda].map(p => p.sound));
      const flat = syllables.flat();
      const boundaries = split(flat);
      assert.equal(boundaries.length, syllables.length - 1);
      batch.words++;
      if (boundaries.length > 0) batch.polysyllables++;
      let suppliedCut = 0;
      let changed = false;
      for (const [left, { start, cut, cluster }] of boundaries.entries()) {
        suppliedCut += syllables[left].length;
        assert.equal(suppliedCut - start, root[left].coda.length);
        const group = cluster.length === 0 ? "empty" : cluster.length === 1 ? "singleton" : "cluster";
        const direction = cut < suppliedCut ? "codaToOnset" : cut > suppliedCut ? "onsetToCoda" : "same";
        batch.boundaries++;
        batch[group]++;
        if (direction !== "same") {
          changed = true;
          batch.changedBoundaries++;
          batch[direction]++;
          batch[changedStratum[group]]++;
        }

        const key = group + "/" + direction;
        if (!Object.hasOwn(examples, key)) {
          const cuts = new Set(boundaries.map(b => b.cut));
          const derived = flat.map((s, i) => cuts.has(i) ? "." + s : s).join("");
          const trace = word.trace;
          examples[key] = {
            seed, draw, left, spelling: word.written.clean, supplied: syllables.map(s => s.join("")).join("."), derived,
            cluster, suppliedCodaLength: suppliedCut - start, derivedCodaLength: cut - start,
            trace: { selectedAttempt: trace.selection?.selectedAttempt, attemptsExecuted: trace.selection?.attemptsExecuted,
              plans: trace.syllablePlans, structural: trace.structural, repairRules: trace.repairs.map(r => r.rule),
              consonants: trace.graphemeSelections.filter(g => g.index >= start && g.index < start + cluster.length)
                .map(g => ({ index: g.index, sound: g.phoneme, syllable: g.syllableIndex, position: g.position,
                  selected: g.selected, emitted: g.emitted, respelled: g.letterRespelled })) },
          };
        }
      }
      if (changed) batch.changedWords++;
    }
    assert.equal(batch.empty + batch.singleton + batch.cluster, batch.boundaries);
    assert.equal(batch.changedEmpty + batch.changedSingleton + batch.changedCluster, batch.changedBoundaries);
    assert.equal(batch.codaToOnset + batch.onsetToCoda, batch.changedBoundaries);
    perSeed[seed] = batch;
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += batch[key];
  }
  return { totals, perSeed, examples };
}

const fitted = run("joint-rime-onset", generateWord);
const legacy = createGenerator({ ...englishConfig, rootEngine: "legacy-weighted" });
const control = run("legacy-weighted", legacy.generateWord);
const out = resolve(values.out);
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, "control.json"), JSON.stringify({
  generator: "06c0becb2f9b72be939a542f5379353312fe0716", onsetInventorySha256: inventorySha256,
  profile: profile.id, seeds, wordsPerSeed, "joint-rime-onset": fitted, "legacy-weighted": control,
}, null, 2) + "\n");
console.log(JSON.stringify({ fitted: fitted.totals, legacy: control.totals }));
