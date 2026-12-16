/**
 * Phase B3 (#604 W7): letterLengthTargets ON vs OFF on final ST4 HEAD.
 * - 200,000 lexicon-bare (seeds 8,000,000..8,199,999)
 * - 50,000 lexicon-default (seeds 8,200,000..8,249,999)
 * - 50,000 ST4 root metrics (seeds 4,000,000..4,049,999)
 * - 10-round alternating untraced speed comparison (bare + morph, 5,000 words/round)
 * - 20 default paired words (7,000,000..7,000,019) + 10 monosyllable paired words (from 7,200,000)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import {
  createGenerator,
  englishConfig,
  type LanguageConfig,
} from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/index.ts";
import { fitIdentity, type MappedRootRow } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/evaluation/corpus/fit-tables.ts";
import { onsetInventory, resyllabify, sequencesOf } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/evaluation/corpus/sound-sequences.ts";

const HEAD = "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50";
const MAPPED = "/Users/ryanbetts/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/6b91d174-2709-46a8-ad6e-f71d1390f016/scratch/phase1-audit/mapped-roots.jsonl";
const SPELLINGS_PATH = `${HEAD}/data/cmu/ordinary/spellings.txt`;
const OUT = "/Users/ryanbetts/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/6b91d174-2709-46a8-ad6e-f71d1390f016/scratch/w7-on-st4";
mkdirSync(OUT, { recursive: true });

const ordinarySet = new Set(readFileSync(SPELLINGS_PATH, "utf8").trimEnd().split("\n"));
const bandOnConfig: LanguageConfig = englishConfig;
const bandOffConfig: LanguageConfig = {
  ...englishConfig,
  syllableStructure: {
    ...englishConfig.syllableStructure,
    letterLengthTargets: undefined,
    letterLengthRelaxedAfter: undefined,
  },
};
const genOn = createGenerator(bandOnConfig);
const genOff = createGenerator(bandOffConfig);
const RARE_STARTS = ["ps", "pf", "kh", "gn", "wh", "ph"] as const;
const pct = (n: number, d: number) => `${((100 * n) / (d || 1)).toFixed(2)}%`;

function runLexiconSample(gen: ReturnType<typeof createGenerator>, label: string, firstSeed: number, count: number, morphology: boolean) {
  let monoTotal = 0, monoLettersSum = 0, realWords = 0, attemptsSum = 0, fallbacks = 0;
  const monoBins = new Map<string, number>();
  const startMono = new Map<string, number>();
  const startAll = new Map<string, number>();
  const distinct = new Set<string>();
  const lenBins = new Map<number, number>();
  let totalLetters = 0;

  for (let k = 0; k < count; k++) {
    const w = gen.generateWord({ seed: firstSeed + k, morphology, trace: true });
    const clean = w.written.clean;
    distinct.add(clean);
    if (ordinarySet.has(clean)) realWords++;
    totalLetters += clean.length;
    lenBins.set(clean.length, (lenBins.get(clean.length) ?? 0) + 1);
    const sel = w.trace!.selection!;
    attemptsSum += sel.attemptsExecuted;
    if (sel.status === "fallback") fallbacks++;
    for (const st of RARE_STARTS) if (clean.startsWith(st)) startAll.set(st, (startAll.get(st) ?? 0) + 1);
    if (w.lexical!.root.length === 1) {
      monoTotal++;
      monoLettersSum += clean.length;
      const bin = clean.length >= 7 ? "7+" : String(clean.length);
      monoBins.set(bin, (monoBins.get(bin) ?? 0) + 1);
      for (const st of RARE_STARTS) if (clean.startsWith(st)) startMono.set(st, (startMono.get(st) ?? 0) + 1);
    }
  }
  return {
    label, total: count, distinct: distinct.size, realWords,
    meanLetters: totalLetters / count,
    meanAttempts: attemptsSum / count,
    fallbacks,
    monoTotal,
    monoMeanLetters: monoLettersSum / (monoTotal || 1),
    monoBins: Object.fromEntries(monoBins),
    startMono: Object.fromEntries(RARE_STARTS.map((s) => [s, startMono.get(s) ?? 0])),
    startAll: Object.fromEntries(RARE_STARTS.map((s) => [s, startAll.get(s) ?? 0])),
  };
}

console.error("Running 200k lexicon-bare...");
const bareOn = runLexiconSample(genOn, "band-on", 8_000_000, 200_000, false);
const bareOff = runLexiconSample(genOff, "band-off", 8_000_000, 200_000, false);

console.error("Running 50k lexicon-default...");
const defOn = runLexiconSample(genOn, "band-on", 8_200_000, 50_000, true);
const defOff = runLexiconSample(genOff, "band-off", 8_200_000, 50_000, true);

let defChanged = 0, defPronChanged = 0;
for (let k = 0; k < 50_000; k++) {
  const seed = 8_200_000 + k;
  const a = genOn.generateWord({ seed, morphology: true });
  const b = genOff.generateWord({ seed, morphology: true });
  if (a.written.clean !== b.written.clean || a.pronunciation !== b.pronunciation) defChanged++;
  if (a.pronunciation !== b.pronunciation) defPronChanged++;
}

// 50k ST4 roots (4,000,000..4,049,999)
type Stress = "P" | "S" | "U";
interface Syl { onset: string[]; nucleus: string[]; coda: string[]; stress: Stress; stressed: boolean }
interface Root { label: string; syllables: Syl[] }
const mappedRows: MappedRootRow[] = readFileSync(MAPPED, "utf8").trim().split("\n").map((l) => JSON.parse(l) as MappedRootRow);
const dictRaw: Root[] = [];
for (const row of mappedRows) {
  const analysis = row.splits?.["audited-min3"];
  if (!analysis || analysis.status !== "inferred") continue;
  const ids = row.phones.map(fitIdentity);
  const syllables: Syl[] = [];
  let ok = true;
  for (const s of analysis.syllables) {
    const allIdx = [...s.onset, ...s.nucleus, ...s.coda];
    if (allIdx.some((idx) => ids[idx] === null) || s.nucleus.some((idx) => typeof row.phones[idx].stress !== "number")) { ok = false; break; }
    const nStress = row.phones[s.nucleus[0]].stress;
    const stress: Stress = analysis.syllables.length === 1 ? "P" : nStress === 1 ? "P" : nStress === 2 ? "S" : "U";
    syllables.push({ onset: s.onset.map((i) => ids[i]!), nucleus: s.nucleus.map((i) => ids[i]!), coda: s.coda.map((i) => ids[i]!), stress, stressed: stress !== "U" });
  }
  if (ok) dictRaw.push({ label: row.source.spelling, syllables });
}
const dictOnsets = onsetInventory(dictRaw);
const resplit = (roots: Root[]): Root[] => roots.map((r) => resyllabify(r, dictOnsets) as Root);
const D = resplit(dictRaw);

type Counter = Map<string, number>;
const bump = (c: Counter, k: string, by = 1) => c.set(k, (c.get(k) ?? 0) + by);
const total = (c: Counter) => [...c.values()].reduce((a, b) => a + b, 0);
const share = (c: Counter, k: string) => (c.get(k) ?? 0) / (total(c) || 1);
function tv(a: Counter, b: Counter): number {
  const [ta, tb] = [total(a), total(b)];
  let sum = 0;
  for (const key of new Set([...a.keys(), ...b.keys()])) sum += Math.abs((a.get(key) ?? 0) / ta - (b.get(key) ?? 0) / tb);
  return sum / 2;
}
function grouped(roots: Root[], groupOf: (r: Root, s: Syl, i: number) => string, keyOf: (r: Root, s: Syl, i: number) => string) {
  const groups = new Map<string, Counter>();
  for (const r of roots) r.syllables.forEach((s, i) => { const g = groupOf(r, s, i); if (!groups.has(g)) groups.set(g, new Map()); bump(groups.get(g)!, keyOf(r, s, i)); });
  return groups;
}
const posLabel = (i: number, n: number) => (n === 1 ? "mono" : i === 0 ? "initial" : i === n - 1 ? "final" : "medial");
const rimeKey = (s: Syl) => [...s.nucleus, ...s.coda].join(" ");
const REDUCED = new Set(["ə", "ɪ", "ɚ"]);
const dictRimes = grouped(D, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => rimeKey(s));
const dictCodaLen = grouped(D, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => String(s.coda.length));
const dictStressPatterns: Record<number, Counter> = {};
for (const n of [2, 3, 4]) { const c: Counter = new Map(); for (const r of D) if (r.syllables.length === n) bump(c, r.syllables.map((s) => s.stress).join("")); dictStressPatterns[n] = c; }
const stripStress = (root: Root): Root => ({ label: root.label, syllables: root.syllables.map((s) => ({ ...s, stress: "U" as Stress, stressed: false })) });
const tallySeqs = (roots: Root[], marked: boolean) => { const c: Counter = new Map(); for (const r of roots) for (const k of sequencesOf(marked ? r : stripStress(r))) bump(c, k); return c; };
const dictSeqMarked = tallySeqs(D, true);
const dictSeqPlain = tallySeqs(D, false);

function measureRoots(gen: ReturnType<typeof createGenerator>, label: string) {
  const raw: Root[] = [];
  for (let k = 0; k < 50_000; k++) {
    const w = gen.generateWord({ seed: 4_000_000 + k });
    raw.push({
      label: w.written.clean,
      syllables: w.lexical!.root.map((s): Syl => ({
        onset: s.onset.map((p) => p.sound), nucleus: s.nucleus.map((p) => p.sound), coda: s.coda.map((p) => p.sound),
        stress: s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U", stressed: s.stress !== undefined,
      })),
    });
  }
  const G = resplit(raw);
  for (const r of G) for (const s of r.syllables) if (!s.stressed && s.nucleus.length === 1 && s.nucleus[0] === "ʌ") s.nucleus = ["ə"];
  const gr = grouped(G, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => rimeKey(s));
  const gl = grouped(G, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => String(s.coda.length));
  const rimeTvs = Object.fromEntries([...dictRimes.keys()].map((b) => [b, {
    rimeTv: tv(dictRimes.get(b)!, gr.get(b) ?? new Map()),
    openPct: share(gl.get(b) ?? new Map(), "0"),
  }]));
  const stressTvs = Object.fromEntries([2, 3, 4].map((n) => {
    const gc: Counter = new Map();
    for (const r of G) if (r.syllables.length === n) bump(gc, r.syllables.map((s) => s.stress).join(""));
    return [n, tv(dictStressPatterns[n]!, gc)];
  }));
  let uTotal = 0, uRed = 0, seqSeg = 0, seqAny = 0;
  for (const r of G) {
    for (const s of r.syllables) if (!s.stressed) { uTotal++; if (REDUCED.has(s.nucleus.join(" "))) uRed++; }
    const np = [...sequencesOf(stripStress(r))].some((k) => (dictSeqPlain.get(k) ?? 0) < 1);
    const nm = [...sequencesOf(r)].some((k) => (dictSeqMarked.get(k) ?? 0) < 1);
    if (np) seqSeg++;
    if (np || nm) seqAny++;
  }
  return { label, rimeTvs, stressTvs, unstressedReducedShare: uRed / uTotal, novelSeqSeg: seqSeg / G.length, novelSeqAny: seqAny / G.length };
}

console.error("Running 50k ST4 root metrics...");
const rootsOn = measureRoots(genOn, "band-on");
const rootsOff = measureRoots(genOff, "band-off");

// Speed 10 alternating rounds x 5,000 untraced words
console.error("Running 10-round speed comparison...");
function benchmarkSpeed(morphology: boolean) {
  const ROUNDS = 10, WORDS = 5_000;
  for (let i = 0; i < 500; i++) { genOn.generateWord({ seed: 100 + i, morphology }); genOff.generateWord({ seed: 100 + i, morphology }); }
  const onWps: number[] = [], offWps: number[] = [], ratios: number[] = [];
  for (let r = 0; r < ROUNDS; r++) {
    const baseSeed = 9_000_000 + r * WORDS;
    const order = r % 2 === 0 ? ["on", "off"] : ["off", "on"];
    let tOn = 0, tOff = 0;
    for (const which of order) {
      const g = which === "on" ? genOn : genOff;
      const t0 = performance.now();
      for (let i = 0; i < WORDS; i++) g.generateWord({ seed: baseSeed + i, morphology });
      const dt = (performance.now() - t0) / 1000;
      if (which === "on") tOn = dt; else tOff = dt;
    }
    onWps.push(WORDS / tOn);
    offWps.push(WORDS / tOff);
    ratios.push(tOn / tOff);
  }
  const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
  return { morphology, onMedianWps: med(onWps), offMedianWps: med(offWps), medianSpeedup: med(ratios) };
}
const speedBare = benchmarkSpeed(false);
const speedMorph = benchmarkSpeed(true);

// Paired words: 20 default (7,000,000..7,000,019) + 10 mono (from 7,200,000)
const defaultPairs: string[] = [];
for (let s = 7_000_000; s < 7_000_020; s++) {
  const a = genOn.generateWord({ seed: s, morphology: true });
  const b = genOff.generateWord({ seed: s, morphology: true });
  defaultPairs.push(`| ${s} | ${a.written.clean} | /${a.pronunciation}/ | ${b.written.clean} | /${b.pronunciation}/ | ${a.written.clean === b.written.clean && a.pronunciation === b.pronunciation ? "same" : "changed"} |`);
}
const monoPairs: string[] = [];
for (let s = 7_200_000; monoPairs.length < 10; s++) {
  const a = genOn.generateWord({ seed: s, morphology: false });
  const b = genOff.generateWord({ seed: s, morphology: false });
  if (a.lexical!.root.length === 1 || b.lexical!.root.length === 1) {
    monoPairs.push(`| ${s} | ${a.written.clean} | /${a.pronunciation}/ | ${b.written.clean} | /${b.pronunciation}/ | ${a.written.clean === b.written.clean && a.pronunciation === b.pronunciation ? "same" : "changed"} |`);
  }
}

const md = [
  "# #604 W7 on ST4: `letterLengthTargets` ON vs OFF\n",
  "## 1. `lexicon-bare` (200,000 draws, seeds 8,000,000..8,199,999, morphology: false)\n",
  "| Config | Mono n | 2 letters (CMU 0.89%) | 3 letters (CMU 8.43%) | <=3 letters (CMU 9.68%) | 4 letters | 5 letters | 6 letters | 7+ letters | Mono mean len | Mean len |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
  ...[bareOn, bareOff].map((b) => {
    const n2 = b.monoBins["2"] ?? 0, n3 = b.monoBins["3"] ?? 0, nLe3 = (b.monoBins["1"] ?? 0) + n2 + n3;
    return `| ${b.label} | ${b.monoTotal} | ${pct(n2, b.monoTotal)} | ${pct(n3, b.monoTotal)} | ${pct(nLe3, b.monoTotal)} | ${pct(b.monoBins["4"] ?? 0, b.monoTotal)} | ${pct(b.monoBins["5"] ?? 0, b.monoTotal)} | ${pct(b.monoBins["6"] ?? 0, b.monoTotal)} | ${pct(b.monoBins["7+"] ?? 0, b.monoTotal)} | ${b.monoMeanLetters.toFixed(3)} | ${b.meanLetters.toFixed(3)} |`;
  }),
  "\n| Config | Distinct | Real Words | Mean Attempts | Fallbacks | Mono ps/pf/kh/gn/wh/ph | All ps/pf/kh/gn/wh/ph |",
  "| --- | ---: | ---: | ---: | ---: | --- | --- |",
  ...[bareOn, bareOff].map((b) =>
    `| ${b.label} | ${b.distinct} (${pct(b.distinct, b.total)}) | ${b.realWords} (${pct(b.realWords, b.total)}) | ${b.meanAttempts.toFixed(3)} | ${b.fallbacks} (${pct(b.fallbacks, b.total)}) | ${RARE_STARTS.map((s) => b.startMono[s]).join("/")} | ${RARE_STARTS.map((s) => b.startAll[s]).join("/")} |`),
  "\n## 2. `lexicon-default` (50,000 draws, seeds 8,200,000..8,249,999, morphology: true)\n",
  "| Config | Distinct | Real Words | Mean Letters | Mean Attempts | Fallbacks |",
  "| --- | ---: | ---: | ---: | ---: | ---: |",
  ...[defOn, defOff].map((d) => `| ${d.label} | ${d.distinct} (${pct(d.distinct, d.total)}) | ${d.realWords} (${pct(d.realWords, d.total)}) | ${d.meanLetters.toFixed(3)} | ${d.meanAttempts.toFixed(3)} | ${d.fallbacks} (${pct(d.fallbacks, d.total)}) |`),
  `\n- Paired changes: ${defChanged}/50,000 (${pct(defChanged, 50_000)}) words; ${defPronChanged}/50,000 (${pct(defPronChanged, 50_000)}) pronunciations.`,
  "\n## 3. ST4 Root Metrics (50,000 roots, seeds 4,000,000..4,049,999)\n",
  "| Metric | Band-On | Band-Off |",
  "| --- | ---: | ---: |",
  `| mono/stressed Rime TV | ${pct(rootsOn.rimeTvs["mono/stressed"].rimeTv, 1)} | ${pct(rootsOff.rimeTvs["mono/stressed"].rimeTv, 1)} |`,
  `| medial/stressed Rime TV | ${pct(rootsOn.rimeTvs["medial/stressed"].rimeTv, 1)} | ${pct(rootsOff.rimeTvs["medial/stressed"].rimeTv, 1)} |`,
  `| medial/stressed Open % | ${pct(rootsOn.rimeTvs["medial/stressed"].openPct, 1)} | ${pct(rootsOff.rimeTvs["medial/stressed"].openPct, 1)} |`,
  `| medial/unstressed Open % | ${pct(rootsOn.rimeTvs["medial/unstressed"].openPct, 1)} | ${pct(rootsOff.rimeTvs["medial/unstressed"].openPct, 1)} |`,
  `| Stress 2-syl TV | ${pct(rootsOn.stressTvs[2], 1)} | ${pct(rootsOff.stressTvs[2], 1)} |`,
  `| Stress 3-syl TV | ${pct(rootsOn.stressTvs[3], 1)} | ${pct(rootsOff.stressTvs[3], 1)} |`,
  `| Stress 4-syl TV | ${pct(rootsOn.stressTvs[4], 1)} | ${pct(rootsOff.stressTvs[4], 1)} |`,
  `| Unstressed reduced share | ${pct(rootsOn.unstressedReducedShare, 1)} | ${pct(rootsOff.unstressedReducedShare, 1)} |`,
  `| Novel sequences (seg / any) | ${pct(rootsOn.novelSeqSeg, 1)} / ${pct(rootsOn.novelSeqAny, 1)} | ${pct(rootsOff.novelSeqSeg, 1)} / ${pct(rootsOff.novelSeqAny, 1)} |`,
  "\n## 4. Untraced Speed (10 alternating rounds × 5,000 words)\n",
  "| Profile | Band-On (w/s) | Band-Off (w/s) | Median Speedup (Off/On) |",
  "| --- | ---: | ---: | ---: |",
  ...[speedBare, speedMorph].map((s) => `| morphology=${s.morphology} | ${s.onMedianWps.toFixed(0)} | ${s.offMedianWps.toFixed(0)} | ${s.medianSpeedup.toFixed(2)}x |`),
  "\n## 5. Paired Words\n\n### Default (7,000,000..7,000,019)\n",
  "| Seed | Band-On | IPA | Band-Off | IPA | Change |",
  "| ---: | --- | --- | --- | --- | --- |",
  ...defaultPairs,
  "\n### Monosyllables (from 7,200,000, bare)\n",
  "| Seed | Band-On | IPA | Band-Off | IPA | Change |",
  "| ---: | --- | --- | --- | --- | --- |",
  ...monoPairs,
].join("\n");

writeFileSync(`${OUT}/w7-on-st4.md`, md + "\n");
writeFileSync(`${OUT}/w7-on-st4.json`, JSON.stringify({ bareOn, bareOff, defOn, defOff, defChanged, defPronChanged, rootsOn, rootsOff, speedBare, speedMorph }, null, 2));
console.error("Done W7 on ST4 comparison!");
