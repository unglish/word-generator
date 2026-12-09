// Respell the dictionary's own roots with the fitted writer (in sample: the tables were fitted on them),
// to tell a table gap from a gap that only generated sounds expose. Writes the same JSONL shape as
// collect.ts for bare roots, so analyze.ts can read it (legacy column = the dictionary spelling).
//   REPO=<checkout> bun dict-respell.ts --dict <aligned.jsonl> --out <file.jsonl> [--writer fitted-pair-trigram] [--draws 3]
import { readFileSync, writeFileSync } from "node:fs";
const R = process.env.REPO; if (!R) throw new Error("Set REPO");
const arg = (n: string, f?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : f; };
const DICT = arg("dict")!, OUT = arg("out")!, WRITER = arg("writer", "fitted-pair-trigram")!, DRAWS = Number(arg("draws", "3"));
const { englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const writer = createWriterFromLanguage({ ...englishConfig, writer: WRITER, gapSpellings: [], doubling });
const bySound = new Map(englishConfig.phonemes.map((p: any) => [p.sound, p]));
const lines: string[] = [];
let skipped = 0, seed = 0;
for (const line of readFileSync(DICT, "utf8").trim().split("\n")) {
  const r = JSON.parse(line);
  const sounds: any[] = []; for (const p of r.pairs) for (const s of p.sounds) sounds.push(s);
  if (sounds.some((s) => !bySound.has(s.sound))) { skipped++; continue; }
  const n = Math.max(...sounds.map((s) => s.syllable)) + 1;
  const syl = Array.from({ length: n }, () => ({ onset: [] as any[], nucleus: [] as any[], coda: [] as any[], stress: undefined as any }));
  // The aligner's order of sounds can differ from syllable order inside a swap; rebuild in syllable order.
  const ordered = [...sounds].sort((a, b) => a.syllable - b.syllable || ["onset", "nucleus", "coda"].indexOf(a.slot) - ["onset", "nucleus", "coda"].indexOf(b.slot));
  for (const s of ordered) { syl[s.syllable][s.slot as "onset"].push({ ...bySound.get(s.sound) }); syl[s.syllable].stress = s.stress === "primary" ? "ˈ" : s.stress === "secondary" ? "ˌ" : undefined; }
  if (syl.some((s) => !s.nucleus.length)) { skipped++; continue; }
  const view = ordered.map((s) => ({ s: s.sound, syl: s.syllable, slot: s.slot, stress: s.stress }));
  for (let d = 0; d < DRAWS; d++) {
    let out: any;
    try { out = writeRoot(writer, { syllables: structuredClone(syl), rand: createSeededRng(++seed) }); } catch { skipped++; continue; }
    const { cells, units } = out.spelling.current();
    const groups: [string, number[]][] = [];
    for (const u of units) { if (u.afterDoubling === "" && groups.length) groups.at(-1)![1].push(...u.phoneIds); else groups.push([u.afterDoubling, [...u.phoneIds]]); }
    void cells;
    lines.push(JSON.stringify({ seed, affixed: false, prefix: null, suffix: null, pron: r.spelling, sounds: view,
      legacy: { writer: r.spelling, root: r.spelling, groups: r.pairs.reduce((acc: any[], p: any) => { const start = acc.flatMap((g: any) => g[1]).length; acc.push([p.letters, p.sounds.map((_: any, i: number) => start + i)]); return acc; }, []), lost: [], events: {}, final: r.spelling },
      other: { root: out.written.clean, groups, lost: [], final: out.written.clean }, checks: [] }));
  }
}
writeFileSync(OUT, lines.join("\n") + "\n");
console.log(`respelled ${lines.length} (${DRAWS} draws per root), skipped ${skipped}`);
