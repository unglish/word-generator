// Generate seeds [from, to) with main's writer and with the rule3 writer (fitted on all roots),
// one compact record per seed per arm. usage: node --import tsx gen.ts FROM TO > part.jsonl
import { writeSync } from "node:fs";
import { createGenerator, generateWord, englishConfig } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/index.ts";
import { registerWriter } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/core/writers/registry.ts";
import { createFittedPairTrigramWriter, FITTED_PAIR_TRIGRAM_WRITER_ID } from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/src/core/writers/fitted-pair-trigram.ts";
import { fitArm, loadAligned, writerConfig } from "./lib.ts";

const [from, to] = process.argv.slice(2).map(Number);
// sanity: a fresh generator on the shipped writer matches generateWord
const fresh = createGenerator(englishConfig);
for (let s = from; s < from + 300; s++) {
  if (fresh.generateWord({ seed: s, trace: true }).written.clean !== generateWord({ seed: s, trace: true }).written.clean) throw new Error(`fresh generator differs at ${s}`);
}
const rule3 = fitArm(loadAligned(), "rule3");
registerWriter({ id: FITTED_PAIR_TRIGRAM_WRITER_ID, configFromLanguage: (config) => writerConfig(rule3, config), create: createFittedPairTrigramWriter });
const gen3 = createGenerator(englishConfig);

function groupsOf(spelling: any): { letters: string; phones: number[] }[] {
  const runs: { letters: string; units: number[] }[] = [];
  for (const cell of spelling.cells) {
    if (!cell.text) continue;
    const units: number[] = cell.origin.kind === "rewrite" ? cell.origin.sourceUnitIds : [cell.origin.unitId];
    const last = runs.at(-1);
    if (last && last.units.length === units.length && last.units.every((u, i) => u === units[i])) last.letters += cell.text;
    else runs.push({ letters: cell.text, units: [...units] });
  }
  const unitById = new Map<number, any>(spelling.units.map((unit: any) => [unit.id, unit]));
  const groups = runs.map((run) => ({ letters: run.letters, phones: run.units.flatMap((id) => unitById.get(id)?.phoneIds ?? []) }));
  const owned = new Set(runs.flatMap((run) => run.units));
  for (const unit of spelling.units) {
    if (owned.has(unit.id)) continue;
    const before = [...groups].reverse().find((g) => g.phones.some((p: number) => p < unit.phoneIds[0])) ?? groups[0];
    before?.phones.push(...unit.phoneIds);
  }
  for (const g of groups) g.phones.sort((a: number, b: number) => a - b);
  return groups;
}
const syl = (s: any) => `${s.stress ?? ""}${[...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join(" ")}`;
function record(w: any) {
  const sp = w.trace.baseSpelling;
  const stress = w.lexical.root.map((s: any) => s.stress === "ˈ" || s.stress === "ˌ");
  return {
    w: w.written.clean, pr: w.pronunciation, root: sp.surface,
    snd: sp.phones.map((p: any) => [p.soundAtSpelling, p.syllableIndex, p.segment[0], stress[p.syllableIndex] ? 1 : 0]),
    grp: groupsOf(sp).map((g) => [g.letters, g.phones]),
    lex: w.lexical.root.map(syl).join("."),
    suf: w.trace.morphology?.realization?.suffix?.resolved?.written ?? null,
  };
}
const out: string[] = [];
const flush = () => { if (out.length) { writeSync(1, out.join("\n") + "\n"); out.length = 0; } };
for (let seed = from; seed < to; seed++) {
  out.push(JSON.stringify({ id: seed, b: record(generateWord({ seed, trace: true })), r: record(gen3.generateWord({ seed, trace: true })) }));
  if (out.length >= 1000) flush();
}
flush();
