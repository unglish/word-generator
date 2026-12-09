// Held-out real-word score with the read-back writers (#604 W4), under two splits, adapted from the trigram worker's
// heldout.ts. For each fold, the pair chain tables and the read-back reader's keyed pairs are refitted from the aligned
// roots outside it, and that fold's roots are spelled. The read-back thresholds are the shipped table's (the
// dictionary's own held-out 5th percentile, computed once over the scorer folds). The aligner was fitted on every fold.
// In the spelling split, replicate 0 of every column and the dictionary's own spelling are also read back by three
// readers fitted without the fold: the chosen stress-keyed reader, the plain pair chain at order 3, and the WX2
// letter reader; and per-sound letter groups are collected.
//   REPO=$PWD bun heldout-rb.ts CMU ROOT_JSON ALIGNED.jsonl DICT_SCORES.jsonl OUT_PREFIX
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { readAligned } from "./ngram.ts";
import { buildChain, chainTables, readChain } from "./chain.ts";
import { fromAligned, LetterReader, read as readLetters, scores as letterScores } from "./letter-reader.ts";
import { SPIKE } from "./readers.ts";
import { keyedOf } from "./stress-reader.ts";
const R = process.env.REPO!;
const [source, phaseOne, alignedPath, dictPath, outPrefix] = process.argv.slice(2);
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
const S = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { writeRoot, createWriterFromLanguage } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const { fitReadBackPairs } = await import(`${R}/evaluation/corpus/writer-fit.ts`);
const { createReadBackReader, readBackFallback, readBackBucket } = await import(`${R}/src/core/writers/read-back.ts`);
const { createFittedReadBackWriter } = await import(`${R}/src/core/writers/fitted-read-back.ts`);
const { createFittedPairChainWriter } = await import(`${R}/src/core/writers/fitted-pair-chain.ts`);
const { loadFittedReadBackTable } = await import(`${R}/src/core/writers/fitted-read-back-data.ts`);

