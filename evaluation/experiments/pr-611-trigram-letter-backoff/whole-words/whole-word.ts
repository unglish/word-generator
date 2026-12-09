// Whole-word writer study (#604). Scratch script: commits nothing, changes no file under src/.
//
// Holds a word's sounds fixed and spells its root two ways: with `legacy`, inside the
// real default pipeline, and with another writer, spelled again on the same root and
// carried through the same steps that run after the writer.
//
// Usage (run from anywhere; REPO points at a checkout of unglish/word-generator):
//   REPO=<checkout> bun whole-word.ts --writer fitted-pair-trigram --mode packet --base 1604000 --count 48 --out <dir>
//   REPO=<checkout> bun whole-word.ts --writer fitted-pair-trigram --mode probe  --base 1604000 --count 5000 --out <dir>
//
// Internal (non-public) functions this script calls, all from REPO/src:
//   core/writers/registry.ts       registerWriter, createWriterFromLanguage, writeRoot
//   core/stage-streams.ts          createWordStreams  (rebuilds the selected attempt's `spell` stream)
//   core/morphology/attach.ts      applyBoundaryTransformsDetailed (only to name which join rules fired)
//   core/spelling-budget.ts        measureSpellingBudgets
//   core/write.ts                  repairConsonantLetters
//   core/trace.ts                  TraceCollector
//   core/writers/language-adapters.ts  fittedPairBigramConfigFromLanguage (only to list fallback sounds)
// The real pipeline's own closure `attachment.attach` (handed to the writer at the seam)
// does the affix join for the second writer, so the join rules are the pipeline's own code.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const R = process.env.REPO;
if (!R) throw new Error("Set REPO to a checkout of unglish/word-generator.");

