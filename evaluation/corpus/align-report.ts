/**
 * Line up each audited root's sounds with its letters (#604 W3), for reading.
 *
 *   npm run align:writer-roots -- --out NEW_DIRECTORY
 *
 * Writes `aligned.jsonl` and `report.md` into a new directory. See
 * docs/cmu-writer-alignment.md. `npm run fit:writer-tables` and
 * `npm run fit:stress-table` align the roots themselves.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { git } from "../quality/git.js";
import { alignRoots, formatAlignedCorpus, type AlignedPair, type AlignedRoot } from "./aligned-corpus.js";
import { readAmericanRoots, soundKey } from "./roots.js";
import { compare, ensure, sum } from "./tallies.js";
import { ALIGNMENT_VERSION } from "./writer-alignment.js";

const CHECK_SOUNDS = ["k", "s", "ʃ", "i:", "eɪ", "ə", "ɪ", "t", "ɚ", "aɪ"];
/** Two sounds that often share a letter, and two that should stay apart. */
const CHECK_SHARED = ["k s", "g z", "j u", "j ə", "u tʃ", "g j"];
/** Doubled letters, digraphs and a silent-e group. */
const CHECK_BOUNDARIES = ["ll", "rr", "ea", "ey", "ee", "ne", "st", "sc"];
const SAMPLE_STEP = 500;
const SAMPLE_SIZE = 40;
const TOP_GROUPS = 30;
const RARE_PAIRS = 30;

/** `group`: letters for one sound. `span`: one letter for two sounds. `swap`: two letters for two sounds, crossed. */
const kindOf = ({ letters, sounds }: AlignedPair): "group" | "span" | "swap" =>
  sounds.length === 1 ? "group" : letters.length === 1 ? "span" : "swap";

/** Every place that the same letters spell the same sounds. */
interface PairUses {
  pair: AlignedPair;
  /** The spelling of each root, once per use. */
  spellings: string[];
}
function pairUses(aligned: readonly AlignedRoot[]): PairUses[] {
  const uses = new Map<string, PairUses>();
  for (const { spelling, pairs } of aligned) {
    for (const pair of pairs) {
      ensure(uses, `${pair.letters}\t${soundKey(pair.sounds)}`, () => ({ pair, spellings: [] })).spellings.push(spelling);
    }
  }
  return [...uses.entries()].sort(([a, x], [b, y]) => y.spellings.length - x.spellings.length || compare(a, b)).map(([, use]) => use);
}

const pairTable = (uses: readonly PairUses[]): string[] => [
  "| Pair | Kind | Pairs | Roots | Examples |", "| --- | --- | ---: | ---: | --- |",
  ...uses.map(({ pair, spellings }) => {
    const roots = [...new Set(spellings)];
    return `| \`${pair.letters}\`=/${soundKey(pair.sounds)}/ | ${kindOf(pair)} | ${spellings.length} | ${roots.length} | ${roots.slice(0, 3).join(", ")} |`;
  }),
];
const fixed = (value: number | undefined) => value?.toFixed(3) ?? "–";

export function formatAlignmentReport({ aligner, aligned, unaligned }: ReturnType<typeof alignRoots>, preamble: readonly string[]): string {
  const uses = pairUses(aligned);
  const countOf = (kind: ReturnType<typeof kindOf>) =>
    sum(uses.filter(({ pair }) => kindOf(pair) === kind).map(({ spellings }) => spellings.length));
  const total = aligned.length + unaligned.length;
  const sample = aligned.flatMap((root, index) => index % SAMPLE_STEP ? [] : [{ root, index }]).slice(0, SAMPLE_SIZE);
  const twoSounds = uses.filter(({ pair }) => pair.sounds.length > 1);
  const rare = uses.filter(({ spellings }) => spellings.length >= 2).sort((a, b) => a.spellings.length - b.spellings.length);
  return [
    "# Writer alignment", "", ...preamble, "", "## Aligner", "",
    `- **One letter for two sounds.** ${CHECK_SHARED.map(sounds => `/${sounds}/ ${fixed(aligner.sharedLetter(sounds))}`).join(", ")}.`,
    `- **A boundary between two letters.** ${CHECK_BOUNDARIES.map(letters => `\`${letters}\` ${fixed(aligner.letterBoundary(letters))}`).join(", ")}.`,
    `- **Pairs.** ${countOf("group")} group, ${countOf("span")} span, ${countOf("swap")} swap.`,
    "", "| Stage | Iteration | Log score | Roots with no alignment |", "| ---: | ---: | ---: | ---: |",
    ...aligner.trace.map(({ stage, iteration, logScore, unaligned: none }) => `| ${stage} | ${iteration} | ${logScore.toFixed(1)} | ${none} |`),
    "", "## Coverage", "",
    `${aligned.length} of ${total} roots aligned. ${unaligned.length} did not: ${unaligned.map(spelling => `\`${spelling}\``).join(", ")}.`,
    "", "## Checks on the alignment", "", `### The ${TOP_GROUPS} most frequent letter groups for ${CHECK_SOUNDS.length} sounds`, "",
    ...CHECK_SOUNDS.map(sound => {
      const groups = uses.filter(({ pair }) => soundKey(pair.sounds) === sound);
      return `- **/${sound}/**, ${sum(groups.map(({ spellings }) => spellings.length))} pairs, ${groups.length} letter groups: ${groups.slice(0, TOP_GROUPS)
        .map(({ pair, spellings }) => `\`${pair.letters}\` ${spellings.length} (${spellings[0]})`).join(", ")}.`;
    }),
    "", `### Every ${SAMPLE_STEP}th aligned root`, "",
    ...sample.map(({ root, index }) =>
      `${index}. \`${root.spelling}\`: ${root.pairs.map(pair => `${pair.letters}=${soundKey(pair.sounds)}`).join(" · ")}`),
    "", `### The ${RARE_PAIRS} rarest pairs that occur at least twice`, "", ...pairTable(rare.slice(0, RARE_PAIRS)),
    "", "### Pairs that cover two sounds", "", ...pairTable(twoSounds), "",
  ].join("\n");
}

async function main() {
  const { values: { out } } = parseArgs({ options: { out: { type: "string" } } });
  if (!out) throw new Error("Use --out NEW_DIRECTORY");
  const { roots, source, digest } = readAmericanRoots();
  const alignment = alignRoots(roots);
  const revision = git(fileURLToPath(new URL("../../", import.meta.url)), "rev-parse", "HEAD");
  const report = formatAlignmentReport(alignment, [
    `- **Version.** \`${ALIGNMENT_VERSION}\` at revision \`${revision}\`.`,
    `- **Roots.** The ${roots.length} audited roots in \`${source}\`, SHA-256 \`${digest}\`, one vote each.`,
  ]);
  await mkdir(out);
  await writeFile(join(out, "aligned.jsonl"), formatAlignedCorpus(alignment.aligned));
  await writeFile(join(out, "report.md"), report);
  console.log(JSON.stringify({ out, aligned: alignment.aligned.length, unaligned: alignment.unaligned }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
