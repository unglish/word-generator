// W6 measures: legacyEnglishConfig (today's default, byte-identical) vs englishConfig (new default).
import { readFileSync, writeFileSync } from "node:fs";
const R = "/Users/ryanbetts/Code/unglish/word-generator/.claude/worktrees/agent-aa4a1c0696643fe1a";
const S = "/private/tmp/claude-501/-Users-ryanbetts--t3-worktrees-word-generator-t3-66a4b846-105440beea6c1edf/c95cf33f-fa87-43e1-beca-00cbe64388cc/scratchpad";
const { createGenerator, englishConfig, generateWord } = await import(`${R}/src/index.ts`);
const { legacyEnglishConfig } = await import(`${R}/src/config/english.ts`);
const real = new Set(readFileSync(`${S}/inputs/cmudict.dict`, "utf8").split("\n").map((l) => l.split(" ")[0].replace(/\(\d+\)$/, "")).filter((w) => /^[a-z]+$/.test(w)));
const base = 2_604_000, count = 20_000;
const gens: [string, any][] = [["legacy (today)", createGenerator(legacyEnglishConfig)], ["trigram (new)", createGenerator(englishConfig)]];
const out: string[] = [];
const res: Record<string, any> = {};
for (const [name, g] of gens) {
  for (let s = 1; s <= 300; s++) g.generateWord({ seed: s });
  let letters = 0, realN = 0, throws = 0; const words: string[] = [];
  const t0 = performance.now();
  for (let seed = base; seed < base + count; seed++) {
    try { const w = g.generateWord({ seed, trace: true }); const c = w.written.clean; words.push(c); letters += c.length; if (real.has(c)) realN++; } catch { throws++; }
  }
  res[name] = { msTrace: (performance.now() - t0) / count, letters: letters / words.length, real: realN, throws, words, msPlain: [] as number[] };
}
for (let rep = 0; rep < 3; rep++) for (const [name, g] of gens) {
  const t0 = performance.now();
  for (let seed = base; seed < base + count; seed++) { try { g.generateWord({ seed }); } catch { /* */ } }
  res[name].msPlain.push((performance.now() - t0) / count);
}
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[1];
for (const [name] of gens) {
  const r = res[name];
  out.push(`${name}: real ${r.real} (${(100 * r.real / count).toFixed(2)}%), letters/word ${r.letters.toFixed(3)}, ms/word no trace ${median(r.msPlain).toFixed(4)} [${r.msPlain.map((x: number) => x.toFixed(4)).join(", ")}], with trace ${r.msTrace.toFixed(4)}, throws ${r.throws}`);
}
out.push(`ratio no trace ${(median(res[gens[1][0]].msPlain) / median(res[gens[0][0]].msPlain)).toFixed(2)}x, with trace ${(res[gens[1][0]].msTrace / res[gens[0][0]].msTrace).toFixed(2)}x`);
out.push("", "Pairs:");
for (let i = 0; i < 20; i++) out.push(`${base + i}: ${res[gens[0][0]].words[i]} -> ${res[gens[1][0]].words[i]}`);
// Packet check: the packet's trigram column against the public default generateWord.
let rows = 0, match = 0; const miss: string[] = [];
for (const b of [2604000, 2704000, 2804000, 2904000]) {
  const p = JSON.parse(readFileSync(`${S}/w6-packet/raw/main/packet-${b}-fitted-pair-trigram.json`, "utf8"));
  for (const row of p.rows) {
    rows++;
    const w = generateWord({ seed: row.seed, trace: true });
    if (w.written.clean === row.other.word && w.pronunciation === row.other.sounds) match++; else miss.push(`${row.seed} ${row.other.word}/${w.written.clean}`);
  }
}
out.push("", `Packet: ${match} of ${rows} rows match the new default (word and sounds). ${miss.slice(0, 10).join("; ")}`);
// Rare onset spellings at word start, as a flag for short-monosyllable review.
for (const [name] of gens) {
  const ws: string[] = res[name].words;
  const counts = Object.fromEntries(["ps", "pf", "kh", "gn", "wh", "rh", "pn", "mn", "ph"].map((o) => [o, ws.filter((w) => w.startsWith(o)).length]));
  out.push(`${name} word-initial: ${JSON.stringify(counts)}`);
}
writeFileSync(`${S}/w6/measures.txt`, out.join("\n") + "\n");
console.log(out.join("\n"));