const roots = await loadWriterRoots(source, phaseOne);
const spellings: string[] = await readSpellings();
const targets = roots.usable.map(({ spelling, syllables }: any) => ({ spelling, syllableCount: syllables.length, syllables }));
const aligned = readAligned(alignedPath);
const alignedBy = new Map(aligned.map((r) => [r.spelling, r]));
const familyOf = (spelling: string) => createHash("sha256").update(`writer-family-fold-v1:${spelling.slice(0, 5)}`).digest().readUInt32BE(0) % S.FOLD_COUNT;
const splits: Record<string, (spelling: string) => number> = { spelling: S.foldOf, family: familyOf };
const fallback = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const inventory = englishConfig.phonemes.map((p: any) => p.sound);
const thresholds = loadFittedReadBackTable().thresholds;
const legacy = createWriterFromLanguage(englishConfig);
const letter = new LetterReader(fromAligned(aligned));
const VOWELS = new Set(["ə", "ɪ", "i:", "ɛ", "æ", "ɑ", "ɔ", "ʊ", "u", "ʌ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "ɚ", "ɜ"]);
const vowelBucket = (sounds: string[]) => { const n = sounds.filter((s) => VOWELS.has(s)).length; return n >= 4 ? "4+" : String(Math.max(1, n)); };
const dict = readFileSync(dictPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const plainThr: Record<string, number> = {};
{ const by: Record<string, number[]> = {}; for (const r of dict) (by[vowelBucket(r.sounds.split(" "))] ??= []).push(r.cols.dict.post3);
  for (const [b, a] of Object.entries(by)) { a.sort((x, y) => x - y); plainThr[b] = a[Math.floor(0.05 * (a.length - 1))]; } }
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const soundsOf = (syl: any[]) => syl.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound));
const COLS = ["legacy", "bigram", "trigram", "bigram+read-back", "trigram+read-back"] as const;
const ROWS = ["1", "2", "3", "4+", "all"] as const;
const REPLICATES = 5;

function reference(foldOf: (s: string) => number) {
  const total = new Map<string, number>(); const byFold = Array.from({ length: S.FOLD_COUNT }, () => new Map<string, number>());
  for (const s of spellings) for (const t of S.trigrams(s)) { total.set(t, (total.get(t) ?? 0) + 1); byFold[foldOf(s)].set(t, (byFold[foldOf(s)].get(t) ?? 0) + 1); }
  return { spellings: new Set(spellings), total, byFold };
}
const groupsOf = (units: string[], sounds: string[]) => {
  const out: [string, string][] = [];
  for (let i = 0; i < units.length; i++) {
    if (i + 1 < units.length && units[i + 1] === "") { out.push([`${sounds[i]} ${sounds[i + 1]}`, units[i]]); i++; } else out.push([sounds[i], units[i]]);
  }
  return out;
};
const summary: string[] = ["| Writer | Split | Exact | Writer rare | Real word |", "| --- | --- | ---: | ---: | ---: |"];
const sections: string[] = [];
const misread: Record<string, Record<string, number>> = {};
const variety: Record<string, Map<string, Map<string, number>>> = {};
const addVariety = (col: string, groups: [string, string][]) => { const v = (variety[col] ??= new Map()); for (const [s, l] of groups) { const m = v.get(s) ?? v.set(s, new Map()).get(s)!; m.set(l, (m.get(l) ?? 0) + 1); } };
const t0 = Date.now();
for (const [split, foldOf] of Object.entries(splits)) {
  const ref = split === "spelling" ? S.trigramReference(spellings) : reference(foldOf);
  const cells: Record<string, any> = {};
  for (const c of COLS) cells[c] = Object.fromEntries(ROWS.map((r) => [r, { targets: 0, n: Array(REPLICATES).fill(0), exact: Array(REPLICATES).fill(0), rare: Array(REPLICATES).fill(0), real: Array(REPLICATES).fill(0) }]));
  const errors: Record<string, number> = Object.fromEntries(COLS.map((c) => [c, 0]));
  for (let fold = 0; fold < S.FOLD_COUNT; fold++) {
    const train = aligned.filter((r) => foldOf(r.spelling) !== fold);
    const tables = chainTables(train);
    const src = { alignment: "scratch" } as any;
    const bigram = { version: "fitted-pair-bigram-v1", source: src, ...tables.bigram };
    const trigrams = { version: "fitted-pair-trigram-v1", source: src, ...tables.trigrams };
    const { pairs, histories } = fitReadBackPairs(train as any);
    const rbFallback = readBackFallback(pairs, inventory, fallback);
    const readBack = { version: "fitted-read-back-v1", source: src, pairs, histories, thresholds };
    const writers: Record<string, any> = {
      legacy,
      bigram: createFittedPairChainWriter("b", { table: bigram, fallback }),
      trigram: createFittedPairChainWriter("t", { table: bigram, trigrams, fallback }),
      "bigram+read-back": createFittedReadBackWriter("brb", { table: bigram, fallback, readBack, readBackFallback: rbFallback }),
      "trigram+read-back": createFittedReadBackWriter("trb", { table: bigram, trigrams, fallback, readBack, readBackFallback: rbFallback }),
    };
    const grade = split === "spelling";
    const stressReader = grade ? createReadBackReader(pairs, histories, rbFallback) : undefined;
    const plain3 = grade ? buildChain(tables, 3, fallback) : undefined;
    if (grade) letter.setFold(fold);
    const gradeOne = (col: string, word: string, t: any) => {
      const keyed = keyedOf(t.syllables); const sounds = soundsOf(t.syllables);
      const m = (misread[col] ??= { n: 0, stress: 0, plain: 0, letter: 0 }); m.n++;
      if (stressReader!.read(word, keyed).score < thresholds[readBackBucket(keyed.tags.length)]) m.stress++;
      if (readChain(plain3!, word, sounds).posterior < plainThr[vowelBucket(sounds)]) m.plain++;
      const ls = letterScores(readLetters(letter, word, sounds), sounds);
      if (ls.weakestConsonant < SPIKE.consonant || ls.weakestVowel < SPIKE.vowel) m.letter++;
    };
    for (const t of targets) {
      if (foldOf(t.spelling) !== fold) continue;
      const rows = [S.bucketOf(t.syllableCount), "all"];
      for (const c of COLS) for (const r of rows) cells[c][r].targets++;
      if (grade) {
        gradeOne("dictionary", t.spelling, t);
        const a = alignedBy.get(t.spelling);
        if (a) addVariety("dictionary", groupsOf(a.pairs.flatMap((p) => p.sounds.length === 2 ? [p.letters, ""] : [p.letters]), soundsOf(t.syllables)));
      }
      for (let rep = 0; rep < REPLICATES; rep++) {
        const seed = S.writerSeed(t.spelling, rep);
        for (const c of COLS) {
          let o: string, units: string[];
          try { const out = writeRoot(writers[c], { syllables: copy(t.syllables), rand: createSeededRng(seed) }); o = out.written.clean.toLowerCase(); units = out.spelling.current().units.map((u: any) => u.selected); } catch { errors[c]++; continue; }
          const rare = S.isRare(ref, o, foldOf(t.spelling));
          for (const r of rows) { const cell = cells[c][r]; cell.n[rep]++; if (o === t.spelling) cell.exact[rep]++; if (rare) cell.rare[rep]++; if (o !== t.spelling && ref.spellings.has(o)) cell.real[rep]++; }
          if (grade && rep === 0) { gradeOne(c, o, t); addVariety(c, groupsOf(units, soundsOf(t.syllables))); }
        }
      }
    }
    console.error(split, fold, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
  const fmt = (cell: any, k: string) => S.formatRate((cell[k] as number[]).map((x, i) => 100 * x / cell.n[i]).sort((a, b) => a - b));
  for (const c of COLS) {
    const all = cells[c].all;
    summary.push(`| ${c} | ${split} | ${fmt(all, "exact")} | ${fmt(all, "rare")} | ${fmt(all, "real")} |`);
    sections.push(`### ${c}, ${split} split\n\nErrors: ${errors[c]}.\n\n| Root syllables | Roots | Exact | Writer rare | Real word |\n| --- | ---: | ---: | ---: | ---: |\n${ROWS.map((r) => `| ${r} | ${cells[c][r].targets} | ${fmt(cells[c][r], "exact")} | ${fmt(cells[c][r], "rare")} | ${fmt(cells[c][r], "real")} |`).join("\n")}\n`);
  }
}
const pct = (x: number, n: number) => `${(100 * x / n).toFixed(1)}%`;
const misreadTable = ["| Spelling | Roots | Stress-keyed reader (chosen; grades its own writers) | Plain pair chain reader, order 3 | WX2 letter reader |", "| --- | ---: | ---: | ---: | ---: |",
  ...["dictionary", ...COLS].map((c) => { const m = misread[c]; return `| ${c} | ${m.n} | ${pct(m.stress, m.n)} | ${pct(m.plain, m.n)} | ${pct(m.letter, m.n)} |`; })];
const entropy = (m: Map<string, number>) => { const n = [...m.values()].reduce((a, b) => a + b, 0); let h = 0; for (const c of m.values()) { const p = c / n; h -= p * Math.log(p); } return h; };
const jsd = (p: Map<string, number>, q: Map<string, number>) => {
  const np = [...p.values()].reduce((a, b) => a + b, 0), nq = [...q.values()].reduce((a, b) => a + b, 0); let d = 0;
  for (const k of new Set([...p.keys(), ...q.keys()])) { const a = (p.get(k) ?? 0) / np, b = (q.get(k) ?? 0) / nq, m = (a + b) / 2; if (a > 0) d += 0.5 * a * Math.log2(a / m); if (b > 0) d += 0.5 * b * Math.log2(b / m); }
  return d;
};
const VCOLS = ["dictionary", "trigram", "trigram+read-back", "bigram", "bigram+read-back"];
const SOUNDS = ["i:", "ɪ", "ɛ", "æ", "ɑ", "ɔ", "ʌ", "ʊ", "u", "eɪ", "aɪ", "əʊ", "aʊ", "ɚ", "ə", "k", "s", "z", "f", "ʃ", "tʃ", "dʒ", "g", "j"];
const varietyTable = [`| Sound | ${VCOLS.join(" | ")} |`, `| --- | ${VCOLS.map(() => "---").join(" | ")} |`];
for (const s of SOUNDS) varietyTable.push(`| /${s}/ | ${VCOLS.map((c) => { const m = variety[c]?.get(s); if (!m) return "—"; const top = [...m].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([l, n]) => `${l} ${(100 * n / [...m.values()].reduce((a, b) => a + b, 0)).toFixed(0)}%`).join(", "); return `${m.size} / ${Math.exp(entropy(m)).toFixed(2)}${c === "dictionary" ? "" : ` / ${jsd(m, variety.dictionary.get(s)!).toFixed(4)}`} (${top})`; }).join(" | ")} |`);
const meanJsd = VCOLS.slice(1).map((c) => { let w = 0, n = 0; for (const [s, m] of variety[c]) { const q = variety.dictionary.get(s); if (!q) continue; const k = [...m.values()].reduce((a, b) => a + b, 0); w += k * jsd(m, q); n += k; } return `${c} ${(w / n).toFixed(4)}`; });
writeFileSync(`${outPrefix}.md`, `# Held-out writer real-word score with read-back, two splits\n\nFor each fold, the pair chain tables and the read-back reader's keyed pairs are refitted from the aligned roots outside it and that fold's roots are spelled. The read-back thresholds are the shipped table's. The aligner was fitted on every fold in both splits. Spelling split: the scorer's folds. Family split: SHA-256 of \`writer-family-fold-v1:\` and the first five letters, modulo 10. ${REPLICATES} replicates, the scorer's seeds. ${targets.length} roots.\n\n## Summary, all roots\n\n${summary.join("\n")}\n\n## Misread rate, spelling split, replicate 0\n\n${misreadTable.join("\n")}\n\n## Variety, spelling split, replicate 0\n\nDistinct letter groups / effective number exp(H) / JS divergence from the dictionary (top three groups). Mean JSD over all sounds, weighted by count: ${meanJsd.join("; ")}.\n\n${varietyTable.join("\n")}\n\n${sections.join("\n")}`);
console.log(summary.join("\n")); console.log(misreadTable.join("\n"));
