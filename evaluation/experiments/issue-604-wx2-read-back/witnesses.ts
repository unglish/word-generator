/**
 * WX2 witness table: both readers on the witnesses and controls in `cases.ts`.
 *
 *   bun witnesses.ts ALIGNED_JSONL CMUDICT [OUT_JSONL] [CHAIN] [CLASSES] > witnesses.md
 *
 * Each word is read by the letter reader with its own fold held out
 * (`foldOf(spelling)`), so a dictionary control never vouches for itself.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { foldOf } from "../../corpus/real-word-score.js";
import { CASES, cmuSounds, tokenTable } from "./cases.js";
import { checkWithInventory } from "./inventory-reader.js";
import { DEFAULT_CHAIN, DEFAULT_CLASSES, LetterReader, parseAligned, read, scores, soundsOf, type Chain, type Classes } from "./reader.js";
import { FLAG_LABELS, FLAGS, type FlagName } from "./thresholds.js";

const [alignedPath, cmuPath, outPath, chainArg, classesArg] = process.argv.slice(2);
if (!alignedPath || !cmuPath) throw new Error("Use: bun witnesses.ts ALIGNED_JSONL CMUDICT [OUT_JSONL] [CHAIN] [CLASSES]");
const alignedText = readFileSync(alignedPath, "utf8");
const cmuText = readFileSync(cmuPath, "utf8");
const words = parseAligned(alignedText);
const bySpelling = new Map(words.map(word => [word.spelling, word]));
const table = tokenTable(alignedText);
const reader = new LetterReader(words, (chainArg ?? DEFAULT_CHAIN) as Chain, (classesArg ?? DEFAULT_CLASSES) as Classes);

const out: string[] = [];
out.push(`Read-back flag: ${FLAG_LABELS.readBack}. Reader chain \`${reader.chain}\`, letter classes \`${reader.classes}\`. Each word is read with its own fold held out.`, "");
out.push("| Issue | Kind | Spelling | Intended | Source | Best reading | Weakest consonant unit | Weakest vowel unit | Posterior | SER | **Read-back** | Inventory: units not certified | Inventory |");
out.push("| ---: | --- | --- | --- | --- | --- | --- | --- | ---: | ---: | :---: | --- | :---: |");
const raw: Array<Record<string, any>> = [];
const yes = (b: boolean) => b ? "**flag**" : "pass";
const ratio = (value: number, unit: string) => unit ? `\`${unit}\` ${value.toPrecision(2)}` : "—";
for (const c of CASES) {
  const aligned = bySpelling.get(c.spelling);
  const intended = c.sounds ? c.sounds.split(" ") : aligned ? soundsOf(aligned) : cmuSounds(cmuText, table, c.spelling);
  const source = c.source ?? (aligned ? "root" : "cmu");
  reader.setFold(foldOf(c.spelling));
  const reading = read(reader, c.spelling, intended);
  const s = scores(reading, intended);
  const inv = checkWithInventory(c.spelling, intended);
  const badUnits = inv.units.filter(u => u.verdict !== "ok").map(u => `\`${u.letters}\`=/${u.sound}/ ${u.verdict}`).join("; ") || "—";
  const flags = Object.fromEntries(Object.entries(FLAGS).map(([name, test]) => [name, test(s)])) as Record<FlagName, boolean>;
  out.push(`| #${c.issue} | ${c.kind} | \`${c.spelling}\` | /${intended.join(" ")}/ | ${source} | /${reading.best.join(" ")}/ | ${ratio(s.weakestConsonant, s.weakestConsonantUnit)} | ${ratio(s.weakestVowel, s.weakestVowelUnit)} | ${s.posterior.toPrecision(2)} | ${s.ser.toFixed(2)} | ${yes(flags.readBack)} | ${badUnits} | ${yes(inv.bad > 0)} |`);
  raw.push({ ...c, intended, source, best: reading.best, scores: s, flags, units: reading.intendedUnits, inventory: inv });
}

// The accept line for each score form: witnesses flagged, controls (named and added) passed.
out.push("", "| Score form | Witnesses flagged | Controls passed | Exceptions flagged |", "| --- | ---: | ---: | ---: |");
const forms: Array<[string, (r: Record<string, any>) => boolean]> = [
  ...(Object.keys(FLAGS) as FlagName[]).map(name => [FLAG_LABELS[name], (r: Record<string, any>) => r.flags[name]] as [string, (r: Record<string, any>) => boolean]),
  ["inventory: any unit not certified", r => r.inventory.bad > 0],
];
const of = (kinds: string[]) => raw.filter(r => kinds.includes(r.kind));
for (const [label, flagged] of forms) {
  const w = of(["witness"]); const c = of(["control", "added"]); const e = of(["exception"]);
  out.push(`| ${label} | ${w.filter(flagged).length} / ${w.length} | ${c.filter(r => !flagged(r)).length} / ${c.length} | ${e.filter(flagged).length} / ${e.length} |`);
}
console.log(out.join("\n"));
if (outPath) writeFileSync(outPath, raw.map(r => JSON.stringify(r)).join("\n") + "\n");
