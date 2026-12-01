/**
 * Paired letter-length filter measurement for E2 (#555).
 *
 * Generates lexicon-bare development streams with the shipping filter and with
 * letter-length targeting disabled. Compares vowel-neighbor tables between the
 * arms and against X5 mapped CMU roots. Does not change the shipping filter.
 *
 *   node --import tsx evaluation/corpus/fit-letter-filter.ts \
 *     --mapped-roots /path/mapped-roots.jsonl --out /path/letter-filter.json \
 *     [--words-per-seed 10000]
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { englishConfig } from "../../src/config/english.js";
import type { LanguageConfig } from "../../src/config/language.js";
import { createGenerator, createSeededRng, generateWord } from "../../src/index.js";
import { addCount, histogram, type Histogram } from "./joint.js";
import { countNeighborEvents, fitIdentity, parseMappedRootsJsonl, type NeighborTables } from "./fit-tables.js";
import { cmuLegacyEnglishAdapter, type MappedPhone } from "./variety-adapter.js";
import { sha256 } from "../review/wordlikeness/model.js";
import { E2_FITTING_ASSUMPTION } from "./fit-assumption.js";

const { values: args } = parseArgs({
  options: {
    "mapped-roots": { type: "string" },
    out: { type: "string" },
    "words-per-seed": { type: "string", default: "10000" },
  },
});
if (!args["mapped-roots"] || !args.out) throw new Error("Use --mapped-roots --out");
const WORDS = Number(args["words-per-seed"]);
if (!Number.isSafeInteger(WORDS) || WORDS < 1) throw new Error("--words-per-seed must be a positive integer.");

const protocol = JSON.parse(readFileSync(new URL("../quality/protocol.json", import.meta.url), "utf8"));
const bare = protocol.profiles.find((profile: { id: string }) => profile.id === "lexicon-bare");
if (!bare?.seeds?.development?.length) throw new Error("lexicon-bare development seeds are required.");
const SEEDS: number[] = bare.seeds.development;

const unfilteredConfig: LanguageConfig = {
  ...englishConfig,
  syllableStructure: {
    ...englishConfig.syllableStructure,
    letterLengthTargets: undefined,
    letterLengthRelaxedAfter: undefined,
  },
};
const ARMS = {
  filtered: createGenerator(englishConfig),
  unfiltered: createGenerator(unfilteredConfig),
} as const;
type Arm = keyof typeof ARMS;

function emptyTables(): NeighborTables {
  return {
    vowelNext: histogram(),
    previousVowel: histogram(),
    interlude: histogram(),
    phonemes: histogram(),
  };
}

function tv(a: Histogram, b: Histogram): number {
  let sum = 0;
  for (const key of new Set([...Object.keys(a.counts), ...Object.keys(b.counts)])) {
    sum += Math.abs((a.counts[key] ?? 0) / a.total - (b.counts[key] ?? 0) / b.total);
  }
  return Math.round((sum / 2) * 1e5) / 1e5;
}

const reference = emptyTables();
const mappedText = readFileSync(resolve(args["mapped-roots"]), "utf8");
for (const root of parseMappedRootsJsonl(mappedText)) {
  countNeighborEvents(reference, root.phones, root.surfaces.length);
}

const tables: Record<Arm, NeighborTables> = { filtered: emptyTables(), unfiltered: emptyTables() };
const perSeed: Record<number, Record<Arm, NeighborTables>> = {};
const fingerprints: Record<Arm, ReturnType<typeof createHash>> = {
  filtered: createHash("sha256"),
  unfiltered: createHash("sha256"),
};
let identical = 0;
let sameShape = 0;
let parityChecked = 0;

for (const seed of SEEDS) {
  const rands = { filtered: createSeededRng(seed), unfiltered: createSeededRng(seed) };
  const parity = createSeededRng(seed);
  perSeed[seed] = { filtered: emptyTables(), unfiltered: emptyTables() };
  for (let draw = 0; draw < WORDS; draw++) {
    const out = {} as Record<Arm, { spelling: string; phones: MappedPhone[] }>;
    for (const arm of Object.keys(ARMS) as Arm[]) {
      const word = ARMS[arm].generateWord({ mode: "lexicon", morphology: false, rand: rands[arm], trace: true });
      if (!word.lexical) throw new Error("Missing lexical root.");
      const phones = cmuLegacyEnglishAdapter.mapGenerated({ syllables: word.lexical.root });
      countNeighborEvents(tables[arm], phones, 1);
      countNeighborEvents(perSeed[seed][arm], phones, 1);
      fingerprints[arm].update(`${seed}|${draw}|${word.written.clean}|${phones.map(phone => phone.raw).join(" ")}\n`);
      out[arm] = { spelling: word.written.clean, phones };
      if (arm === "filtered" && draw < 200) {
        parityChecked++;
        const direct = generateWord({ mode: "lexicon", morphology: false, rand: parity });
        if (direct.written.clean !== word.written.clean) {
          throw new Error(`Parity failure at ${seed}:${draw}`);
        }
      }
    }
    const shape = (phones: MappedPhone[]) => phones.map(phone => phone.kind === "vowel" ? "V" : "C").join("");
    if (out.filtered.spelling === out.unfiltered.spelling &&
      out.filtered.phones.map(fitIdentity).join(" ") === out.unfiltered.phones.map(fitIdentity).join(" ")) {
      identical++;
    }
    if (shape(out.filtered.phones) === shape(out.unfiltered.phones)) sameShape++;
  }
}

const families = ["phonemes", "vowelNext", "previousVowel", "interlude"] as const;
const results = {
  probe: "e2-letter-filter-v1",
  assumption: E2_FITTING_ASSUMPTION.version,
  shippingFilter: "kept",
  seeds: SEEDS,
  wordsPerSeed: WORDS,
  parityChecked,
  mappedRootsSha256: sha256(mappedText),
  fingerprints: Object.fromEntries(Object.entries(fingerprints).map(([arm, hash]) => [arm, hash.digest("hex")])),
  pairedWords: {
    total: SEEDS.length * WORDS,
    identicalOutput: identical,
    sameCVShape: sameShape,
  },
  tv: Object.fromEntries(families.map(family => [family, {
    filteredVsUnfiltered: tv(tables.filtered[family], tables.unfiltered[family]),
    filteredVsReference: tv(tables.filtered[family], reference[family]),
    unfilteredVsReference: tv(tables.unfiltered[family], reference[family]),
  }])),
  perSeed: Object.fromEntries(families.map(family => {
    const rows = SEEDS.map(seed => {
      const filtered = tv(perSeed[seed].filtered[family], reference[family]);
      const unfiltered = tv(perSeed[seed].unfiltered[family], reference[family]);
      return {
        seed,
        filteredVsReference: filtered,
        unfilteredVsReference: unfiltered,
        filterCloser: filtered < unfiltered,
        filteredVsUnfiltered: tv(perSeed[seed].filtered[family], perSeed[seed].unfiltered[family]),
      };
    });
    return [family, { seeds: rows, filterCloserIn: rows.filter(row => row.filterCloser).length }];
  })),
};

const content = `${JSON.stringify(results)}\n`;
writeFileSync(resolve(args.out), content, { flag: "wx" });
console.log(JSON.stringify({ out: resolve(args.out), sha256: sha256(content), fingerprints: results.fingerprints }));
