// W5 rule inventory (#604): collect one JSON line per seed, sounds held fixed.
// Scratch script: commits nothing and changes no file under src/.
//
//   REPO=<checkout> bun collect.ts --base 3604000 --count 20000 --out <file.jsonl> [--writer fitted-pair-trigram]
//
// For every seed (bare and affixed words alike):
//   1. The default English generator runs with a recording writer that passes each call to `legacy`
//      and keeps its input. The word is the default generator's word (checked for the first 500 seeds).
//   2. The selected attempt's writer input (root sounds, the suffix in view, the pipeline's own join closure)
//      is handed to the other writer on a fresh copy of that attempt's `spell` stream.
//   3. The other writer's root goes through what runs after the writer for a fitted config: the join rules,
//      the spelling-budget check and the consonant-letter cap. No gap spellings, no medial onset doubler.
//   4. `legacy` is also respelled blind to the suffix (same stream, no `following`, no `attachment`).
//
// It records, per word: the root sounds; each writer's letter groups (which letters spell which sounds);
// the root as written; the steps after the writer; the final word; and, for legacy, every named edit and
// repair in the trace of the selected attempt.
//
// Internal functions used (REPO/src): core/writers/registry.ts (registerWriter, createWriterFromLanguage,
// writeRoot), core/stage-streams.ts (createWordStreams), core/morphology/attach.ts
// (applyBoundaryTransformsDetailed, only to name the join rules that fired), core/spelling-budget.ts
// (measureSpellingBudgets), core/write.ts (repairConsonantLetters), core/trace.ts (TraceCollector).
// finish() copies part of finishAffixedWord in core/generate.ts; a self-check replays legacy through it.

import { writeFileSync, appendFileSync } from "node:fs";

const R = process.env.REPO;
if (!R) throw new Error("Set REPO to a checkout of unglish/word-generator.");
const arg = (name: string, fallback?: string): string => {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing --${name}`);
};
const WRITER = arg("writer", "fitted-pair-trigram");
const BASE = Number(arg("base"));
const COUNT = Number(arg("count"));
const OUT = arg("out");
const CHECK_FIRST = Number(arg("check-first", "500"));

const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { registerWriter, createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { createWordStreams } = await import(`${R}/src/core/stage-streams.ts`);
const { applyBoundaryTransformsDetailed } = await import(`${R}/src/core/morphology/attach.ts`);
const { measureSpellingBudgets } = await import(`${R}/src/core/spelling-budget.ts`);
const { repairConsonantLetters } = await import(`${R}/src/core/write.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);

function fittedConfig(writer: string) {
  const doubling = { ...englishConfig.doubling };
  delete (doubling as any).medialOnset;
  return { ...englishConfig, writer, gapSpellings: [], doubling };
}
const legacy = createWriterFromLanguage(englishConfig);
const target = createWriterFromLanguage(fittedConfig(WRITER));

interface Call { input: any; letters: string; result: any }
let calls: Call[] = [];
const RECORDER = "scratch-record-legacy";
registerWriter({
  id: RECORDER,
  configFromLanguage: (c: any) => c,
  create: () => ({
    id: RECORDER,
    write(input: any) {
      const result = legacy.write(input);
      calls.push({ input, letters: result.written.clean, result });
      return result;
    },
  }),
});
const recorded = createGenerator({ ...englishConfig, writer: RECORDER });
const reference = createGenerator(englishConfig);

// ---------------------------------------------------------------------------
// After the writer, for an affixed word (finishWord / finishAffixedWord, doubler off)
// ---------------------------------------------------------------------------
const MAX_CONS = englishConfig.writtenFormConstraints?.maxConsonantLetters;
const PRESERVE = englishConfig.writtenFormConstraints?.policy === "preserve-phones";
const suffixByWritten = new Map(englishConfig.morphology.suffixes.map((a: any) => [a.written, a]));

