/**
 * Fit the tables in `src/config/data` from the audited dictionary roots, which
 * the tag `archive/pr-568` holds.
 *
 *   npm run fit:engine-tables      the sounds of roots
 *   npm run fit:writer-tables      the spellings of sounds
 *   npm run fit:stress-table       the stress of roots
 *   npm run fit:suffixes           the suffixes roots take
 *   npm run fit:stacked-suffixes   the suffixes suffixes take; generates 800,000 words, which takes a few minutes
 *   npm run fit:british -- --britfone britfone.main.3.0.1.csv --varcon varcon.txt [--roots-out FILE]
 *
 * All take `--out-dir DIR`. The last builds every British table, and needs the
 * two files pinned in `british-sources.ts`. See docs/british-roots.md.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { lexiconReference } from "../../src/config/data/american/lexicon-reference.js";
import { sha256 } from "../review/wordlikeness/model.js";
import { alignRoots } from "./aligned-corpus.js";
import { toBritishRoots } from "./british-roots.js";
import { scoreSounds } from "./british-sounds.js";
import { BRITFONE, parseBritfone, parseVarcon, VARCON } from "./british-sources.js";
import { fitEngineTables } from "./engine-fit.js";
import { readAmericanRoots, ROOT_PINS } from "./roots.js";
import { countRootShapes } from "./root-shapes.js";
import { balanceSuffixes, countStackedSuffixes } from "./stacked-suffixes.js";
import { fitStressFile } from "./stress-fit.js";
import { collectSuffixes, fitSuffixes, formatSuffixes, scoreSuffixes, suffixFrequencies } from "./suffix-reference.js";
import { byKey } from "./tallies.js";
import { fitSpellings, isLeftOutOfFit, withDoubledC } from "./writer-fit.js";

/** The text of each file to write, by name, and what to print about them. */
interface Fit {
  files: Record<string, string>;
  summary: object;
}

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SUFFIX_FILE = "fitted-suffixes-v1.json";

const jsonFiles = (...tables: readonly { version: string }[]): Record<string, string> =>
  Object.fromEntries(tables.map(table => [`${table.version}.json`, `${JSON.stringify(table)}\n`]));

function fitEngine(): Fit {
  const { roots, digest } = readAmericanRoots();
  const tables = fitEngineTables(roots, digest);
  return { files: jsonFiles(tables), summary: tables.source };
}

function fitWriter(): Fit {
  const { aligned } = alignRoots(readAmericanRoots().roots);
  const tables = fitSpellings(aligned, ROOT_PINS);
  return {
    files: jsonFiles(tables.bigrams, tables.trigrams, tables.joins),
    summary: {
      roots: tables.bigrams.source.roots,
      leftOut: aligned.filter(isLeftOutOfFit).map(({ spelling }) => spelling),
      corrected: aligned.filter(root => withDoubledC(root) !== root).map(({ spelling }) => spelling),
      pairs: tables.bigrams.pairs.length - 1,
    },
  };
}

function fitStress(): Fit {
  const table = fitStressFile(alignRoots(readAmericanRoots().roots).aligned, ROOT_PINS);
  return { files: jsonFiles(table), summary: table.source };
}

function fitSuffixTable(): Fit {
  const { roots, ...pin } = readAmericanRoots();
  const observations = collectSuffixes(roots);
  return { files: { [SUFFIX_FILE]: formatSuffixes(pin, fitSuffixes(observations)) }, summary: { suffixBits: scoreSuffixes(observations) } };
}

async function fitStacked(): Promise<Fit> {
  const words = (await readFile(join(ROOT, "data/cmu/ordinary/spellings.txt"), "utf8")).trim().split("\n");
  const frequencies = Object.fromEntries(byKey(new Map(Object.entries(suffixFrequencies))));
  const counts = countStackedSuffixes(words, readAmericanRoots().roots, frequencies);
  const balance = balanceSuffixes(counts, frequencies);
  return { files: { "stacked-suffixes-v1.json": `${JSON.stringify({ ...counts, balance }, null, 2)}\n` }, summary: { balance } };
}

