import { readFile, writeFile } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createGunzip } from "node:zlib";
import { createInterface } from "node:readline";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const [capture, out, generator = process.cwd()] = process.argv.slice(2);
const { resolveLetterLengthBounds, isWithinLetterLengthBand } = await import(pathToFileURL(join(generator, "src/core/length-semantics.ts")).href);
const { englishConfig } = await import(pathToFileURL(join(generator, "src/index.ts")).href);
const { manifest } = JSON.parse(await readFile(join(capture, "manifest.json"), "utf8"));
const summary = JSON.parse(await readFile(join(capture, "summary.json"), "utf8"));
const profile = summary.profiles[0];
const seeds = manifest.protocol.profiles[0].seeds.validation;
const core = { counts: 0, attempts: 0, fallback: 0, exact: 0, outOfBand: 0, peakLetters: 0, missingTarget: 0 };
const attemptHistogram = new Map();
for (const seed of seeds) {
  const file = join(capture, "words", "lexicon-default-" + seed + ".jsonl.gz");
  let count = 0;
  for await (const line of createInterface({input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity})) {
    const draw = JSON.parse(line);
    if (draw.seed !== seed || draw.drawIndex !== count++) throw new Error("Unexpected trace ordering");
    const s = draw.word.trace.selection;
    const band = resolveLetterLengthBounds(englishConfig.syllableStructure.letterLengthTargets,s.selected.syllables);
    if (!band) throw new Error("no length band");
    core.counts++;
    core.attempts += s.attemptsExecuted;
    core.fallback += s.status === "fallback";
    core.exact += s.acceptedBy === "exact";
    core.outOfBand += !isWithinLetterLengthBand(s.selected.letters, band);
    core.peakLetters += s.selected.score.letterPenalty === 0;
    core.missingTarget += s.selected.score.phonemeDistance !== 0;
    attemptHistogram.set(s.attemptsExecuted, (attemptHistogram.get(s.attemptsExecuted) ?? 0) + 1);
  }
  if (count !== manifest.protocol.wordsPerReplicate) throw new Error("incomplete seed");
}
const invariantHits = Object.fromEntries(summary.definitions.filter(d => d.interpretation === "invariant").map(d => [d.id, profile.metrics[d.id].hits]));
const report = { generator: manifest.generator.commit, runtimeSource: manifest.generator.sourceDigest, invariantHits, meanLetters: profile.meanLetters, uniqueSpellings: profile.uniqueSpellings, meanAttempts: core.attempts / core.counts, ...core, attemptHistogram: Object.fromEntries([...attemptHistogram].sort(([a], [b]) => a-b)) };
await writeFile(out,JSON.stringify(report,null,2));
