// Sample dump for issue grooming. Writes one JSON line per seed.
// Usage: node --import tsx dump.mts <repoRoot> <writer: trigram|legacy> <morphology: on|off> <firstSeed> <count> <out.jsonl>
import { createWriteStream } from "node:fs";
import { once } from "node:events";

const [repo, writer, morph, first, count, out] = process.argv.slice(2);
const { createGenerator } = await import(`${repo}/src/core/generate.ts`);
const { englishConfig, legacyEnglishConfig } = await import(`${repo}/src/config/english.ts`);
const generator = createGenerator(writer === "legacy" ? legacyEnglishConfig : englishConfig);
const stream = createWriteStream(out);

const syl = (s: any) => ({
  o: s.onset.map((p: any) => p.sound),
  n: s.nucleus.map((p: any) => p.sound),
  c: s.coda.map((p: any) => p.sound),
  ...(s.stress ? { s: s.stress } : {}),
});

let thrown = 0;
for (let seed = Number(first); seed < Number(first) + Number(count); seed++) {
  let line: string;
  try {
    const word = generator.generateWord({ seed, trace: true, morphology: morph === "on" });
    const t = word.trace;
    line = JSON.stringify({
      seed,
      w: word.written.clean,
      ipa: word.pronunciation,
      root: word.lexical?.root.map(syl),
      full: word.lexical?.syllables.map(syl),
      rootStart: word.lexical?.rootSyllableStart,
      rootW: t.baseSpelling?.surface,
      pre: t.morphology?.prefix,
      suf: t.morphology?.suffix,
      repairs: [...new Set(t.repairs.map((r: any) => r.rule))],
      gs: t.graphemeSelections.map((g: any) => `${g.phoneme}>${g.emitted}`),
    });
  } catch (error) {
    thrown++;
    line = JSON.stringify({ seed, error: String(error) });
  }
  if (!stream.write(line + "\n")) await once(stream, "drain");
}
stream.end();
await once(stream, "finish");
console.log(`${out}: ${count} seeds from ${first}, ${thrown} threw`);