async function readSource(path: string, pin: typeof BRITFONE | typeof VARCON, encoding: "utf8" | "latin1"): Promise<string> {
  const bytes = await readFile(path);
  if (createHash("sha256").update(bytes).digest("hex") !== pin.sha256) {
    throw new Error(`${path} is not ${pin.file} of ${pin.repository} at ${pin.revision}.`);
  }
  return bytes.toString(encoding);
}

/** The same suffix on the same words, but -ize is spelled -ise. */
const britishSuffix = (suffix: string): string => suffix === "ize" ? "ise" : suffix;

export async function fitBritish(britfone: string, varcon: string, rootsOut?: string): Promise<Fit> {
  const american = readAmericanRoots();
  const { roots, examples } = toBritishRoots(american.unsplit, alignRoots(american.roots).aligned,
    { britfone: parseBritfone(britfone), spellings: parseVarcon(varcon) });
  const rootLines = `${roots.map(root => JSON.stringify(root)).join("\n")}\n`;
  if (rootsOut) await writeFile(rootsOut, rootLines);
  const digest = sha256(rootLines);
  const sounds = roots.map(({ root }) => root);
  const { aligned, unaligned } = alignRoots(roots.map(({ spelling, root }) => ({ ...root, spelling })));
  const pins = { ...ROOT_PINS, britfone: BRITFONE.sha256, varcon: VARCON.sha256 };

  const affixFrequencies = Object.fromEntries(byKey(new Map(Object.entries<number>(lexiconReference.affixFrequencies)
    .map(([affix, count]) => [britishSuffix(affix), count]))));
  const suffixes = collectSuffixes(sounds).map(observation => ({ ...observation, suffix: britishSuffix(observation.suffix) }));
  const { bigrams, trigrams, joins } = fitSpellings(aligned, pins);
  const reference = { ...countRootShapes(sounds, lexiconReference), templates: lexiconReference.templates, affixFrequencies };
  const heldOut = scoreSounds(examples);
  return {
    files: {
      "lexicon-reference.ts": "// Generated by evaluation/corpus/build-british-data.ts.\n"
        + `export const lexiconReference = ${JSON.stringify(reference, null, 2)} as const;\n`,
      [SUFFIX_FILE]: formatSuffixes({ source: "evaluation/corpus/build-british-data.ts", digest }, fitSuffixes(suffixes, affixFrequencies)),
      ...jsonFiles(fitEngineTables(sounds, digest), bigrams, trigrams, joins, fitStressFile(aligned, pins)),
    },
    summary: {
      digest, roots: roots.length, fromBritfone: roots.filter(({ from }) => from === "britfone").length,
      respelled: roots.filter(({ spelling, root }) => spelling !== root.spelling).length,
      learnedFrom: examples.length, heldOutPhonesRight: heldOut.phones, heldOutRootsRight: heldOut.roots,
      aligned: aligned.length, unaligned, leftOut: aligned.filter(isLeftOutOfFit).length,
      suffixBits: scoreSuffixes(suffixes, affixFrequencies),
    },
  };
}

async function main() {
  const { positionals: [kind], values } = parseArgs({
    allowPositionals: true,
    options: { "out-dir": { type: "string" }, britfone: { type: "string" }, varcon: { type: "string" }, "roots-out": { type: "string" } },
  });
  const fit = async (): Promise<Fit> => {
    switch (kind) {
    case "engine": return fitEngine();
    case "writer": return fitWriter();
    case "stress": return fitStress();
    case "suffixes": return fitSuffixTable();
    case "stacked": return fitStacked();
    case "british": {
      if (!values.britfone || !values.varcon) throw new Error("Use --britfone britfone.main.3.0.1.csv --varcon varcon.txt");
      const britfone = await readSource(values.britfone, BRITFONE, "utf8");
      return fitBritish(britfone, await readSource(values.varcon, VARCON, "latin1"), values["roots-out"]);
    }
    default: throw new Error("Use engine, writer, stress, suffixes, stacked or british.");
    }
  };
  const { files, summary } = await fit();
  const outDir = values["out-dir"] ?? join(ROOT, "src/config/data", kind === "british" ? "british" : "american");
  await mkdir(outDir, { recursive: true });
  for (const [name, text] of Object.entries(files)) await writeFile(join(outDir, name), text);
  console.log(JSON.stringify({ outDir, ...summary }, null, 2));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