function arg(name: string, fallback?: string): string {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing --${name}`);
}
const WRITER = arg("writer");
const MODE = arg("mode", "packet");
const BASE = Number(arg("base"));
const COUNT = Number(arg("count", MODE === "packet" ? "48" : "5000"));
const OUT = arg("out");
mkdirSync(OUT, { recursive: true });

const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { registerWriter, createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const { createWordStreams } = await import(`${R}/src/core/stage-streams.ts`);
const { applyBoundaryTransformsDetailed } = await import(`${R}/src/core/morphology/attach.ts`);
const { measureSpellingBudgets } = await import(`${R}/src/core/spelling-budget.ts`);
const { repairConsonantLetters } = await import(`${R}/src/core/write.ts`);
const { TraceCollector } = await import(`${R}/src/core/trace.ts`);

let fallbackSounds = new Set<string>();
try {
  const adapters = await import(`${R}/src/core/writers/language-adapters.ts`);
  fallbackSounds = new Set(Object.keys(adapters.fittedPairBigramConfigFromLanguage(englishConfig).fallback));
} catch { /* not a pair-table checkout; the fallback column stays empty */ }

// ---------------------------------------------------------------------------
// Writers
// ---------------------------------------------------------------------------

/** The documented config for a fitted writer: no gap spellings, no medial onset doubler. */
function configFor(writer: string) {
  const doubling = { ...englishConfig.doubling };
  delete (doubling as any).medialOnset;
  return { ...englishConfig, writer, gapSpellings: [], doubling };
}

const legacy = createWriterFromLanguage(englishConfig);
const target = createWriterFromLanguage(configFor(WRITER));

interface Call { input: any; letters: string; result: any }
let calls: Call[] = [];
const RECORDER = "scratch-record-legacy";
// Delegates every call to the real legacy writer and keeps the input, so the
// generator's output is the default generator's (checked per seed below).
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
// The steps after the writer, for an affixed word (generate.ts finishWord and
// finishAffixedWord), with the medial onset doubler off as a fitted config has it.
// ---------------------------------------------------------------------------

const MAX_CONS = englishConfig.writtenFormConstraints?.maxConsonantLetters;
const PRESERVE = englishConfig.writtenFormConstraints?.policy === "preserve-phones";
const suffixByWritten = new Map(englishConfig.morphology.suffixes.map((a: any) => [a.written, a]));

interface Finished {
  root: string;            // the root letters handed to the join
  joinedRoot: string;      // the root letters after the join rules
  prefix: string; suffix: string;
  partsBeforeCap: string[];
  parts: string[];
  clean: string;
  steps: string[];         // what fired after the writer, in order
  soundOnly: string[];     // affix rules that changed a sound but found no letters to change
}

function finish(input: any, rootLetters: string, plan: { prefix?: string; suffix?: string }, prefixBase: string): Finished {
  const attached = input.attachment.attach(rootLetters); // the pipeline's attachRootWritten(prepared, …, root)
  if (attached.prefixOverride !== undefined) throw new Error("prefix override: English has none; script needs updating");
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
    steps.push(...named.fired);
  }
  const prefix = prefixBase;
  const suffix = attached.suffixOverride ?? input.following ?? "";
  if (attached.suffixOverride !== undefined) steps.push(`suffix-spelled-${attached.suffixOverride}`);
  const parts = [...(plan.prefix ? [prefix] : []), attached.written, ...(plan.suffix ? [suffix] : [])];
  const partsBeforeCap = [...parts];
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
  return {
    root: rootLetters, joinedRoot: attached.written, prefix: plan.prefix ? finalParts[0] : "",
    suffix: plan.suffix ? finalParts.at(-1)! : "", partsBeforeCap, parts: finalParts, clean: finalParts.join(""), steps, soundOnly,
  };
}

// ---------------------------------------------------------------------------
// Letter-group metadata from a base spelling
// ---------------------------------------------------------------------------

interface Owner { letters: string; sounds: string[]; segment?: string; unitId?: number }
/** The letter group (unit) that owns letter `index`, with the sounds it spells. */
function ownerAt(spelling: any, index: number): Owner | undefined {
  const { cells, units, phones } = spelling.current();
  const cell = cells[index];
  if (!cell) return undefined;
  const o = cell.origin;
  let unitId: number | undefined;
  if (o.kind === "selection" || o.kind === "licensed") unitId = o.unitId;
  else if (o.spellingUnitId !== undefined) unitId = o.spellingUnitId;
  else if (o.sourceUnitIds.length === 1) unitId = o.sourceUnitIds[0];
  if (unitId === undefined) return { letters: cell.text, sounds: [], segment: undefined };
  const unit = units[unitId];
  // A two-sound pair puts its letters on the first phone and leaves the next phone's unit empty.
  const sounds = unit.phoneIds.map((id: number) => phones[id].soundAtSpelling);
  const next = units[unitId + 1];
  if (next && next.afterDoubling === "" && next.phoneIds.length === 1) sounds.push(phones[next.phoneIds[0]].soundAtSpelling);
  return { letters: unit.afterDoubling, sounds, segment: phones[unit.phoneIds[0]]?.segment, unitId };
}

// ---------------------------------------------------------------------------
// Failure classes at the joins
// ---------------------------------------------------------------------------

const VOWEL = /[aeiou]/i;
const DOUBLING = new Set(["double-consonant", "double-voiceless-s", "voiced-s-to-zz", "hard-c-to-ck", "unstressed-ic-to-ick"]);

function rootFinalSound(syllables: any[]): string {
  const s = syllables.at(-1);
  const all = [...s.onset, ...s.nucleus, ...s.coda];
  return all.at(-1)?.sound;
}

/** Each class: a short id, and a test on one spelled word. */
function joinFailures(f: Finished, input: any, spelling: any, plan: any): string[] {
  const out: string[] = [];
  const w = f.clean.toLowerCase();
  const r = f.root, jr = f.joinedRoot, s = f.suffix, p = f.prefix;
  const triple = /(.)\1\1/.exec(w);
  if (triple) {
    const at = triple.index;
    const cuts: number[] = []; let c = 0;
    for (const part of f.parts.slice(0, -1)) { c += part.length; cuts.push(c); }
    out.push(cuts.some((k) => k > at && k < at + 3) ? "tripled-letter-at-join" : "tripled-letter-inside-part");
  }
  const vowelSuffix = plan.suffix && VOWEL.test(s[0] ?? "");
  const dropped = f.steps.includes("drop-silent-e") || f.steps.includes("drop-final-e");
  // Kept: the root still ends consonant + e as the writer wrote it, and nothing dropped it.
  if (vowelSuffix && !dropped && jr === r && /[b-df-hj-np-tv-z]e$/i.test(r)) {
    const owner = ownerAt(spelling, r.length - 1);
    const eIsVowel = owner && owner.segment === "nucleus" && owner.letters === "e";
    if (!eIsVowel) out.push("silent-e-kept-before-vowel-suffix");
  }
  if (dropped) {
    const owner = ownerAt(spelling, r.length - 1);
    // A two-sound group that ends in a consonant sound (`le` for /ə l/) carries a silent e; dropping it is the rule.
    const consonantPair = owner && owner.sounds.length > 1 && !/^[aeiouæɑɔəɛɪʊʌɚɜ]/.test(owner.sounds.at(-1)!);
    const vowelUnit = owner?.segment === "nucleus" && owner.sounds.length === 1;
    const vowelLetters = /[aeiouy]e$/i.test(r) && !/[gq]ue$/i.test(r);
    if (!consonantPair && (vowelUnit || vowelLetters)) out.push("e-dropped-from-a-vowel-spelling");
    if (/[cg]e$/i.test(r) && /^[aou]/i.test(s)) out.push("soft-c-or-g-left-before-a-o-u");
  }
  if (plan.suffix && /[^aeiou]y$/i.test(jr) && !/^i/i.test(s)) out.push("consonant-y-left-before-a-non-i-suffix");
  if (plan.suffix && /i$/i.test(jr) && /^i/i.test(s)) out.push("ii-at-join");
  const doubled = f.steps.filter((x) => DOUBLING.has(x));
  if (doubled.length) {
    const last = ownerAt(spelling, r.length - 1);
    const before = ownerAt(spelling, r.length - 2);
    if (last && last.segment === "nucleus") out.push("doubled-a-letter-of-the-vowel-group");
    else if (last && (last.letters.length > 1 || last.sounds.length > 1)) out.push("doubled-inside-a-consonant-letter-group");
    else if (before && before.letters.length > 1) out.push("doubled-after-a-multi-letter-group");
  }
  const finalSound = rootFinalSound(input.syllables);
  const resounded = f.steps.some((x) => x.startsWith("ity-")) || f.soundOnly.length > 0;
  if (plan.suffix && /^[eiy]/i.test(s) && !resounded) {
    if (finalSound === "k" && /c$/i.test(jr)) out.push("hard-c-before-e-i-y");
    if (finalSound === "g" && /[^g]g$/i.test(jr)) out.push("hard-g-before-e-i-y");
  }
  for (const rule of f.soundOnly) out.push(`sound-changed-letters-kept:${rule}`);
  if (f.steps.includes("consonant-letter-cap")) out.push("consonant-letter-cap-cut-a-letter");
  if (plan.suffix) {
    const tail = (/[aeiou]+$/i.exec(jr)?.[0] ?? "") + (/^[aeiou]+/i.exec(s)?.[0] ?? "");
    if (tail.length >= 3 && /[aeiou]$/i.test(jr) && VOWEL.test(s[0] ?? "")) out.push("three-vowel-letters-at-suffix-join");
  }
  if (plan.prefix && p) {
    const tail = (/[aeiou]+$/i.exec(p)?.[0] ?? "") + (/^[aeiou]+/i.exec(f.parts[1] ?? "")?.[0] ?? "");
    if (tail.length >= 3 && /[aeiou]$/i.test(p)) out.push("three-vowel-letters-at-prefix-join");
  }
  return out;
}

// ---------------------------------------------------------------------------
// One seed
// ---------------------------------------------------------------------------

function showRoot(syllables: any[]): string {
  return syllables.map((s: any) => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((ph: any) => ph.sound).join(" ")).join(" . ");
}
function planText(mt: any, real: any): string {
  const pre = real?.prefix; const suf = real?.suffix;
  const pf = mt.prefix ? `${mt.prefix}${pre && pre.resolved.written !== mt.prefix ? ` (${pre.resolved.written})` : ""}- + ` : "";
  const sResolved = suf?.resolved?.written;
  const sf = mt.suffix ? ` + -${mt.suffix}${sResolved && sResolved !== mt.suffix ? ` (${sResolved})` : ""}` : "";
  return `${pf}root${sf}`;
}
function errorText(e: unknown): string {
  return String((e as Error)?.message ?? e).split("\n")[0].replace(/\/[^\s"']+/g, "<path>");
}

interface Side { writer: string; rootWriter?: string; finished?: Finished; failures: string[]; error?: string; lastGroups?: string }
interface Row {
  seed: number; attempt: number; accepted: boolean; sounds: string; rootSounds: string; plan: string;
  legacy: Side; other: Side; diff: string; legacyLooksAtSuffix?: boolean; legacyBlind?: string; checks: string[]; fallbackSounds: string[];
}

function groupsAtEnd(spelling: any, n = 3): string {
  const { units, phones } = spelling.current();
  const out: string[] = [];
  for (const u of units) {
    if (u.afterDoubling === "") { if (out.length) out[out.length - 1] += `+${phones[u.phoneIds[0]].soundAtSpelling}`; continue; }
    out.push(`${u.afterDoubling}=${u.phoneIds.map((id: number) => phones[id].soundAtSpelling).join("+")}`);
  }
  return out.slice(-n).join(" ");
}

function runSeed(seed: number): Row | null {
  calls = [];
  const word = recorded.generateWord({ seed, morphology: true, trace: true });
  const mt = word.trace?.morphology;
  if (!mt || mt.template === "bare") return null;
  const checks: string[] = [];
  const ref = reference.generateWord({ seed, morphology: true, trace: true });
  if (ref.written.clean !== word.written.clean || ref.pronunciation !== word.pronunciation) checks.push("recorder-differs-from-default-generator");

  const selected = calls.filter((c) => c.input.trace?.selection);
  if (selected.length !== 1) throw new Error(`seed ${seed}: ${selected.length} selected writer calls`);
  const call = selected[0];
  const input = call.input;
  const k = word.trace!.selection!.selectedAttempt;
  const real = mt.realization;
  const prefixBase = real?.prefix?.resolved.written ?? "";
  const plan = { prefix: mt.prefix, suffix: mt.suffix };

  // Legacy: the real pipeline's word. Its root after the medial onset doubler is the base spelling's surface now.
  const legacyRoot: string = call.result.spelling.surface();
  const legacyFinished = finish(input, legacyRoot, plan, prefixBase);
  if (legacyFinished.clean !== word.written.clean) checks.push(`replay-of-legacy-differs:${legacyFinished.clean}|${word.written.clean}`);
  if (legacyRoot !== call.letters) legacyFinished.steps.unshift("medial-onset-doubler");
  const legacySide: Side = {
    writer: "legacy", rootWriter: call.letters, finished: legacyFinished,
    failures: joinFailures(legacyFinished, input, call.result.spelling, plan),
    lastGroups: groupsAtEnd(call.result.spelling),
  };

  // Does legacy's root change when it cannot see the suffix? Same spell stream, fresh.
  let legacyLooksAtSuffix: boolean | undefined;
  let legacyBlind: string | undefined;
  try {
    const stream = () => createWordStreams(createSeededRng(seed)).attempt(k)("spell");
    const again = writeRoot(legacy, { ...input, rand: stream(), trace: new TraceCollector() }).written.clean;
    if (again !== call.letters) checks.push("legacy-respell-not-reproduced");
    else {
      const blind = writeRoot(legacy, { syllables: input.syllables, rand: stream(), trace: new TraceCollector(), source: input.source }).written.clean;
      legacyLooksAtSuffix = blind !== again;
      legacyBlind = blind;
    }
  } catch (e) { checks.push(`legacy-respell-threw:${errorText(e)}`); }

  // The other writer on the same root, the selected attempt's own spell stream, same suffix in view.
  const other: Side = { writer: WRITER, failures: [] };
  try {
    const rand = createWordStreams(createSeededRng(seed)).attempt(k)("spell");
    const out = writeRoot(target, { syllables: input.syllables, rand, trace: new TraceCollector(), source: input.source, following: input.following, attachment: input.attachment });
    other.rootWriter = out.written.clean;
    other.lastGroups = groupsAtEnd(out.spelling);
    try {
      other.finished = finish(input, out.written.clean, plan, prefixBase);
      other.failures = joinFailures(other.finished, input, out.spelling, plan);
    } catch (e) { other.error = `after-writer: ${errorText(e)}`; }
  } catch (e) { other.error = `writer: ${errorText(e)}`; }

  let diff = "error";
  if (other.finished) {
    const a = legacyFinished, b = other.finished;
    const stepsA = a.steps.filter((x) => x !== "medial-onset-doubler").join(",");
    if (a.clean === b.clean) diff = "same";
    else if (a.prefix === b.prefix && a.suffix === b.suffix && stepsA === b.steps.join(",")) diff = "root only";
    else diff = "join too";
  }
  const rootSounds = input.syllables.flatMap((s: any) => [...s.onset, ...s.nucleus, ...s.coda].map((ph: any) => ph.sound));
  return {
    seed, attempt: k, accepted: word.trace!.selection!.acceptedBy !== null,
    sounds: word.pronunciation, rootSounds: showRoot(input.syllables), plan: planText(mt, real),
    legacy: legacySide, other, diff, legacyLooksAtSuffix, legacyBlind, checks,
    fallbackSounds: rootSounds.filter((s: string) => fallbackSounds.has(s)),
  };
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

function collect(base: number, count: number): { rows: Row[]; scanned: number } {
  const rows: Row[] = [];
  let seed = base;
  while (rows.length < count) {
    const row = runSeed(seed++);
    if (row) rows.push(row);
  }
  return { rows, scanned: seed - base };
}

const esc = (s: string) => s.replace(/\|/g, "\\|");
const parts = (f?: Finished) => (f ? f.parts.filter((x) => x !== undefined).join("·") : "");
const mark = (d: string) => (d === "same" ? "" : d === "root only" ? "root" : d === "join too" ? "**join**" : "**error**");

function writePacket(rows: Row[], scanned: number) {
  const lines: string[] = [];
  lines.push(`# Whole-word packet, seeds from ${BASE}`);
  lines.push("");
  lines.push(`Writer compared with legacy: \`${WRITER}\`. ${rows.length} affixed words, the first from seed ${BASE} on, in seed order (${scanned} seeds read, bare words skipped).`);
  lines.push("Sounds are held fixed: the root is the default generator's, and the second writer spells that same root on the selected attempt's spell stream. Its word then goes through the steps that run after the writer (affix rules, join rules, consonant-letter cap). The medial onset doubler is off for the second writer, as a fitted writer's config has it.");
  lines.push("");
  lines.push("Parts are joined with `·`. The column with the root as each writer wrote it shows the root before any step after the writer; for legacy it is before the medial onset doubler too. Diff: blank = same word; `root` = only the root letters differ, the affixes and the join rules that fired are the same; **join** = an affix spelling or the join rules that fired differ too.");
  lines.push("");
  lines.push(`| seed | sounds | root sounds | plan | legacy | ${WRITER} | diff | root as each writer wrote it (legacy / ${WRITER}) | steps after the writer (legacy / ${WRITER}) |`);
  lines.push("|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    const lr = r.legacy.finished!, o = r.other;
    const otherCell = o.finished ? parts(o.finished) : `ERROR ${o.error}`;
    const steps = `${lr.steps.join(", ") || "–"} / ${o.finished ? o.finished.steps.join(", ") || "–" : "–"}`;
    lines.push(`| ${r.seed} | /${esc(r.sounds)}/ | ${esc(r.rootSounds)} | ${esc(r.plan)} | ${esc(parts(lr))} | ${esc(otherCell)} | ${mark(r.diff)} | ${esc(r.legacy.rootWriter ?? "")} / ${esc(r.other.rootWriter ?? "–")} | ${esc(steps)} |`);
  }
  const counts = { same: 0, "root only": 0, "join too": 0, error: 0 } as Record<string, number>;
  for (const r of rows) counts[r.diff]++;
  lines.push("");
  lines.push(`Same word: ${counts.same}. Root only: ${counts["root only"]}. Join too: ${counts["join too"]}. Error: ${counts.error}.`);
  const bad = rows.filter((r) => r.checks.length);
  lines.push(`Self-checks failed: ${bad.length}${bad.length ? " (" + bad.map((r) => `${r.seed}: ${r.checks.join("; ")}`).join(" | ") + ")" : ""}.`);
  writeFileSync(join(OUT, `packet-${BASE}-${WRITER}.md`), lines.join("\n") + "\n");
  const tsv = ["seed\tsounds\troot_sounds\tplan\tlegacy\tother\tdiff\tlegacy_root_from_writer\tother_root_from_writer\tlegacy_steps\tother_steps\tlegacy_root_end_groups\tother_root_end_groups"];
  for (const r of rows) {
    tsv.push([r.seed, r.sounds, r.rootSounds, r.plan, parts(r.legacy.finished), r.other.finished ? parts(r.other.finished) : `ERROR ${r.other.error}`, r.diff,
      r.legacy.rootWriter, r.other.rootWriter ?? "", r.legacy.finished!.steps.join(","), r.other.finished?.steps.join(",") ?? "",
      r.legacy.lastGroups ?? "", r.other.lastGroups ?? ""].join("\t"));
  }
  writeFileSync(join(OUT, `packet-${BASE}-${WRITER}.tsv`), tsv.join("\n") + "\n");
}

