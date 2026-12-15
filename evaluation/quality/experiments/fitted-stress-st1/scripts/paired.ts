// Paired before/after words for a change to root stress.
//
//   bun paired.ts BASE CANDIDATE FIRST_SEED COUNT OUT.json
//
// BASE and CANDIDATE are checkouts (or `git archive` extracts) that hold `src/index.ts`.
// Each seed runs `generateWord({ seed, trace: true })` on both sides. The output records
// every seed whose spelling or pronunciation changed, with what kind of change it was,
// plus counts over all seeds. It also checks, on the candidate, that a traced word equals
// the untraced word and that a second run of the same seed gives the same word.
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const [BASE, CANDIDATE, FIRST, COUNT, OUT] = process.argv.slice(2);
const before = await import(`${BASE}/src/index.ts`);
const after = await import(`${CANDIDATE}/src/index.ts`);
const first = Number(FIRST);
const count = Number(COUNT);

type Syl = { onset: { sound: string }[]; nucleus: { sound: string }[]; coda: { sound: string }[]; stress?: string };
const level = (s: Syl) => (s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U");
const sounds = (syllables: Syl[]) => syllables.map((s) => [...s.onset, ...s.nucleus, ...s.coda].map((p) => p.sound).join(" ")).join(" . ");
const pattern = (syllables: Syl[]) => syllables.map(level).join("");
const repairs = (word: any) => [...new Set((word.trace.repairs ?? []).map((r: any) => r.rule))].sort().join(",");

const counts: Record<string, number> = {};
const bump = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };
const rows: unknown[] = [];

for (let seed = first; seed < first + count; seed++) {
  const a = before.generateWord({ seed, trace: true });
  const b = after.generateWord({ seed, trace: true });
  bump("seeds");
  const rootA: Syl[] = a.lexical.root;
  const rootB: Syl[] = b.lexical.root;
  bump(`root syllables ${Math.min(rootB.length, 5)}${rootB.length >= 5 ? "+" : ""}`);
  for (const [side, word] of [["before", a], ["after", b]] as const) {
    for (const rule of new Set<string>((word.trace.repairs ?? []).map((r: any) => r.rule))) bump(`${side} repair ${rule}`);
    if ((word.trace.repairs ?? []).length) bump(`${side} any repair`);
  }
  if (seed < first + 2000) {
    const { trace: _trace, ...plain } = b;
    assert.deepEqual(plain, after.generateWord({ seed }), `seed ${seed}: traced and untraced words differ`);
    assert.deepEqual(b, after.generateWord({ seed, trace: true }), `seed ${seed}: two runs differ`);
    bump("determinism checks passed");
  }
  const spellingChanged = a.written.clean !== b.written.clean;
  const soundChanged = a.pronunciation !== b.pronunciation;
  if (!spellingChanged && !soundChanged) continue;
  bump("changed");
  if (spellingChanged) bump("changed spelling");
  if (soundChanged) bump("changed pronunciation");
  const sameRootSounds = sounds(rootA) === sounds(rootB);
  const kind = sameRootSounds
    ? (pattern(rootA) === pattern(rootB) ? "same root, later stage differs" : "root stress only")
    : rootA.length === rootB.length && rootA.every((s, i) => s.onset.map((p) => p.sound).join() === rootB[i].onset.map((p) => p.sound).join()
        && s.coda.map((p) => p.sound).join() === rootB[i].coda.map((p) => p.sound).join())
      ? "root vowels differ, consonants same"
      : "root consonants differ";
  bump(`kind: ${kind}`);
  if (a.trace.selection?.selectedAttempt !== b.trace.selection?.selectedAttempt) bump("selected attempt differs");
  if ((a.trace.morphology?.prefix ?? "") !== (b.trace.morphology?.prefix ?? "") || (a.trace.morphology?.suffix ?? "") !== (b.trace.morphology?.suffix ?? "")) bump("affix differs");
  rows.push({
    seed,
    before: a.written.clean, beforeIpa: a.pronunciation, beforeRoot: pattern(rootA), beforeRepairs: repairs(a),
    after: b.written.clean, afterIpa: b.pronunciation, afterRoot: pattern(rootB), afterRepairs: repairs(b),
    rootSyllables: rootB.length, kind,
    affixed: Boolean(b.trace.morphology?.prefix || b.trace.morphology?.suffix),
  });
}
writeFileSync(OUT, JSON.stringify({ base: BASE, candidate: CANDIDATE, first, count, counts, rows }));
console.log(JSON.stringify(counts, null, 1));
