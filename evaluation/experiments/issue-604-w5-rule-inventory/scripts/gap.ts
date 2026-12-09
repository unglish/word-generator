// Gap spellings (#604 W5): spell each gap entry's sounds 1,000 times with each writer, no gap stage.
//   REPO=<checkout> bun gap.ts --out <dir> [--draws 1000] [--writer fitted-pair-trigram]
// A constructed sample: the sounds are built by hand (one syllable, or the split shown), stress on the
// first syllable. The writer gets seeded spell streams 1..draws. Legacy here is the writer alone (the gap
// stage replaces its output in the pipeline).
import { writeFileSync, mkdirSync } from "node:fs";
const R = process.env.REPO; if (!R) throw new Error("Set REPO");
const arg = (n: string, f?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : f; };
const OUT = arg("out")!, DRAWS = Number(arg("draws", "1000")), WRITER = arg("writer", "fitted-pair-trigram")!;
mkdirSync(OUT, { recursive: true });
const { englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const writers = { legacy: createWriterFromLanguage(englishConfig), [WRITER]: createWriterFromLanguage({ ...englishConfig, writer: WRITER, gapSpellings: [], doubling }) };
const ph = (s: string) => { const p = englishConfig.phonemes.find((x: any) => x.sound === s); if (!p) throw new Error(`no phoneme ${s}`); return { ...p }; };
/** Split sounds into syllables: a consonant run before a vowel is that vowel's onset; trailing consonants are the last coda. */
function syllables(sounds: string[]) {
  const sylls: any[] = []; let onset: any[] = [];
  for (const s of sounds) {
    const p = ph(s);
    if (p.nucleus) { sylls.push({ onset, nucleus: [p], coda: [] }); onset = []; }
    else onset.push(p);
  }
  if (onset.length) sylls.at(-1).coda.push(...onset);
  sylls[0].stress = "ˈ";
  return sylls;
}
const lines = [`# Gap spellings: what each writer writes for the listed sounds`, "",
  `Constructed sample: each entry's sounds as one root (syllables split before each vowel, first syllable stressed), spelled ${DRAWS} times on seeded spell streams 1 to ${DRAWS}. No gap stage. Every listed word is also a dictionary root the fitted tables were fitted on, so the trigram's rate of the real spelling is in-sample.`, "",
  `| entry | sounds | gap writes | legacy writer: top spellings | legacy: share of the gap's spelling | ${WRITER}: top spellings | ${WRITER}: share of the gap's spelling |`, "|---|---|---|---|---:|---|---:|"];
const byName = new Map<string, any[]>();
for (const g of englishConfig.gapSpellings ?? []) { const k = g.phonemes.join(" "); byName.set(k, [...(byName.get(k) ?? []), g]); }
for (const [key, entries] of byName) {
  const sounds = key.split(" ");
  const targets = new Set(entries.map((e: any) => e.replacement));
  const cells: string[] = [];
  for (const [name, w] of Object.entries(writers)) {
    const counts: Record<string, number> = {};
    for (let i = 1; i <= DRAWS; i++) {
      const out = writeRoot(w, { syllables: syllables(sounds), rand: createSeededRng(i) });
      counts[out.written.clean] = (counts[out.written.clean] ?? 0) + 1;
    }
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([s, n]) => `${s} ${n}`).join(", ");
    const share = [...targets].reduce((n, t) => n + (counts[t] ?? 0), 0);
    cells.push(top, `${(100 * share / DRAWS).toFixed(1)}%`);
  }
  const gapWrites = entries.map((e: any) => `${e.replacement}${e.weight ? ` (${e.weight})` : ""}`).join(", ");
  lines.push(`| ${entries.map((e: any) => e.name).join(", ")} | /${key}/ | ${gapWrites} | ${cells.join(" | ")} |`);
}
writeFileSync(`${OUT}/gap-spellings.md`, lines.join("\n") + "\n");
console.log(lines.join("\n"));
