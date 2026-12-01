/**
 * Measure how often engine-drawn nucleus+coda pairs survive post-selection
 * repairs (#555 E3).
 *
 * Aligns the root via `word.lexical.rootSyllableStart` so prefixed words
 * (seed 96 `preaffurnse` = pre+affurnse) are not scored against the prefix.
 * Prefers the `engineDraws` stage (pre-boundary) when present; otherwise
 * `generateSyllables`. Attributes each changed syllable to the first later
 * stage whose after-snapshot differs for that rime.
 *
 * Usage:
 *   node --import tsx evaluation/experiments/issue-555-e3/rime-survival.ts \
 *     --run /path/to/capture --out /path/to/rime-survival.json
 */
import { createReadStream } from "node:fs";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import { parseArgs } from "node:util";

interface SyllableSnap {
  onset: string[];
  nucleus: string[];
  coda: string[];
}

interface StageSnap {
  name: string;
  after: SyllableSnap[];
}

interface Draw {
  profile: string;
  seed: number;
  drawIndex: number;
  word: {
    syllables: Array<{
      onset: { sound: string }[];
      nucleus: { sound: string }[];
      coda: { sound: string }[];
    }>;
    lexical?: { rootSyllableStart: number; root: unknown[] };
    trace?: {
      engine?: string;
      stages?: StageSnap[];
      structural?: Array<{ event: string; syllableIndex?: number }>;
      morphology?: { prefix?: string; suffix?: string; template?: string };
    };
  };
}

function rimeKey(syllable: { nucleus: string[]; coda: string[] }): string {
  return `${syllable.nucleus.join(" ")}|${syllable.coda.join(" ")}`;
}

function surfaceRime(syllable: Draw["word"]["syllables"][number]): string {
  return `${syllable.nucleus.map((p) => p.sound).join(" ")}|${syllable.coda.map((p) => p.sound).join(" ")}`;
}

function rootSpan(draw: Draw, drawnCount: number): { start: number; count: number } {
  const lexical = draw.word.lexical;
  if (lexical && typeof lexical.rootSyllableStart === "number" && Array.isArray(lexical.root)) {
    return { start: lexical.rootSyllableStart, count: lexical.root.length };
  }
  // Historical captures without lexical: assume no prefix (root at 0).
  return { start: 0, count: drawnCount };
}

function pickDrawnStage(stages: StageSnap[]): StageSnap | undefined {
  return stages.find((s) => s.name === "engineDraws") ?? stages.find((s) => s.name === "generateSyllables");
}

function attributeStage(
  stages: StageSnap[],
  drawnStageName: string,
  rootStart: number,
  syllableIndex: number,
  before: string,
  finalRime: string,
): string {
  if (before === finalRime) return "survived";
  let previous = before;
  let seenDrawn = false;
  for (const stage of stages) {
    if (stage.name === drawnStageName) {
      seenDrawn = true;
      // generateSyllables after may already include boundary; still attribute later diffs.
      const atRoot = stage.after[syllableIndex];
      if (atRoot) previous = rimeKey(atRoot);
      continue;
    }
    if (!seenDrawn) continue;
    const snap = stage.after[rootStart + syllableIndex] ?? stage.after[syllableIndex];
    if (!snap) continue;
    const key = rimeKey(snap);
    if (key !== previous) return stage.name;
    previous = key;
  }
  if (before !== finalRime) {
    const structural = ["adjustBoundary", "repair_vowel_hiatus", "morphology"];
    return structural[0] ?? "unattributed";
  }
  return "unattributed";
}

async function* readDraws(path: string): AsyncGenerator<Draw> {
  const stream = createReadStream(path).pipe(createGunzip());
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.trim()) continue;
    yield JSON.parse(line) as Draw;
  }
}

async function main() {
  const { values } = parseArgs({
    options: { run: { type: "string" }, out: { type: "string" } },
  });
  if (!values.run || !values.out) throw new Error("--run and --out are required.");
  const runDir = resolve(values.run);
  const wordsDir = join(runDir, "words");
  const files = (await readdir(wordsDir))
    .filter((name) => name.endsWith(".jsonl.gz"))
    .sort()
    .map((name) => join(wordsDir, name));
  if (files.length === 0) throw new Error(`No word archives under ${wordsDir}`);

  let words = 0;
  let rimes = 0;
  let survived = 0;
  let wordsWithRewrite = 0;
  let engine: string | undefined;
  const byRepair: Record<string, { syllables: number }> = {};
  const byRootSyllables: Record<string, { rimes: number; survived: number }> = {};
  const boundaryRedraws = { words: 0, events: 0 };

  for (const drawsPath of files) {
    for await (const draw of readDraws(drawsPath)) {
      words++;
      engine ??= draw.word.trace?.engine;
      const stages = draw.word.trace?.stages ?? [];
      const drawnStage = pickDrawnStage(stages);
      if (!drawnStage) continue;
      const generated = drawnStage.after;
      const span = rootSpan(draw, generated.length);
      if (span.count !== generated.length) {
        // Engine drew a different root length than lexical.root — skip.
        continue;
      }
      const rootFinal = draw.word.syllables.slice(span.start, span.start + span.count);
      if (rootFinal.length !== span.count) continue;

      const bucket = byRootSyllables[String(span.count)] ??= { rimes: 0, survived: 0 };
      let wordRewrote = false;
      const redrawEvents = (draw.word.trace?.structural ?? []).filter(
        (e) => e.event === "onsetNeighborRedraw",
      );
      if (redrawEvents.length) {
        boundaryRedraws.words++;
        boundaryRedraws.events += redrawEvents.length;
      }

      for (let i = 0; i < span.count; i++) {
        rimes++;
        bucket.rimes++;
        const before = rimeKey(generated[i]);
        const after = surfaceRime(rootFinal[i]);
        if (before === after) {
          survived++;
          bucket.survived++;
        } else {
          wordRewrote = true;
          const stage = attributeStage(stages, drawnStage.name, span.start, i, before, after);
          const slot = byRepair[stage] ??= { syllables: 0 };
          slot.syllables++;
        }
      }
      if (wordRewrote) wordsWithRewrite++;
    }
  }

  const report = {
    engine,
    words,
    rimes,
    survived,
    survivalRate: rimes ? survived / rimes : null,
    wordsWithAnyRewrite: wordsWithRewrite,
    wordsWithAnyRewriteRate: words ? wordsWithRewrite / words : null,
    byRootSyllables: Object.fromEntries(
      Object.entries(byRootSyllables).map(([k, v]) => [
        k,
        { ...v, survivalRate: v.rimes ? v.survived / v.rimes : null },
      ]),
    ),
    attributionByStage: byRepair,
    onsetNeighborRedraws: boundaryRedraws,
    notes:
      "Root aligned via lexical.rootSyllableStart. Drawn rimes from engineDraws when present, else generateSyllables.",
  };

  const out = resolve(values.out);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

await main();
