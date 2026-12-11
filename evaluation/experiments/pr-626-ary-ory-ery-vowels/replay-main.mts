// Regenerate seeds that pick -ary/-ory/-ery with main's suffix definitions
// (no affix stress, -ery as /ɛ r i:/) and compare with a reference dump.
// Usage: npx tsx replay-main.mts <repoRoot> <trigram|legacy> <dump.jsonl> <compare: main|branch>
import { readFileSync } from "node:fs";
const [repo, writer, dumpPath, compare] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/index.ts`);
const { englishConfig, legacyEnglishConfig } = await import(`${repo}/src/config/english.ts`);
const base = writer === "legacy" ? legacyEnglishConfig : englishConfig;
const old: Record<string, { phonemes: string[]; nucleus: string }> = {
  ary: { phonemes: ["ɛ", "r", "i:"], nucleus: "ɛ" },
  ory: { phonemes: ["ɔ", "r", "i:"], nucleus: "ɔ" },
  ery: { phonemes: ["ɛ", "r", "i:"], nucleus: "ɛ" },
};
const m = base.morphology;
const mainGen = createGenerator({
  ...base,
  morphology: {
    ...m,
    suffixes: m.suffixes.map((a: any) => old[a.written] ? {
      ...a,
      phonemes: old[a.written].phonemes,
      syllables: [{ onset: [], nucleus: [old[a.written].nucleus], coda: ["r"] }, { onset: [], nucleus: ["i:"], coda: [] }],
    } : a),
  },
});
const rows = readFileSync(dumpPath, "utf8").trim().split("\n").map(l => JSON.parse(l)).filter((r: any) => old[r.suf]);
let same = 0, wDiff = 0, ipaDiff = 0;
const examples: string[] = [];
for (const r of rows) {
  const w = mainGen.generateWord({ seed: r.seed, trace: true });
  if (compare === "main") {
    if (w.written.clean === r.w && w.pronunciation === r.ipa) same++; else examples.push(`${r.seed} ${w.written.clean} ${w.pronunciation} vs ${r.w} ${r.ipa}`);
  } else {
    if (w.written.clean !== r.w) { wDiff++; examples.push(`${r.seed} ${w.written.clean} -> ${r.w}`); }
    if (w.pronunciation !== r.ipa) ipaDiff++;
  }
}
console.log(`${writer} ${compare}: ${rows.length} suffixed words; ${compare === "main" ? `${same} reproduce main exactly` : `${wDiff} spellings and ${ipaDiff} pronunciations differ from main`}`);
for (const e of examples.slice(0, 10)) console.log("  " + e);
