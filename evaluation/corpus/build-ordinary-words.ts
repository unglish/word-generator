/**
 * Rebuild the ordinary spelling, sound and length references in
 * `data/cmu/ordinary` from the dictionary and the SCOWL word lists.
 *
 *   node --import tsx evaluation/corpus/build-ordinary-words.ts --source PINNED_CMU --scowl PINNED_SCOWL.tar.gz [--out DIR]
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CMU_SHA256 } from "../review/wordlikeness/model.js";
import { parseCmuRecords, selectCompatibleCmu } from "./cmu.js";
import { readPinned } from "./joint.js";
import { bump, compare, rows, type Tally } from "./tallies.js";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const SCOWL_SHA256 = "5587667caa20c4891390c2d42dbb4d5c4c3f41bee77af1457ece3ba23fb859cc";
/** American words up to size 60, the largest list without many rare words. */
const WORD_LISTS = /\/final\/(?:american|english)-words\.(?:10|20|35|40|50|55|60)$/;

interface SpokenWord {
  spelling: string;
  /** ARPABET phones without stress. */
  phones: readonly string[];
  syllables: number;
}

/** What the folder holds: each table by name. */
export function countOrdinaryWords(words: readonly SpokenWord[], ipa: Readonly<Record<string, string>>) {
  const count = (keysOf: (word: SpokenWord) => readonly (string | number)[]) => {
    const tally: Tally = new Map();
    for (const word of words) for (const key of keysOf(word)) bump(tally, String(key));
    return rows(tally, times => times);
  };
  const runs = (width: number) => count(({ spelling }) =>
    Array.from({ length: Math.max(0, spelling.length - width + 1) }, (_, i) => spelling.slice(i, i + width)));
  return {
    letters: runs(1), bigrams: runs(2), trigrams: runs(3),
    phonemes: count(({ phones }) => phones.map(phone => ipa[phone])),
    lengths: {
      letters: count(({ spelling }) => [spelling.length]), sounds: count(({ phones }) => [phones.length]),
      syllables: count(({ syllables }) => [syllables]),
    },
  };
}

/** The ordinary words in lower case that the SCOWL archive lists. */
export function ordinaryWords(archive: Buffer): Set<string> {
  const tar = (args: string[]) => execFileSync("tar", args, { input: archive, encoding: "latin1", maxBuffer: 8 * 1024 * 1024 });
  const lists = tar(["-tzf", "-"]).split("\n").filter(name => WORD_LISTS.test(name));
  return new Set(tar(["-xzOf", "-", ...lists]).split(/\r?\n/).filter(word => /^[a-z]+$/.test(word)));
}

async function main() {
  const { values: { source, scowl, out } } = parseArgs({ options: {
    source: { type: "string" }, scowl: { type: "string" }, out: { type: "string", default: join(ROOT, "data/cmu/ordinary") },
  } });
  if (!source || !scowl) throw new Error("Use --source PINNED_CMU --scowl PINNED_SCOWL.tar.gz [--out DIR]");
  const archive = await readFile(scowl);
  if (createHash("sha256").update(archive).digest("hex") !== SCOWL_SHA256) throw new Error(`${scowl} is not SCOWL 2020.12.07.`);
  const ordinary = ordinaryWords(archive);
  const words = selectCompatibleCmu(parseCmuRecords(await readPinned(source, CMU_SHA256))).entries
    .filter(({ spelling }) => ordinary.has(spelling)).sort((a, b) => compare(a.spelling, b.spelling))
    .map(({ spelling, phones }): SpokenWord => ({
      spelling, phones: phones.map(({ base }) => base), syllables: phones.filter(({ kind }) => kind === "vowel").length,
    }));
  const { arpabetToIpa } = JSON.parse(await readFile(join(ROOT, "data/cmu/phoneme-normalization.json"), "utf8"));
  await mkdir(out, { recursive: true });
  await writeFile(join(out, "spellings.txt"), words.map(({ spelling }) => `${spelling}\n`).join(""));
  for (const [name, table] of Object.entries(countOrdinaryWords(words, arpabetToIpa))) {
    await writeFile(join(out, `${name}.json`), `${JSON.stringify(table, null, 2)}\n`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
