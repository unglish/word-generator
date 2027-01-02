/**
 * Score the writer on real dictionary roots (#604 W2).
 *
 *   npm run score:writer-real-words -- --out NEW_REPORT.md [--replicates 5]
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { englishConfig } from "../../src/config/english.js";
import { git } from "../quality/git.js";
import { readSpellings } from "../quality/uci/reference.js";
import { createRootSpeller, formatReport, REDUCED_VOWEL, scoreRealWords, trigramReference, writerInput } from "./real-word-score.js";
import { readAmericanRoots } from "./roots.js";

const { values } = parseArgs({
  options: { out: { type: "string" }, replicates: { type: "string", default: "5" } },
});
if (!values.out) throw new Error("Use --out NEW_REPORT.md [--replicates N]");

const { roots, source, digest } = readAmericanRoots();
const reference = trigramReference(await readSpellings());
const spell = createRootSpeller(englishConfig);
const scored = scoreRealWords(roots.map(root => ({ spelling: root.spelling, syllables: writerInput(root) })), reference,
  ({ syllables }, rand) => spell(syllables, rand), Number(values.replicates));
const revision = git(fileURLToPath(new URL("../../", import.meta.url)), "rev-parse", "HEAD");
await writeFile(values.out, formatReport(scored, [
  `- **Writer.** \`${englishConfig.spelling.writer}\` at revision \`${revision}\`, built from \`englishConfig\`. ` +
    "Each root is spelled as a bare lexical root, without root selection, affixes or the root rime check.",
  `- **Roots.** The ${roots.length} audited roots in \`${source}\`, SHA-256 \`${digest}\`, one vote each, with their first CMU pronunciation.`,
  "- **Sounds.** AH0 is /ə/, AH1 and AH2 are /ʌ/, ER is /ɚ/ and OW is /əʊ/. CMU stress 1 and 2 become `ˈ` and `ˌ`. " +
    "A one-syllable root takes `ˈ`, as every generated monosyllable does.",
  `- **Reduced vowels.** A root is "with a reduced vowel" when any nucleus is /${REDUCED_VOWEL}/. Other unstressed vowels are not counted as reduced.`,
  `- **Replicates.** ${values.replicates}.`,
]), { flag: "wx" });
console.log(JSON.stringify({ out: values.out, scored: roots.length }));