function finish(input: any, rootLetters: string, plan: { prefix?: string; suffix?: string }, prefixBase: string) {
  const attached = input.attachment.attach(rootLetters);
  if (attached.prefixOverride !== undefined) throw new Error("prefix override: English has none");
  const steps: string[] = [];
  const soundOnly: string[] = [];
  let afterRules = rootLetters;
  for (const event of attached.fired) {
    if (event.writtenBefore !== undefined) { steps.push(event.rule); afterRules = event.writtenAfter; }
    else if (event.soundBefore !== undefined) soundOnly.push(event.rule);
  }
  if (plan.suffix) {
    const affix: any = suffixByWritten.get(plan.suffix);
    const named = applyBoundaryTransformsDetailed(afterRules, affix.boundaryTransforms ?? [], input.syllables.at(-1), input.following);
    if (named.written !== attached.written) throw new Error("join replay disagrees with the pipeline's attach");
    // Name the two drop-e rules apart: /e$/ (most vowel suffixes) and the closed-syllable one (-ist -ism -ian -ial -s).
    const closed = (affix.boundaryTransforms ?? []).some((t: any) => t.name === "drop-silent-e" && t.affixMatch);
    steps.push(...named.fired.map((n: string) => n === "drop-silent-e" ? (closed ? "drop-silent-e:closed" : "drop-silent-e:final-e") : n));
  }
  const suffix = attached.suffixOverride ?? input.following ?? "";
  if (attached.suffixOverride !== undefined) steps.push(`suffix-spelled-${attached.suffixOverride}`);
  const parts = [...(plan.prefix ? [prefixBase] : []), attached.written, ...(plan.suffix ? [suffix] : [])];
  const clean0 = parts.join("");
  const budget = PRESERVE ? measureSpellingBudgets(clean0, englishConfig.writtenFormConstraints) : undefined;
  if (budget?.exceeded.length) steps.push("budget-exceeded-cap-skipped");
  let finalParts = parts;
  if (MAX_CONS) {
    const active = parts.filter((p) => p);
    const hyph: string[] = [];
    for (let i = 0; i < active.length; i++) { hyph.push(active[i]); if (i < active.length - 1) hyph.push(""); }
    if (!budget?.exceeded.length) repairConsonantLetters(active, hyph, MAX_CONS);
    let k = 0;
    finalParts = parts.map((p) => (p ? active[k++] : p));
    if (finalParts.join("") !== clean0) steps.push("consonant-letter-cap");
  }
  return { joinedRoot: attached.written, parts: finalParts, clean: finalParts.join(""), steps, soundOnly };
}

// ---------------------------------------------------------------------------
// Letter groups: [letters, phone ids] in letter order
// ---------------------------------------------------------------------------
/** Owner key of a cell: one unit, or a joint rewrite of several. */
function cellOwners(cell: any): number[] {
  const o = cell.origin;
  if (o.kind === "selection" || o.kind === "licensed") return [o.unitId];
  if (o.spellingUnitId !== undefined) return [o.spellingUnitId];
  return [...o.sourceUnitIds].sort((a: number, b: number) => a - b);
}
/** Group the surface letters by owner. With mergeEmpty, a unit with no letters joins the group before it (a two-sound pair). */
function groups(spelling: any, mergeEmpty: boolean): { groups: Array<[string, number[]]>; lost: number[] } {
  const { cells, units } = spelling.current();
  const out: Array<[string, number[], string]> = [];
  for (const cell of cells) {
    const owners = cellOwners(cell);
    const phones = owners.flatMap((u: number) => units[u]?.phoneIds ?? []);
    const key = owners.join(",");
    const last = out.at(-1);
    if (last && last[2] === key) last[0] += cell.text;
    else out.push([cell.text, phones, key]);
  }
  const covered = new Set(out.flatMap((g) => g[1]));
  const lost: number[] = [];
  for (const u of units) for (const id of u.phoneIds) {
    if (covered.has(id)) continue;
    if (mergeEmpty && u.afterDoubling === "") {
      const g = out.find((x) => x[1].includes(id - 1));
      if (g) { g[1].push(id); continue; }
    }
    lost.push(id);
  }
  return { groups: out.map(([l, p]) => [l, p]), lost };
}

// ---------------------------------------------------------------------------
// Legacy events: every named edit and repair in the selected attempt
// ---------------------------------------------------------------------------
function legacyEvents(spelling: any, trace: any): Record<string, number> {
  const ev: Record<string, number> = {};
  const bump = (k: string) => { ev[k] = (ev[k] ?? 0) + 1; };
  for (const e of spelling.snapshot().edits) if (e.before !== e.after) bump(`edit:${e.rule}`);
  for (const r of trace?.repairs ?? []) if (r.before !== r.after) bump(`repair:${r.rule}`);
  for (const g of trace?.graphemeSelections ?? []) {
    if (g.doubling?.result) bump(`selectionDoubling:${g.phoneme}:${g.doubling.result}`);
    if (g.selection?.fallback) bump("graphemeFallback");
  }
  for (const b of trace?.spellingBudgets ?? []) bump(`budget:${b.scope}:${b.status}`);
  return ev;
}

