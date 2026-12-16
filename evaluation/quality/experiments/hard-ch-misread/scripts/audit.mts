/**
 * Phase C3 (#536): Audit hard `ch` for /k/ before e/i/y and at root end,
 * allowed contexts (a/o/u/r/l), and spillover to bare `q` or silent `lk`.
 * Compares BASE (/tmp/wg-perf-base, origin/main ce7983e6) vs HEAD (.).
 */
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "/tmp/wg-perf-base";
const HEAD = "/Users/ryanbetts/.t3/worktrees/word-generator/t3-ff3ab781-056a10d876396b50";
const OUT = "/Users/ryanbetts/.t3/userdata/providers/antigravity/ac0a3dfd6dddb20962cecff6ee5fe65e19d3923be20e52c5ab52ff877f7e4c32/antigravity-acp/brain/6b91d174-2709-46a8-ad6e-f71d1390f016/scratch/pr2-536-v2";
mkdirSync(OUT, { recursive: true });

const baseMod = await import(`${BASE}/src/index.ts`);
const headMod = await import(`${HEAD}/src/index.ts`);

function createAnalyzer() {
  let words = 0;
  let totalK = 0;
  let chForK = 0;
  let chBeforeEiy = 0;
  let chAtRootEnd = 0;
  let chAllowedOther = 0;
  let chSurfaceBeforeEiy = 0;
  let cchForK = 0;
  let cchBeforeEiy = 0;
  let cheForK = 0;
  const kForms = new Map<string, number>();
  const chNextLetters = new Map<string, number>();
  const badExamples: string[] = [];
  const keptExamples: string[] = [];

  return {
    add(w: any, labelIdx: number) {
      words++;
      const sels = w.trace?.graphemeSelections ?? [];
      const baseStr = sels.map((s: any) => s.selected).join("");
      let offset = 0;
      for (let i = 0; i < sels.length; i++) {
        const s = sels[i];
        const form: string = s.selected;
        const end = offset + form.length;
        offset = end;
        if (s.phoneme !== "k") continue;
        totalK++;
        kForms.set(form, (kForms.get(form) ?? 0) + 1);
        const nextBase = baseStr[end];
        if (form === "cch") {
          cchForK++;
          if (nextBase === "e" || nextBase === "i" || nextBase === "y") cchBeforeEiy++;
        }
        if (form === "che") cheForK++;
        if (form === "ch") {
          chForK++;
          const key = nextBase ?? "$";
          chNextLetters.set(key, (chNextLetters.get(key) ?? 0) + 1);
          if (nextBase === undefined) {
            chAtRootEnd++;
            if (badExamples.length < 20) badExamples.push(`idx=${labelIdx} ${w.written.clean} /${w.pronunciation}/ (root end)`);
          } else if (nextBase === "e" || nextBase === "i" || nextBase === "y") {
            chBeforeEiy++;
            if (badExamples.length < 20) badExamples.push(`idx=${labelIdx} ${w.written.clean} /${w.pronunciation}/ (before '${nextBase}')`);
          } else {
            chAllowedOther++;
            if (keptExamples.length < 10) keptExamples.push(`idx=${labelIdx} ${w.written.clean} /${w.pronunciation}/ (before '${nextBase}')`);
          }
          const clean = w.written.clean as string;
          const pos = clean.indexOf(baseStr);
          if (pos >= 0) {
            const nextSurface = clean[pos + end];
            if (nextSurface === "e" || nextSurface === "i" || nextSurface === "y") chSurfaceBeforeEiy++;
          }
        }
      }
    },
    finish() {
      return {
        words, totalK, chForK, chBeforeEiy, chAtRootEnd, chAllowedOther, chSurfaceBeforeEiy,
        cchForK, cchBeforeEiy, cheForK,
        bareQ: kForms.get("q") ?? 0,
        silentLk: kForms.get("lk") ?? 0,
        kForms: Object.fromEntries([...kForms.entries()].sort((a, b) => b[1] - a[1])),
        chNextLetters: Object.fromEntries([...chNextLetters.entries()].sort((a, b) => b[1] - a[1])),
        badExamples, keptExamples,
      };
    },
  };
}

function analyzeArray(words: any[]) {
  const a = createAnalyzer();
  for (let i = 0; i < words.length; i++) a.add(words[i], i + 1);
  return a.finish();
}

function auditBare(mod: any) {
  const a = createAnalyzer();
  for (let seed = 0; seed < 200_000; seed++) {
    a.add(mod.generateWord({ seed, morphology: false, trace: true }), seed);
  }
  return a.finish();
}

console.error("Running batch 20261123 (20k morph) on BASE...");
const baseBatch = analyzeArray(baseMod.generateWords(20_000, { seed: 20261123, mode: "lexicon", morphology: true, trace: true }));
console.error("Running batch 20261123 (20k morph) on HEAD...");
const headBatch = analyzeArray(headMod.generateWords(20_000, { seed: 20261123, mode: "lexicon", morphology: true, trace: true }));

console.error("Running 200k bare (0..199,999) on BASE...");
const baseBare = auditBare(baseMod);
console.error("Running 200k bare (0..199,999) on HEAD...");
const headBare = auditBare(headMod);

