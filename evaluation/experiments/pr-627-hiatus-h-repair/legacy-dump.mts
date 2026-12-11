// #544 evidence: one JSON line per seed for {...englishConfig, rootEngine: "legacy-weighted"}.
// Usage: node --import tsx legacy-dump.mts <repoRoot> <firstSeed> <count> <out.jsonl> [bridgesJson]
// bridgesJson, e.g. '[["h",1],["w",1]]', replaces hiatusPolicy.fallbackBridgeOnsets.
// removed: vowelHiatusFallback bridges that repairHAfterBackVowel later dropped at the same boundary.
// kept: vowelHiatusKept events. hiatus: open vowel-to-vowel boundaries in the final lexical root.
import { createWriteStream } from "node:fs";
import { once } from "node:events";

const [repo, first, count, out, bridges] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig } = await import(`${repo}/src/config/english.ts`);
const gen = createGenerator({
  ...englishConfig,
  rootEngine: "legacy-weighted",
  ...(bridges ? { hiatusPolicy: { ...englishConfig.hiatusPolicy, fallbackBridgeOnsets: JSON.parse(bridges) } } : {}),
});
const stream = createWriteStream(out);
const totals = { words: 0, fallbacks: 0, removed: 0, kept: 0, hiatusBoundaries: 0, hiatusWords: 0, hRepairs: 0 };
for (let seed = Number(first); seed < Number(first) + Number(count); seed++) {
  const w = gen.generateWord({ seed, trace: true });
  const t = w.trace;
  const hr = t.repairs.filter((r: any) => r.rule === "repairHAfterBackVowel");
  const fb = t.structural.filter((e: any) => e.event === "vowelHiatusFallback");
  const removed = fb.filter((e: any) =>
    hr.some((r: any) => r.detail?.endsWith(`syl ${e.leftSyllableIndex}→${e.rightSyllableIndex}`))).length;
  const kept = t.structural.filter((e: any) => e.event === "vowelHiatusKept").length;
  const root = w.lexical?.root ?? [];
  const hiatus = root.filter((s: any, k: number) => k > 0 && root[k - 1].coda.length === 0 && s.onset.length === 0).length;
  totals.words++; totals.fallbacks += fb.length; totals.removed += removed; totals.kept += kept;
  totals.hiatusBoundaries += hiatus; totals.hiatusWords += hiatus > 0 ? 1 : 0; totals.hRepairs += hr.length;
  const line = JSON.stringify({ seed, w: w.written.clean, ipa: w.pronunciation, fb: fb.length, removed, kept, hiatus, hr: hr.length });
  if (!stream.write(line + "\n")) await once(stream, "drain");
}
stream.end();
await once(stream, "finish");
console.log(JSON.stringify({ repo, first, count, bridges, ...totals }));
