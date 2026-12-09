// Fork B: how the speller uses the reader. Held out by the scorer's folds: for each fold the chain tables (writers
// and the chain reader) are refitted without it. Each root's sounds are drawn KMAX times in a row from one
// createSeededRng(writerSeed(spelling, 0)) stream per writer order, so the first K draws are what a K-draw writer
// sees. Every draw is read back. Options, for each K:
//   best:     keep the draw that reads back best (earliest on ties)
//   weighted: pick among the K at random, weighted by read-back score (pick roll from a separate stream)
//   redraw:   keep the first draw not flagged; if all K are flagged, the best seen
// The flag is the reader form below the dictionary's held-out 5th percentile for the root's syllable bucket.
//   REPO=$PWD bun forkb.ts CMU ROOT_JSON ALIGNED.jsonl DICT_SCORES.jsonl OUT_PREFIX [LIMIT_PER_FOLD]
// env FORM (post3 | w3), READER (same | 3)
import { readFileSync, writeFileSync } from "node:fs";
import { readAligned } from "./ngram.ts";
import { buildChain, chainTables, readChain } from "./chain.ts";
import { fromAligned, LetterReader, read as readLetters, scores as letterScores } from "./letter-reader.ts";
import { SPIKE } from "./readers.ts";
import { keyedOf, makeStressReader } from "./stress-reader.ts";
const R = process.env.REPO!;
const FORM = "postS";
const READER = "stress";
const [source, phaseOne, alignedPath, dictPath, outPrefix, limitArg] = process.argv.slice(2);
const limit = limitArg ? Number(limitArg) : Infinity;
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const S = await import(`${R}/evaluation/corpus/real-word-score.ts`);
const { writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { englishConfig } = await import(`${R}/src/config/english.ts`);
const { createFittedPairChainWriter } = await import(`${R}/src/core/writers/fitted-pair-chain.ts`);
const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
const fallback = adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback;
const aligned = readAligned(alignedPath);
const roots = await loadWriterRoots(source, phaseOne);
const letter = new LetterReader(fromAligned(aligned));
const stressReader = makeStressReader(aligned, englishConfig.phonemes.map((p: any) => p.sound), fallback);
const VOWELS = new Set(["ə", "ɪ", "i:", "ɛ", "æ", "ɑ", "ɔ", "ʊ", "u", "ʌ", "eɪ", "aɪ", "aʊ", "ɔɪ", "əʊ", "ɚ", "ɜ"]);
const bucketOf = (sounds: string[]) => { const n = sounds.filter((s) => VOWELS.has(s)).length; return n >= 4 ? "4+" : String(Math.max(1, n)); };
// Thresholds: the dictionary's held-out 5th percentile of the form, per bucket, for chain-3 and chain-2 readers.
const dict = readFileSync(dictPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const thresholds: Record<string, Record<string, number>> = {};
for (const form of [FORM]) {
  const by: Record<string, number[]> = {};
  for (const r of dict) (by[bucketOf(r.sounds.split(" "))] ??= []).push(r.cols.dict[form]);
  thresholds[form] = Object.fromEntries(Object.entries(by).map(([b, a]) => { a.sort((x, y) => x - y); return [b, a[Math.floor(0.05 * (a.length - 1))]]; }));
}
const plainThr: Record<string, number> = {};
{ const by: Record<string, number[]> = {}; for (const r of dict) (by[bucketOf(r.sounds.split(" "))] ??= []).push(r.cols.dict.post3);
  for (const [bk, a] of Object.entries(by)) { a.sort((x, y) => x - y); plainThr[bk] = a[Math.floor(0.05 * (a.length - 1))]; } }
const copy = (root: any[]) => root.map((s) => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const soundsOf = (syl: any[]) => syl.flatMap((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound));
const KMAX = 16, KS = [1, 2, 4, 8, 16];
const OPTIONS = ["best", "weighted", "redraw"] as const;
const weakestOf = (units: { letters: string; sounds: string[]; share: number }[]) => units.reduce((m, u) => Math.min(m, u.share), 1);
/** Letter groups per sound key (one sound, or two sounds a pair spells together), from units and sounds. */
const groupsOf = (units: string[], sounds: string[]) => {
  const out: [string, string][] = [];
  for (let i = 0; i < units.length; i++) {
    if (i + 1 < units.length && units[i + 1] === "") { out.push([`${sounds[i]} ${sounds[i + 1]}`, units[i]]); i++; } else out.push([sounds[i], units[i]]);
  }
  return out;
};
type Tally = { n: number; plainFlagged: number; flagged: number; letterFlagged: number; exact: number; firstKept: number; allFlagged: number; draws: number; variety: Map<string, Map<string, number>> };
const tally = new Map<string, Tally>();
const T = (key: string) => tally.get(key) ?? tally.set(key, { n: 0, plainFlagged: 0, flagged: 0, letterFlagged: 0, exact: 0, firstKept: 0, allFlagged: 0, draws: 0, variety: new Map() }).get(key)!;
const addVariety = (t: Tally, groups: [string, string][]) => { for (const [s, l] of groups) { const m = t.variety.get(s) ?? t.variety.set(s, new Map()).get(s)!; m.set(l, (m.get(l) ?? 0) + 1); } };
const letterCache = new Map<string, boolean>();
const letterFlag = (word: string, sounds: string[]) => {
  const k = `${word}\t${sounds.join(" ")}`; let v = letterCache.get(k);
  if (v === undefined) { const s = letterScores(readLetters(letter, word, sounds), sounds); v = s.weakestConsonant < SPIKE.consonant || s.weakestVowel < SPIKE.vowel; letterCache.set(k, v); }
  return v;
};
const examples: string[] = [];
const t0 = Date.now();
for (let fold = 0; fold < S.FOLD_COUNT; fold++) {
  const train = aligned.filter((r) => r.fold !== fold);
  const tables = chainTables(train);
  const source = { alignment: "scratch" } as any;
  const bigram = { version: "fitted-pair-bigram-v1", source, ...tables.bigram };
  const trigrams = { version: "fitted-pair-trigram-v1", source, ...tables.trigrams };
  const writers: Record<number, any> = {
    2: createFittedPairChainWriter("b", { table: bigram, fallback }),
    3: createFittedPairChainWriter("t", { table: bigram, trigrams, fallback }),
  };
  const plain3 = buildChain(tables, 3, fallback);
  stressReader.forFold(fold);
  letter.setFold(fold); letterCache.clear();
  const byFold = new Map(train.length ? [] : []);
  const alignedHere = new Map(aligned.filter((r) => r.fold === fold).map((r) => [r.spelling, r]));
  const targets = roots.usable.filter((r: any) => S.foldOf(r.spelling) === fold).slice(0, limit);
  for (const t of targets) {
    const sounds = soundsOf(t.syllables); const b = bucketOf(sounds); const keyed = keyedOf(t.syllables);
    const a = alignedHere.get(t.spelling);
    if (a) {
      const dictUnits = a.pairs.flatMap((p) => p.sounds.length === 2 ? [p.letters, ""] : [p.letters]);
      const dictT = T("dictionary"); dictT.n++; addVariety(dictT, groupsOf(dictUnits, sounds));
    }
    for (const order of [2, 3]) {
      const rand = createSeededRng(S.writerSeed(t.spelling, 0));
      const pick = createSeededRng(S.writerSeed(t.spelling, 1000 + order));
      const thr = thresholds[FORM][b];
      const draws: { word: string; units: string[]; score: number }[] = [];
      for (let k = 0; k < KMAX; k++) {
        const r = writeRoot(writers[order], { syllables: copy(t.syllables), rand });
        const word = r.written.clean.toLowerCase();
        const units = r.spelling.current().units.map((u: any) => u.selected as string);
        draws.push({ word, units, score: stressReader.score(fold, word, keyed).postS });
      }
      const picks = pick();
      for (const K of KS) {
        const first = draws.slice(0, K);
        let best = 0; for (let k = 1; k < K; k++) if (first[k].score > first[best].score) best = k;
        const total = first.reduce((s, d) => s + d.score, 0);
        let weighted = K - 1; { let roll = picks * total; for (let k = 0; k < K; k++) { roll -= first[k].score; if (roll < 0) { weighted = k; break; } } }
        let redraw = first.findIndex((d) => d.score >= thr); const allFlagged = redraw < 0; if (allFlagged) redraw = best;
        const chosen: Record<string, number> = { best, weighted, redraw };
        for (const option of OPTIONS) {
          if (K === 1 && option !== "best") continue;
          const key = K === 1 ? `${order}|plain|1` : `${order}|${option}|${K}`;
          const c = first[chosen[option]]; const tt = T(key);
          tt.n++; if (c.score < thr) tt.flagged++; if (letterFlag(c.word, sounds)) tt.letterFlagged++;
          if (readChain(plain3, c.word, sounds).posterior < plainThr[b]) tt.plainFlagged++;
          if (c.word === t.spelling) tt.exact++; if (chosen[option] === 0) tt.firstKept++;
          if (option === "redraw") { if (allFlagged) tt.allFlagged++; tt.draws += allFlagged ? K : redraw + 1; }
          addVariety(tt, groupsOf(c.units, sounds));
        }
        if (K === 8 && order === 3 && examples.length < 400 && draws[0].score < thr) {
          examples.push(`| ${t.spelling} | /${sounds.join(" ")}/ | ${draws[0].word} | ${first[best].word} | ${first[weighted].word} | ${first[redraw].word} |`);
        }
      }
    }
  }
  console.error(`fold ${fold}: ${targets.length}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
// Variety: per sound key, distinct groups, effective number exp(H), top share, and JS divergence from the dictionary.
const entropy = (m: Map<string, number>) => { const n = [...m.values()].reduce((a, b) => a + b, 0); let h = 0; for (const c of m.values()) { const p = c / n; h -= p * Math.log(p); } return h; };
const jsd = (p: Map<string, number>, q: Map<string, number>) => {
  const np = [...p.values()].reduce((a, b) => a + b, 0), nq = [...q.values()].reduce((a, b) => a + b, 0);
  const keys = new Set([...p.keys(), ...q.keys()]); let d = 0;
  for (const k of keys) { const a = (p.get(k) ?? 0) / np, b = (q.get(k) ?? 0) / nq, m = (a + b) / 2; if (a > 0) d += 0.5 * a * Math.log2(a / m); if (b > 0) d += 0.5 * b * Math.log2(b / m); }
  return d;
};
const dictV = T("dictionary").variety;
const summary: any = { form: FORM, reader: READER, thresholds, rows: {} as any };
for (const [key, t] of tally) {
  if (key === "dictionary") continue;
  let jw = 0, jn = 0;
  for (const [s, m] of t.variety) { const q = dictV.get(s); if (!q) continue; const n = [...m.values()].reduce((a, b) => a + b, 0); jw += n * jsd(m, q); jn += n; }
  summary.rows[key] = { n: t.n, plainFlagged: +(100 * t.plainFlagged / t.n).toFixed(2), flagged: +(100 * t.flagged / t.n).toFixed(2), letterFlagged: +(100 * t.letterFlagged / t.n).toFixed(2), exact: +(100 * t.exact / t.n).toFixed(2), firstKept: +(100 * t.firstKept / t.n).toFixed(1), allFlagged: +(100 * t.allFlagged / t.n).toFixed(2), meanDraws: +(t.draws / t.n).toFixed(2), meanJSD: +(jw / jn).toFixed(4) };
}
const SOUNDS = ["i:", "ɪ", "ɛ", "æ", "ɑ", "ɔ", "ʌ", "ʊ", "u", "eɪ", "aɪ", "əʊ", "aʊ", "ɚ", "ə", "k", "s", "z", "f", "ʃ", "tʃ", "dʒ", "g", "j", "k s"];
const perSound: any = {};
for (const s of SOUNDS) {
  perSound[s] = {};
  for (const key of ["dictionary", "3|plain|1", "3|best|8", "3|weighted|8", "3|redraw|8", "2|plain|1", "2|best|8", "2|weighted|8", "2|redraw|8"]) {
    const m = tally.get(key)?.variety.get(s); if (!m) continue;
    const n = [...m.values()].reduce((a, b) => a + b, 0);
    const top = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([l, c]) => `${l} ${(100 * c / n).toFixed(0)}%`).join(", ");
    perSound[s][key] = { n, distinct: m.size, effective: +Math.exp(entropy(m)).toFixed(2), jsd: key === "dictionary" ? 0 : +jsd(m, dictV.get(s)!).toFixed(4), top };
  }
}
writeFileSync(`${outPrefix}.json`, JSON.stringify({ summary, perSound }, null, 1));
writeFileSync(`${outPrefix}-examples.md`, ["| Dictionary | Sounds | First draw (flagged) | best of 8 | weighted of 8 | redraw up to 8 |", "| --- | --- | --- | --- | --- | --- |", ...examples].join("\n"));
console.log(JSON.stringify(summary, null, 1));