// Paired before/after examples where base had bad ch -> head
const pairedChanges: string[] = [];
for (let seed = 0; seed < 200_000 && pairedChanges.length < 25; seed++) {
  const bw = baseMod.generateWord({ seed, morphology: false, trace: true });
  const sels = bw.trace?.graphemeSelections ?? [];
  const baseStr = sels.map((s: any) => s.selected).join("");
  let off = 0;
  let bad = false;
  for (const s of sels) {
    const end = off + s.selected.length;
    off = end;
    if (s.phoneme === "k" && s.selected === "ch") {
      const next = baseStr[end];
      if (!next || next === "e" || next === "i" || next === "y") bad = true;
    }
  }
  if (bad) {
    const hw = headMod.generateWord({ seed, morphology: false, trace: true });
    pairedChanges.push(`| ${seed} | ${bw.written.clean} | /${bw.pronunciation}/ | ${hw.written.clean} | /${hw.pronunciation}/ |`);
  }
}

const pctDelta = (b: number, h: number) => b === 0 ? "n/a" : `${((100 * (h - b)) / b >= 0 ? "+" : "")}${((100 * (h - b)) / b).toFixed(2)}%`;

const md = [
  "# #536 Hard-`ch` Misread Audit (`ce7983e6` vs `fix/536-hard-ch-misread`)\n",
  "## 1. Issue batch (`generateWords(20000, { seed: 20261123, mode: 'lexicon', morphology: true, trace: true })`)\n",
  "| Metric | BASE (`ce7983e6`) | HEAD (`#536`) | Delta |",
  "| --- | ---: | ---: | ---: |",
  `| Total \`/k/\` units | ${baseBatch.totalK} | ${headBatch.totalK} | ${pctDelta(baseBatch.totalK, headBatch.totalK)} |`,
  `| \`ch\` for \`/k/\` (total) | ${baseBatch.chForK} | ${headBatch.chForK} | ${pctDelta(baseBatch.chForK, headBatch.chForK)} |`,
  `| \`ch\` before \`e/i/y\` (base) | ${baseBatch.chBeforeEiy} | **${headBatch.chBeforeEiy}** | — |`,
  `| \`ch\` at root end | ${baseBatch.chAtRootEnd} | **${headBatch.chAtRootEnd}** | — |`,
  `| \`ch\` before \`e/i/y\` (surface attach) | ${baseBatch.chSurfaceBeforeEiy} | ${headBatch.chSurfaceBeforeEiy} | — |`,
  `| \`ch\` allowed (\`a/o/u/r/l/etc.\`) | ${baseBatch.chAllowedOther} | ${headBatch.chAllowedOther} | ${pctDelta(baseBatch.chAllowedOther, headBatch.chAllowedOther)} |`,
  `| \`cch\` (before \`e/i/y\`) / \`che\` for \`/k/\` | ${baseBatch.cchForK} (${baseBatch.cchBeforeEiy}) / ${baseBatch.cheForK} | ${headBatch.cchForK} (${headBatch.cchBeforeEiy}) / ${headBatch.cheForK} | — |`,
  `| Bare \`q\` for \`/k/\` | ${baseBatch.bareQ} | ${headBatch.bareQ} | **${pctDelta(baseBatch.bareQ, headBatch.bareQ)}** |`,
  `| Silent \`lk\` for \`/k/\` | ${baseBatch.silentLk} | ${headBatch.silentLk} | **${pctDelta(baseBatch.silentLk, headBatch.silentLk)}** |`,
  "\n## 2. 200,000 bare roots (`seeds 0..199,999`, `morphology: false`)\n",
  "| Metric | BASE (`ce7983e6`) | HEAD (`#536`) | Delta |",
  "| --- | ---: | ---: | ---: |",
  `| Total \`/k/\` units | ${baseBare.totalK} | ${headBare.totalK} | ${pctDelta(baseBare.totalK, headBare.totalK)} |`,
  `| \`ch\` for \`/k/\` (total) | ${baseBare.chForK} (${((100 * baseBare.chForK) / baseBare.totalK).toFixed(2)}%) | ${headBare.chForK} (${((100 * headBare.chForK) / headBare.totalK).toFixed(2)}%) | ${pctDelta(baseBare.chForK, headBare.chForK)} |`,
  `| \`ch\` before \`e/i/y\` | ${baseBare.chBeforeEiy} | **${headBare.chBeforeEiy}** | — |`,
  `| \`ch\` at root end | ${baseBare.chAtRootEnd} | **${headBare.chAtRootEnd}** | — |`,
  `| \`ch\` allowed (\`a/o/u/r/l/etc.\`) | ${baseBare.chAllowedOther} | ${headBare.chAllowedOther} | ${pctDelta(baseBare.chAllowedOther, headBare.chAllowedOther)} |`,
  `| \`cch\` (before \`e/i/y\`) / \`che\` for \`/k/\` | ${baseBare.cchForK} (${baseBare.cchBeforeEiy}) / ${baseBare.cheForK} | ${headBare.cchForK} (${headBare.cchBeforeEiy}) / ${headBare.cheForK} | — |`,
  `| Bare \`q\` for \`/k/\` | ${baseBare.bareQ} | ${headBare.bareQ} | **${pctDelta(baseBare.bareQ, headBare.bareQ)}** |`,
  `| Silent \`lk\` for \`/k/\` | ${baseBare.silentLk} | ${headBare.silentLk} | **${pctDelta(baseBare.silentLk, headBare.silentLk)}** |`,
  "\n## 3. Paired Bare Words Where BASE Used Hard-`ch` Before `e/i/y` or Root End\n",
  "| Seed | Before | IPA | After | IPA |",
  "| ---: | --- | --- | --- | --- |",
  ...pairedChanges,
];

writeFileSync(`${OUT}/audit.md`, md.join("\n") + "\n");
writeFileSync(`${OUT}/audit.json`, JSON.stringify({ baseBatch, headBatch, baseBare, headBare }, null, 2));
console.error("Done #536 audit!");