// ---------------------------------------------------------------------------
// One seed
// ---------------------------------------------------------------------------
const STRESS: Record<string, string> = { "ˈ": "primary", "ˌ": "secondary" };
function soundsOf(syllables: any[]) {
  const out: any[] = [];
  syllables.forEach((s: any, syl: number) => {
    for (const slot of ["onset", "nucleus", "coda"]) for (const ph of s[slot]) out.push({ s: ph.sound, syl, slot, stress: STRESS[s.stress] ?? "unstressed", tense: ph.tense, reduced: ph.reduced || undefined });
  });
  return out;
}
const errorText = (e: unknown) => String((e as Error)?.message ?? e).split("\n")[0].replace(/\/[^\s"']+/g, "<path>");

function runSeed(seed: number) {
  calls = [];
  const word = recorded.generateWord({ seed, trace: true });
  const checks: string[] = [];
  if (seed - BASE < CHECK_FIRST) {
    const ref = reference.generateWord({ seed, trace: true });
    if (ref.written.clean !== word.written.clean || ref.pronunciation !== word.pronunciation) checks.push("recorder-differs");
  }
  const selected = calls.filter((c) => c.input.trace?.selection);
  if (selected.length !== 1) throw new Error(`seed ${seed}: ${selected.length} selected writer calls`);
  const call = selected[0];
  const input = call.input;
  const trace = word.trace;
  const k = trace.selection.selectedAttempt;
  const mt = trace.morphology;
  const affixed = !!mt && mt.template !== "bare";
  const real = mt?.realization;
  const prefixBase = real?.prefix?.resolved.written ?? "";
  const plan = affixed ? { prefix: mt.prefix, suffix: mt.suffix } : {};

  // Legacy
  const legacyRoot: string = call.result.spelling.surface();
  const L: any = { writer: call.letters, root: legacyRoot, ...(() => { const g = groups(call.result.spelling, false); return { groups: g.groups, lost: g.lost }; })(), events: legacyEvents(call.result.spelling, trace), final: word.written.clean };
  if (affixed) {
    const f = finish(input, legacyRoot, plan, prefixBase);
    if (f.clean !== word.written.clean) checks.push(`legacy-replay-differs:${f.clean}|${word.written.clean}`);
    L.parts = f.parts; L.steps = f.steps; L.soundOnly = f.soundOnly; L.joinedRoot = f.joinedRoot;
    try {
      const stream = () => createWordStreams(createSeededRng(seed)).attempt(k)("spell");
      const blind = writeRoot(legacy, { syllables: input.syllables, rand: stream(), trace: new TraceCollector(), source: input.source }).written.clean;
      if (blind !== call.letters) L.blindWriter = blind;
    } catch (e) { checks.push(`legacy-blind-threw:${errorText(e)}`); }
  }

  // Fitted writer on the same root, same spell stream, same suffix in view
  const T: any = {};
  try {
    const rand = createWordStreams(createSeededRng(seed)).attempt(k)("spell");
    const tc = new TraceCollector();
    const out = writeRoot(target, { syllables: input.syllables, rand, trace: tc, source: input.source, following: input.following, attachment: input.attachment });
    T.root = out.written.clean;
    T.syllableParts = out.written.hyphenated.split("&shy;");
    { const g = groups(out.spelling, true); T.groups = g.groups; T.lost = g.lost; }
    T.fallbackDraws = tc.graphemeSelections?.filter((g: any) => g.candidates.length === 1 && g.weights.length === 1).length ?? 0;
    if (affixed) {
      const f = finish(input, out.written.clean, plan, prefixBase);
      T.parts = f.parts; T.steps = f.steps; T.soundOnly = f.soundOnly; T.joinedRoot = f.joinedRoot; T.final = f.clean;
    } else T.final = out.written.clean;
  } catch (e) { T.error = errorText(e); }

  return {
    seed, attempt: k, accepted: trace.selection.acceptedBy !== null,
    affixed, prefix: affixed ? mt.prefix ?? null : null, suffix: affixed ? mt.suffix ?? null : null,
    following: input.following ?? null,
    pron: word.pronunciation, sounds: soundsOf(input.syllables),
    legacy: L, other: T, checks,
  };
}

writeFileSync(OUT, "");
const t0 = performance.now();
let buf: string[] = [];
for (let seed = BASE; seed < BASE + COUNT; seed++) {
  let row: any;
  try { row = runSeed(seed); } catch (e) { row = { seed, error: errorText(e) }; }
  buf.push(JSON.stringify(row));
  if (buf.length >= 500) { appendFileSync(OUT, buf.join("\n") + "\n"); buf = []; }
}
if (buf.length) appendFileSync(OUT, buf.join("\n") + "\n");
console.log(`collected ${COUNT} seeds from ${BASE} for ${WRITER} in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
