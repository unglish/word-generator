/**
 * PR 1 ST4 + #621 Evidence Packet collector.
 * Compares BASE (/tmp/wg-perf-base, 39c21297) vs HEAD (repo root) on:
 * - Paired default words (7,000,000..7,000,019) & 3+ syllable words (7,100,000..)
 * - 50,000 roots (4,000,000..4,049,999): rimes, closure rates, stress patterns, novelty
 * - 20,000 traced words (3,000,000..3,019,999): repairs (including RSN breakdown)
 * - Sound sequence report diff (20,000 roots 4,000,000..4,019,999 via evaluation/corpus/sound-sequences.ts)
 * - Exhaustive #621 vowel-blind audit fallback check on shipped e2-engine-tables-v2.json
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fitIdentity, type MappedRootRow } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/evaluation/corpus/fit-tables.ts";
import {
  formatRanking,
  onsetInventory,
  rankSequences,
  resyllabify,
  sequencesOf,
  type SoundRoot,
} from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/evaluation/corpus/sound-sequences.ts";
import { loadFittedEngineTables } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/core/engines/fitted-data.ts";
import { prepareRootFinalCodas } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/core/root-final-codas.ts";
import { rootRules } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/core/root-engine.ts";
import { jointRimeOnsetConfigFromLanguage, rootPhonologyFromLanguage } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/core/engines/language-adapters.ts";
import { isNucleusCompatibleWithCoda, excludedAfterOnset } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50/src/core/rime-compatibility.ts";

const BASE = "/tmp/wg-perf-base";
const HEAD = "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50";
const MAPPED = "/Users/ryanbetts/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/6b91d174-2709-46a8-ad6e-f71d1390f016/scratch/phase1-audit/mapped-roots.jsonl";
const OUT = "/Users/ryanbetts/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/6b91d174-2709-46a8-ad6e-f71d1390f016/scratch/pr1-st4-v3";
mkdirSync(OUT, { recursive: true });

const baseMod = await import(`${BASE}/src/index.ts`);
const headMod = await import(`${HEAD}/src/index.ts`);

type Stress = "P" | "S" | "U";
interface Syl { onset: string[]; nucleus: string[]; coda: string[]; stress: Stress; stressed: boolean }
interface Root { label: string; syllables: Syl[] }

// 1. Dictionary reference from mapped-roots.jsonl
const mappedRows: MappedRootRow[] = readFileSync(MAPPED, "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line) as MappedRootRow);

const dictRaw: Root[] = [];
for (const row of mappedRows) {
  const analysis = row.splits?.["audited-min3"];
  if (!analysis || analysis.status !== "inferred") continue;
  const ids = row.phones.map(fitIdentity);
  const syllables: Syl[] = [];
  let ok = true;
  for (const s of analysis.syllables) {
    const allIdx = [...s.onset, ...s.nucleus, ...s.coda];
    if (allIdx.some((idx) => ids[idx] === null) || s.nucleus.some((idx) => typeof row.phones[idx].stress !== "number")) {
      ok = false;
      break;
    }
    const nStress = row.phones[s.nucleus[0]].stress;
    const stress: Stress = analysis.syllables.length === 1 ? "P" : nStress === 1 ? "P" : nStress === 2 ? "S" : "U";
    syllables.push({
      onset: s.onset.map((idx) => ids[idx]!),
      nucleus: s.nucleus.map((idx) => ids[idx]!),
      coda: s.coda.map((idx) => ids[idx]!),
      stress,
      stressed: stress !== "U",
    });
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
  if (!ta || !tb) return NaN;
  let sum = 0;
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    sum += Math.abs((a.get(key) ?? 0) / ta - (b.get(key) ?? 0) / tb);
  }
  return sum / 2;
}
function grouped(
  roots: Root[],
  groupOf: (r: Root, s: Syl, i: number) => string | undefined,
  keyOf: (r: Root, s: Syl, i: number) => string,
) {
  const groups = new Map<string, Counter>();
  for (const root of roots) {
    root.syllables.forEach((s, i) => {
      const group = groupOf(root, s, i);
      if (group === undefined) return;
      if (!groups.has(group)) groups.set(group, new Map());
      bump(groups.get(group)!, keyOf(root, s, i));
    });
  }
  return groups;
}
const posLabel = (i: number, n: number) => (n === 1 ? "mono" : i === 0 ? "initial" : i === n - 1 ? "final" : "medial");
const rimeKey = (s: Syl) => [...s.nucleus, ...s.coda].join(" ");
const REDUCED = new Set(["ə", "ɪ", "ɚ"]);
const RIME_BUCKETS = [
  "mono/stressed",
  "initial/stressed",
  "initial/unstressed",
  "medial/stressed",
  "medial/unstressed",
  "final/stressed",
  "final/unstressed",
] as const;

const dictRimes = grouped(D, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => rimeKey(s));
const dictCodaLen = grouped(D, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => String(s.coda.length));
const dictStressPatterns: Record<number, Counter> = {};
for (const n of [2, 3, 4, 5]) {
  const c: Counter = new Map();
  for (const r of D) if (r.syllables.length === n) bump(c, r.syllables.map((s) => s.stress).join(""));
  dictStressPatterns[n] = c;
}
const stripStress = (root: Root): Root => ({
  label: root.label,
  syllables: root.syllables.map((s) => ({ ...s, stress: "U" as Stress, stressed: false })),
});
const tallySeqs = (roots: Root[], marked: boolean) => {
  const counter: Counter = new Map();
  for (const root of roots) for (const key of sequencesOf(marked ? root : stripStress(root))) bump(counter, key);
  return counter;
};
const dictSeqMarked = tallySeqs(D, true);
const dictSeqPlain = tallySeqs(D, false);
const pairsOnly = (root: Root) => [...sequencesOf(root)].filter((k) => k.split(" ").length === 2);
const dictPairMarked = (() => { const c: Counter = new Map(); for (const r of D) for (const k of pairsOnly(r)) bump(c, k); return c; })();
const dictPairPlain = (() => { const c: Counter = new Map(); for (const r of D) for (const k of pairsOnly(stripStress(r))) bump(c, k); return c; })();

// 2. Check #621 vowel-blind audit fallback reachability across English root-final positions & vowels
const cfg = headMod.englishConfig;
const engineCfg = jointRimeOnsetConfigFromLanguage(cfg);
const rules = rootRules(engineCfg, rootPhonologyFromLanguage(cfg));
const tables = loadFittedEngineTables();
const finalAudit = prepareRootFinalCodas(rules.tables, engineCfg.rootFinalCodas!);
const vowels = rules.tables.positionPhonemes.nucleus;
const onsets = rules.tables.positionPhonemes.onset;

let checkedStates = 0;
let reachableAuditStates = 0;
let runtime621Hits = 0;
const reachableSamples: string[] = [];

function checkAuditReachabilityForState(pos: "mono" | "final", stress: "P" | "S" | "U") {
  const primaryRows = tables.rimeByPosStress[`${pos}:${stress}`] ?? tables.rimeByPos[pos];
  const stressPRows = stress === "S" ? tables.rimeByPosStress[`${pos}:P`] : undefined;
  const posRows = tables.rimeByPos[pos];
  const collectByVowel = (rows: readonly { outcome: string; weight: number }[] | undefined) => {
    const map = new Map<string, any[][]>();
    for (const row of rows ?? []) {
      const [n, ...tail] = row.outcome.split(" ");
      if (!tail.length) continue;
      const coda = finalAudit.get(n)?.get(tail.length)?.find(([listed]) => listed.every((p: any, i: number) => p.sound === tail[i]))?.[0];
      if (!coda) continue;
      const list = map.get(n) ?? [];
      list.push(coda);
      map.set(n, list);
    }
    return map;
  };
  const m1 = collectByVowel(primaryRows);
  const m2 = collectByVowel(stressPRows);
  const m3 = collectByVowel(posRows);
  for (const v of vowels) {
    for (const o of onsets) {
      checkedStates++;
      const banned = excludedAfterOnset([o], "coda", rules.nucleusRepair.rimes.onsetRime);
      const accept = (phones: readonly any[]) => {
        if (banned && phones.some((p) => banned.has(p.sound))) return false;
        return isNucleusCompatibleWithCoda(v.sound, phones, rules.nucleusRepair.rimes.nucleusCoda);
      };
      const hasFitted =
        (m1.get(v.sound) ?? []).some(accept) ||
        (m2.get(v.sound) ?? []).some(accept) ||
        (m3.get(v.sound) ?? []).some(accept);
      if (!hasFitted) {
        reachableAuditStates++;
        if (reachableSamples.length < 10) reachableSamples.push(`${pos}:${stress}|onset=${o.sound}|vowel=${v.sound}`);
      }
    }
  }
}
checkAuditReachabilityForState("mono", "P");
for (const st of ["P", "S", "U"] as const) checkAuditReachabilityForState("final", st);

function measureSide(name: string, mod: any, check621Runtime = false) {
  const ROOT_COUNT = 50_000;
  const FIRST_ROOT = 4_000_000;
  const rawRoots: Root[] = [];
  for (let k = 0; k < ROOT_COUNT; k++) {
    const seed = FIRST_ROOT + k;
    const word = mod.generateWord({ seed });
    rawRoots.push({
      label: `${seed} ${word.written.clean} /${word.pronunciation}/`,
      syllables: word.lexical.root.map((s: any): Syl => ({
        onset: s.onset.map((p: any) => p.sound),
        nucleus: s.nucleus.map((p: any) => p.sound),
        coda: s.coda.map((p: any) => p.sound),
        stress: s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U",
        stressed: s.stress !== undefined,
      })),
    });
  }
  const G = resplit(rawRoots);
  for (const root of G) {
    for (const s of root.syllables) {
      if (!s.stressed && s.nucleus.length === 1 && s.nucleus[0] === "ʌ") s.nucleus = ["ə"];
    }
  }
  const genRimes = grouped(G, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => rimeKey(s));
  const genCodaLen = grouped(G, (r, s, i) => `${posLabel(i, r.syllables.length)}/${s.stressed ? "stressed" : "unstressed"}`, (_r, s) => String(s.coda.length));
  const rimes: Record<string, any> = {};
  for (const bucket of RIME_BUCKETS) {
    const dr = dictRimes.get(bucket) ?? new Map();
    const gr = genRimes.get(bucket) ?? new Map();
    const dl = dictCodaLen.get(bucket) ?? new Map();
    const gl = genCodaLen.get(bucket) ?? new Map();
    rimes[bucket] = {
      rimeTv: tv(dr, gr),
      codaLenTv: tv(dl, gl),
      dOpen: share(dl, "0"),
      gOpen: share(gl, "0"),
      dn: total(dr),
      gn: total(gr),
    };
  }
  const stress: Record<string, any> = {};
  for (const n of [2, 3, 4, 5]) {
    const gc: Counter = new Map();
    let endStress = 0, clash = 0, count = 0;
    for (const r of G) {
      if (r.syllables.length !== n) continue;
      count++;
      bump(gc, r.syllables.map((s) => s.stress).join(""));
      if (r.syllables[n - 1]!.stress === "P") endStress++;
      for (let i = 0; i + 1 < n; i++) if (r.syllables[i]!.stressed && r.syllables[i + 1]!.stressed) { clash++; break; }
    }
    const dc = dictStressPatterns[n]!;
    stress[n] = { tv: tv(dc, gc), gEndStress: endStress / count, gClash: clash / count, gn: count };
  }
  let uTotal = 0, uRed = 0;
  for (const r of G) for (const s of r.syllables) if (!s.stressed) { uTotal++; if (REDUCED.has(s.nucleus.join(" "))) uRed++; }
  let pairSeg = 0, pairStress = 0, seqSeg = 0, seqStress = 0;
  for (const r of G) {
    if (pairsOnly(stripStress(r)).some((k) => (dictPairPlain.get(k) ?? 0) < 1)) pairSeg++;
    else if (pairsOnly(r).some((k) => (dictPairMarked.get(k) ?? 0) < 1)) pairStress++;
    if ([...sequencesOf(stripStress(r))].some((k) => (dictSeqPlain.get(k) ?? 0) < 1)) seqSeg++;
    else if ([...sequencesOf(r)].some((k) => (dictSeqMarked.get(k) ?? 0) < 1)) seqStress++;
  }

  // 20k traced words for repairs (+ #621 runtime check using engine fitted table membership)
  const REPAIR_COUNT = 20_000;
  const FIRST_REPAIR = 3_000_000;
  const repairCounts = new Map<string, number>();
  let anyRepair = 0, rsnMono = 0, rsnPoly = 0;
  const fittedFinalCodasByVowel = new Map<string, Set<string>>();
  for (const rows of [...Object.values(tables.rimeByPosStress), tables.rimeByPos.mono, tables.rimeByPos.final]) {
    for (const row of rows) {
      const [v, ...tail] = row.outcome.split(" ");
      if (!tail.length) continue;
      if (!fittedFinalCodasByVowel.has(v)) fittedFinalCodasByVowel.set(v, new Set());
      fittedFinalCodasByVowel.get(v)!.add(tail.join(" "));
    }
  }

  for (let k = 0; k < REPAIR_COUNT; k++) {
    const seed = FIRST_REPAIR + k;
    const w = mod.generateWord({ seed, morphology: true, trace: true });
    const reps = w.trace?.repairs ?? [];
    if (reps.length > 0) anyRepair++;
    const seen = new Set<string>();
    for (const rep of reps) {
      if (!seen.has(rep.rule)) {
        seen.add(rep.rule);
        repairCounts.set(rep.rule, (repairCounts.get(rep.rule) ?? 0) + 1);
      }
      if (rep.rule === "repairStressedNuclei") {
        if (w.lexical.root.length === 1) rsnMono++; else rsnPoly++;
      }
    }
    if (check621Runtime && w.lexical?.root?.length) {
      const last = w.lexical.root[w.lexical.root.length - 1];
      if (last.coda.length > 0 && last.nucleus.length === 1) {
        const codaStr = last.coda.map((p: any) => p.sound).join(" ");
        const vStr = last.nucleus[0].sound;
        // Exclude words whose coda was touched by a late repair
        const codaTouched = reps.some((r: any) => r.rule === "repairClusters" || r.rule === "repairNucleusRime" || r.rule === "alternateUnstressedRootNucleus");
        if (!codaTouched && !fittedFinalCodasByVowel.get(vStr)?.has(codaStr)) {
          runtime621Hits++;
        }
      }
    }
  }

  const seqSample = G.slice(0, 20_000);
  const ranking = rankSequences(D as SoundRoot[], seqSample as SoundRoot[], 10);

  return {
    name,
    rimes,
    stress,
    unstressedReducedShare: uRed / uTotal,
    novelPairs: { segmental: pairSeg / G.length, any: (pairSeg + pairStress) / G.length },
    novelSequences: { segmental: seqSeg / G.length, any: (seqSeg + seqStress) / G.length },
    repairs: {
      words: REPAIR_COUNT,
      any: anyRepair,
      rsnMono,
      rsnPoly,
      byRule: Object.fromEntries([...repairCounts.entries()].sort((a, b) => b[1] - a[1])),
    },
    ranking,
  };
}

// Paired words
const lvl = (s: any) => (s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U");
const snd = (r: any[]) => r.map((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
const cons = (r: any[]) => r.map((s) => [...s.onset, "_", ...s.coda].map((p: any) => p.sound ?? p).join("")).join(".");
function diffKind(x: any, y: any) {
  if (x.written.clean === y.written.clean && x.pronunciation === y.pronunciation) return "same";
  const rx = x.lexical.root, ry = y.lexical.root;
  if (cons(rx) !== cons(ry)) return "different root";
  if (snd(rx) === snd(ry)) return "stress only";
  return "vowels + stress";
}
function sampleTable(first: number, count: number, minSyl = 0) {
  const rows: string[] = [];
  let seed = first;
  while (rows.length < count) {
    const x = baseMod.generateWord({ seed }), y = headMod.generateWord({ seed });
    if (Math.max(x.lexical.root.length, y.lexical.root.length) >= minSyl) {
      const pStr = (w: any) => w.lexical.root.map(lvl).join("");
      rows.push(`| ${seed} | ${x.written.clean} | /${x.pronunciation}/ | ${pStr(x)} | ${y.written.clean} | /${y.pronunciation}/ | ${pStr(y)} | ${diffKind(x, y)} |`);
    }
    seed++;
  }
  return ["| Seed | Before | IPA | Root stress | After | IPA | Root stress | Change |", "| ---: | --- | --- | --- | --- | --- | --- | --- |", ...rows].join("\n");
}

const pairedMd = [
  "# Paired Words (BASE `39c21297` vs HEAD ST4)\n",
  "## Default consecutive words (seeds 7,000,000–7,000,019)\n",
  sampleTable(7_000_000, 20, 0),
  "\n## 3+ syllable root words (from seed 7,100,000, first 10 with >=3 syllables on either side)\n",
  sampleTable(7_100_000, 10, 3),
].join("\n");
writeFileSync(`${OUT}/paired-words.md`, pairedMd);

console.error("Measuring BASE...");
const base = measureSide("base", baseMod, false);
console.error("Measuring HEAD...");
const head = measureSide("head", headMod, true);

const baseSeqMd = `# Sound sequences (BASE 39c21297, 20k roots 4000000..4019999 vs mapped-roots audited-min3)\n\n${formatRanking(base.ranking, 100).join("\n")}\n`;
const headSeqMd = `# Sound sequences (HEAD ST4, 20k roots 4000000..4019999 vs mapped-roots audited-min3)\n\n${formatRanking(head.ranking, 100).join("\n")}\n`;
writeFileSync(`${OUT}/sound-sequences-base.md`, baseSeqMd);
writeFileSync(`${OUT}/sound-sequences-head.md`, headSeqMd);

const baseRowMap = new Map(base.ranking.rows.map((r: any, i: number) => [r.sequence, { rank: i + 1, ...r }]));
const headRowMap = new Map(head.ranking.rows.map((r: any, i: number) => [r.sequence, { rank: i + 1, ...r }]));
const seqDiffLines: string[] = [
  "# Sound sequences top movers (BASE vs HEAD ST4, top 25 on BASE)\n",
  "| Sequence | BASE rank | BASE count | BASE ratio | HEAD rank | HEAD count | HEAD ratio |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
];
for (const r of base.ranking.rows.slice(0, 25)) {
  const b = baseRowMap.get(r.sequence)!;
  const h = headRowMap.get(r.sequence);
  seqDiffLines.push(`| \`${r.sequence}\` | ${b.rank} | ${b.generated.roots} | ${b.ratio.toFixed(2)} | ${h ? h.rank : "—"} | ${h ? h.generated.roots : "<10"} | ${h ? h.ratio.toFixed(2) : "—"} |`);
}
seqDiffLines.push("\n## Top 15 on HEAD ST4\n", "| Sequence | HEAD rank | HEAD count | HEAD ratio | BASE rank | BASE count | BASE ratio |", "| --- | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const r of head.ranking.rows.slice(0, 15)) {
  const h = headRowMap.get(r.sequence)!;
  const b = baseRowMap.get(r.sequence);
  seqDiffLines.push(`| \`${r.sequence}\` | ${h.rank} | ${h.generated.roots} | ${h.ratio.toFixed(2)} | ${b ? b.rank : "—"} | ${b ? b.generated.roots : "<10"} | ${b ? b.ratio.toFixed(2) : "—"} |`);
}
writeFileSync(`${OUT}/sound-sequences-diff.md`, seqDiffLines.join("\n") + "\n");

const pct = (x: number) => `${(100 * x).toFixed(2)}%`;
const summaryLines = [
  "# PR 1 (#640 ST4 + #621) Measurement Summary\n",
  "## 50,000 roots (seeds 4,000,000..4,049,999)\n",
  "| Metric | Dictionary | BASE (39c21297) | HEAD (ST4) |",
  "| --- | ---: | ---: | ---: |",
  `| mono/stressed Rime TV | — | ${pct(base.rimes["mono/stressed"].rimeTv)} | ${pct(head.rimes["mono/stressed"].rimeTv)} |`,
  `| initial/stressed Rime TV | — | ${pct(base.rimes["initial/stressed"].rimeTv)} | ${pct(head.rimes["initial/stressed"].rimeTv)} |`,
  `| initial/unstressed Rime TV | — | ${pct(base.rimes["initial/unstressed"].rimeTv)} | ${pct(head.rimes["initial/unstressed"].rimeTv)} |`,
  `| medial/stressed Rime TV | — | ${pct(base.rimes["medial/stressed"].rimeTv)} | ${pct(head.rimes["medial/stressed"].rimeTv)} |`,
  `| medial/unstressed Rime TV | — | ${pct(base.rimes["medial/unstressed"].rimeTv)} | ${pct(head.rimes["medial/unstressed"].rimeTv)} |`,
  `| final/stressed Rime TV | — | ${pct(base.rimes["final/stressed"].rimeTv)} | ${pct(head.rimes["final/stressed"].rimeTv)} |`,
  `| final/unstressed Rime TV | — | ${pct(base.rimes["final/unstressed"].rimeTv)} | ${pct(head.rimes["final/unstressed"].rimeTv)} |`,
  `| medial/stressed Open % | ${pct(head.rimes["medial/stressed"].dOpen)} | ${pct(base.rimes["medial/stressed"].gOpen)} | ${pct(head.rimes["medial/stressed"].gOpen)} |`,
  `| medial/unstressed Open % | ${pct(head.rimes["medial/unstressed"].dOpen)} | ${pct(base.rimes["medial/unstressed"].gOpen)} | ${pct(head.rimes["medial/unstressed"].gOpen)} |`,
  `| Stress 2-syl TV | — | ${pct(base.stress[2].tv)} | ${pct(head.stress[2].tv)} |`,
  `| Stress 3-syl TV | — | ${pct(base.stress[3].tv)} | ${pct(head.stress[3].tv)} |`,
  `| Stress 4-syl TV | — | ${pct(base.stress[4].tv)} | ${pct(head.stress[4].tv)} |`,
  `| Unstressed reduced share | 77.09% | ${pct(base.unstressedReducedShare)} | ${pct(head.unstressedReducedShare)} |`,
  `| Novel pairs (seg / any) | — | ${pct(base.novelPairs.segmental)} / ${pct(base.novelPairs.any)} | ${pct(head.novelPairs.segmental)} / ${pct(head.novelPairs.any)} |`,
  `| Novel sequences (seg / any) | — | ${pct(base.novelSequences.segmental)} / ${pct(base.novelSequences.any)} | ${pct(head.novelSequences.segmental)} / ${pct(head.novelSequences.any)} |`,
  "\n## 20,000 traced words (seeds 3,000,000..3,019,999, morphology: true)\n",
  `- BASE any repair: ${base.repairs.any} (${pct(base.repairs.any / 20_000)}); RSN mono=${base.repairs.rsnMono}, poly=${base.repairs.rsnPoly}`,
  `- HEAD any repair: ${head.repairs.any} (${pct(head.repairs.any / 20_000)}); RSN mono=${head.repairs.rsnMono}, poly=${head.repairs.rsnPoly}`,
  `- #621 vowel-blind audit reachability across (pos,stress,onset,vowel) space: ${reachableAuditStates} / ${checkedStates} reachable (${reachableSamples.join(", ") || "none"}); runtime 20k untraced-repair coda misses = ${runtime621Hits}`,
  "\nTop repairs on HEAD:",
  ...Object.entries(head.repairs.byRule).map(([rule, count]) => `- ${rule}: ${count} (${((100 * (count as number)) / 20_000).toFixed(3)}%)`),
];
writeFileSync(`${OUT}/st4-summary.md`, summaryLines.join("\n") + "\n");
writeFileSync(`${OUT}/st4-metrics.json`, JSON.stringify({
  check621: { checkedStates, reachableAuditStates, reachableSamples, runtime621Hits },
  base: { ...base, ranking: { totalRows: base.ranking.rows.length, top25: base.ranking.rows.slice(0, 25) } },
  head: { ...head, ranking: { totalRows: head.ranking.rows.length, top25: head.ranking.rows.slice(0, 25) } },
}, null, 2));
console.error("Done collecting PR 1 evidence packet!");
