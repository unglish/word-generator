/**
 * Probes for misreadings the read-back flag may miss. Each spelling is paired
 * with sounds a writer might have meant; `expect` says whether an English
 * reader would misread it (`either` where English has both: *hothouse*).
 * Sounds are hand transcriptions.
 *
 *   bun blind-spots.ts ALIGNED_JSONL > blind-spots.md
 */
import { readFileSync } from "node:fs";
import { foldOf } from "../../corpus/real-word-score.js";
import { LetterReader, parseAligned, read, scores } from "./reader.js";
import { FLAGS } from "./thresholds.js";

const PROBES: Array<{ kind: string; spelling: string; sounds: string; expect: "misread" | "fine" | "either" }> = [
  { kind: "false digraph across a join (#514)", spelling: "bothouse", sounds: "b ɑ t h aʊ s", expect: "either" },
  { kind: "false digraph across a join (#514)", spelling: "lapholm", sounds: "l æ p h əʊ m", expect: "misread" },
  { kind: "false digraph across a join (#514)", spelling: "mishap", sounds: "m ɪ s h æ p", expect: "fine" },
  { kind: "doubling cues a short vowel (#470)", spelling: "tigger", sounds: "t aɪ g ɚ", expect: "misread" },
  { kind: "doubling cues a short vowel (#470)", spelling: "tiger", sounds: "t aɪ g ɚ", expect: "fine" },
  { kind: "missing split-vowel marker", spelling: "ban", sounds: "b eɪ n", expect: "misread" },
  { kind: "missing split-vowel marker", spelling: "lonsep", sounds: "l əʊ n s ɛ p", expect: "misread" },
  { kind: "vowel letter for the wrong full vowel", spelling: "bread", sounds: "b r i: d", expect: "fine" },
  { kind: "vowel letter for the wrong full vowel", spelling: "stome", sounds: "s t ɑ m", expect: "misread" },
  { kind: "dropped sound", spelling: "ackent", sounds: "æ k s ɛ n t", expect: "misread" },
  { kind: "suffix read with root statistics", spelling: "lobbed", sounds: "l ɑ b d", expect: "fine" },
  { kind: "suffix read with root statistics", spelling: "jumped", sounds: "dʒ ʌ m p t", expect: "fine" },
  { kind: "hard ch in an ordinary root (#536)", spelling: "chandle", sounds: "k æ n d ə l", expect: "misread" },
];

const [alignedPath] = process.argv.slice(2);
if (!alignedPath) throw new Error("Use: bun blind-spots.ts ALIGNED_JSONL");
const reader = new LetterReader(parseAligned(readFileSync(alignedPath, "utf8")));
const out = ["| Probe | Spelling | Intended | Best reading | Weakest consonant unit | Weakest vowel unit | Posterior | Read-back | Expected |", "| --- | --- | --- | --- | --- | --- | ---: | :---: | --- |"];
const ratio = (value: number, unit: string) => unit ? `\`${unit}\` ${value.toPrecision(2)}` : "—";
for (const probe of PROBES) {
  const intended = probe.sounds.split(" ");
  reader.setFold(foldOf(probe.spelling));
  const reading = read(reader, probe.spelling, intended);
  const s = scores(reading, intended);
  out.push(`| ${probe.kind} | \`${probe.spelling}\` | /${probe.sounds}/ | /${reading.best.join(" ")}/ | ${ratio(s.weakestConsonant, s.weakestConsonantUnit)} | ${ratio(s.weakestVowel, s.weakestVowelUnit)} | ${s.posterior.toPrecision(2)} | ${FLAGS.readBack(s) ? "**flag**" : "pass"} | ${probe.expect} |`);
}
console.log(out.join("\n"));