function writeProbe(rows: Row[], scanned: number) {
  const L: string[] = [];
  const n = rows.length;
  const pct = (x: number) => `${x} (${((100 * x) / n).toFixed(1)}%)`;
  L.push(`# Whole-word probe: legacy and \`${WRITER}\`, seeds from ${BASE}`);
  L.push("");
  L.push(`${n} affixed words from ${scanned} consecutive seeds starting at ${BASE} (bare words skipped). Sounds held fixed as in the packets.`);
  L.push("");
  // Self-checks
  const checkCounts = new Map<string, number>();
  for (const r of rows) for (const c of r.checks) { const key = c.split(":")[0]; checkCounts.set(key, (checkCounts.get(key) ?? 0) + 1); }
  L.push("## Self-checks");
  L.push("");
  L.push(`- Recorder word equals the default generator's word: ${n - (checkCounts.get("recorder-differs-from-default-generator") ?? 0)} of ${n}.`);
  L.push(`- Replaying the after-writer steps on legacy's root gives the pipeline's word: ${n - (checkCounts.get("replay-of-legacy-differs") ?? 0)} of ${n}.`);
  L.push(`- Legacy respelled on a rebuilt spell stream gives the same root: ${n - (checkCounts.get("legacy-respell-not-reproduced") ?? 0) - (checkCounts.get("legacy-respell-threw") ?? 0)} of ${n}.`);
  for (const [k, v] of checkCounts) L.push(`  - ${k}: ${v}`);
  L.push("");
  // Errors
  L.push("## Throws and fallbacks");
  L.push("");
  const errs = new Map<string, number[]>();
  for (const r of rows) if (r.other.error) { const list = errs.get(r.other.error) ?? []; list.push(r.seed); errs.set(r.other.error, list); }
  L.push(`- legacy: 0 throws (it is the pipeline that produced the word).`);
  L.push(`- ${WRITER}: ${[...errs.values()].reduce((a, b) => a + b.length, 0)} throws.`);
  for (const [e, seeds] of errs) L.push(`  - \`${e}\`: ${seeds.length}, first seeds ${seeds.slice(0, 5).join(", ")}`);
  const fb = rows.filter((r) => r.fallbackSounds.length);
  L.push(`- Roots with a sound the pair tables lack (the fitted writer spells it from the inventory fallback): ${pct(fb.length)}${fb.length ? `; sounds ${[...new Set(fb.flatMap((r) => r.fallbackSounds))].join(", ")}; first seeds ${fb.slice(0, 5).map((r) => r.seed).join(", ")}` : ""}.`);
  L.push(`- Root selection fell back to the best attempt (no attempt accepted), the same for both writers here: ${pct(rows.filter((r) => !r.accepted).length)}.`);
  L.push("");
  // Diff classes
  const dc = { same: 0, "root only": 0, "join too": 0, error: 0 } as Record<string, number>;
  for (const r of rows) dc[r.diff]++;
  L.push("## How the two words differ");
  L.push("");
  L.push(`Same word ${pct(dc.same)}; root only ${pct(dc["root only"])}; join too ${pct(dc["join too"])}; error ${pct(dc.error)}.`);
  L.push("");
  const looks = rows.filter((r) => r.legacyLooksAtSuffix).length;
  const known = rows.filter((r) => r.legacyLooksAtSuffix !== undefined).length;
  L.push(`Legacy spells the root differently when it cannot see the suffix (same stream, no \`following\` or \`attachment\`): ${looks} of ${known}. First seeds: ${rows.filter((r) => r.legacyLooksAtSuffix).slice(0, 5).map((r) => r.seed).join(", ")}.`);
  L.push("");
  L.push("First ten, as `seed · plan · root sounds · root seeing the suffix ← root blind to it`:");
  L.push("");
  for (const r of rows.filter((x) => x.legacyLooksAtSuffix).slice(0, 10)) L.push(`- ${r.seed} · ${esc(r.plan)} · ${esc(r.rootSounds)} · ${r.legacy.rootWriter} ← ${r.legacyBlind}`);
  L.push("");
  L.push("Join-too rows: steps after the writer that fired for one writer and not the other (words).");
  L.push("");
  const only = new Map<string, number>();
  for (const r of rows.filter((x) => x.diff === "join too")) {
    const a = new Set(r.legacy.finished!.steps.filter((x) => x !== "medial-onset-doubler"));
    const b = new Set(r.other.finished!.steps);
    for (const x of a) if (!b.has(x)) only.set(`legacy only: ${x}`, (only.get(`legacy only: ${x}`) ?? 0) + 1);
    for (const x of b) if (!a.has(x)) only.set(`${WRITER} only: ${x}`, (only.get(`${WRITER} only: ${x}`) ?? 0) + 1);
    if (r.legacy.finished!.suffix !== r.other.finished!.suffix) only.set("suffix letters differ", (only.get("suffix letters differ") ?? 0) + 1);
  }
  for (const [k, v] of [...only].sort((x, y) => y[1] - x[1])) L.push(`- ${k}: ${v}`);
  L.push("");
  // Step firing
  L.push("## How often each step after the writer fires");
  L.push("");
  const stepNames = new Set<string>();
  const stepCount = (side: "legacy" | "other") => {
    const m = new Map<string, number>();
    for (const r of rows) for (const s of r[side].finished?.steps ?? []) { stepNames.add(s); m.set(s, (m.get(s) ?? 0) + 1); }
    for (const r of rows) for (const s of r[side].finished?.soundOnly ?? []) { const k = `${s} (sound only, letters unchanged)`; stepNames.add(k); m.set(k, (m.get(k) ?? 0) + 1); }
    return m;
  };
  const sl = stepCount("legacy"), so = stepCount("other");
  const okOther = rows.filter((r) => r.other.finished).length;
  L.push(`Counts are words; legacy over ${n}, ${WRITER} over ${okOther} that did not throw.`);
  L.push("");
  L.push(`| step | legacy | ${WRITER} |`);
  L.push("|---|---|---|");
  for (const s of [...stepNames].sort()) L.push(`| ${s} | ${sl.get(s) ?? 0} | ${so.get(s) ?? 0} |`);
  L.push("");
  // Affix plan mix
  const plans = new Map<string, number>();
  for (const r of rows) { const k = r.plan.replace(/ \([^)]*\)/g, ""); plans.set(k, (plans.get(k) ?? 0) + 1); }
  // Failures
  L.push("## Failure classes at the joins");
  L.push("");
  L.push("Each example: seed, plan, root sounds, the word (parts joined with `·`), and the root's last letter groups as the writer spelled them (`letters=sounds`). First five in seed order.");
  L.push("");
  const classes = new Set<string>();
  for (const r of rows) for (const f of [...r.legacy.failures, ...r.other.failures]) classes.add(f);
  L.push(`| class | legacy | ${WRITER} |`);
  L.push("|---|---|---|");
  const count = (side: "legacy" | "other", c: string) => rows.filter((r) => r[side].failures.includes(c)).length;
  for (const c of [...classes].sort()) L.push(`| ${c} | ${count("legacy", c)} | ${count("other", c)} |`);
  L.push("");
  for (const c of [...classes].sort()) {
    L.push(`### ${c}`);
    L.push("");
    for (const side of ["legacy", "other"] as const) {
      const hits = rows.filter((r) => r[side].failures.includes(c));
      L.push(`${side === "legacy" ? "legacy" : WRITER}: ${hits.length}`);
      for (const r of hits.slice(0, 5)) L.push(`- ${r.seed} · ${esc(r.plan)} · ${esc(r.rootSounds)} · **${esc(parts(r[side].finished))}** · root written ${esc(r[side].rootWriter ?? "")} · ${esc(r[side].lastGroups ?? "")}`);
      L.push("");
    }
  }
  L.push("## Affix plans in the sample");
  L.push("");
  for (const [k, v] of [...plans].sort((a, b) => b[1] - a[1])) L.push(`- ${k}: ${v}`);
  writeFileSync(join(OUT, `probe-${BASE}-${WRITER}.md`), L.join("\n") + "\n");
  writeFileSync(join(OUT, `probe-${BASE}-${WRITER}.jsonl`), rows.map((r) => JSON.stringify({
    seed: r.seed, plan: r.plan, rootSounds: r.rootSounds, diff: r.diff,
    legacy: { root: r.legacy.rootWriter, word: parts(r.legacy.finished), steps: r.legacy.finished?.steps, failures: r.legacy.failures },
    other: { writer: WRITER, root: r.other.rootWriter, word: parts(r.other.finished), steps: r.other.finished?.steps, failures: r.other.failures, error: r.other.error },
    legacyLooksAtSuffix: r.legacyLooksAtSuffix, checks: r.checks,
  })).join("\n") + "\n");
}

const started = Date.now();
const { rows, scanned } = collect(BASE, COUNT);
if (MODE === "packet") writePacket(rows, scanned);
else writeProbe(rows, scanned);
console.log(`${MODE} ${BASE} ${WRITER}: ${rows.length} rows from ${scanned} seeds in ${((Date.now() - started) / 1000).toFixed(1)}s; self-check failures ${rows.filter((r) => r.checks.length).length}`);
