// The study's root-end gaps (its gaps.ts, unchanged) on the fixed-sound roots, spelled by the built writers before
// and after: `fitted-pair-trigram` and `fitted-pair-bigram` through `createWriterFromLanguage`, each on the selected
// attempt's own spell stream. The rows count gap sites only, as the study's measure.ts does.
//   STUDY=<study probes> REPO=<checkout at 86e7030d> BEFORE=<checkout> AFTER=<checkout> bun gaps-build.ts fixed.jsonl OUT.md
import { writeFileSync } from "node:fs";
const STUDY = process.env.STUDY!;
const { readFixed, soundsOfSyllables, spellStream } = await import(`${STUDY}/common.ts`);
const { GapTally, anySite, gapsOf } = await import(`${STUDY}/gaps.ts`);
const [fixedPath, out] = process.argv.slice(2);
const roots = readFixed(fixedPath);
async function writersAt(repo: string) {
  const { englishConfig } = await import(`${repo}/src/index.ts`);
  await import(`${repo}/src/core/writers/builtin.ts`);
  const { createWriterFromLanguage, writeRoot } = await import(`${repo}/src/core/writers/registry.ts`);
  const doubling = { ...englishConfig.doubling! }; delete (doubling as any).medialOnset;
  const make = (writer: string) => createWriterFromLanguage({ ...englishConfig, writer, gapSpellings: [], doubling });
  return { writeRoot, trigram: make("fitted-pair-trigram"), bigram: make("fitted-pair-bigram") };
}
const syllablesOf = (r: any) => r.syl.map((s: any) => ({ stress: s.stress ?? undefined, onset: s.onset.map((sound: string) => ({ sound })), nucleus: s.nucleus.map((sound: string) => ({ sound })), coda: s.coda.map((sound: string) => ({ sound })) }));
/** The writer's letter groups as the study's gaps read them: letters and the phone indices they spell. */
const groupsOf = (units: any[]): [string, number[]][] => {
  const groups: [string, number[]][] = [];
  units.forEach((u, i) => { if (u.selected) groups.push([u.selected, [i]]); else groups.at(-1)![1].push(i); });
  return groups;
};
const rows: string[] = [];
for (const [side, repo] of [["before", process.env.BEFORE!], ["after", process.env.AFTER!]]) {
  const w = await writersAt(repo);
  for (const name of ["trigram", "bigram"] as const) {
    const tally = new GapTally(); const t0 = performance.now();
    for (const r of roots) {
      const sounds = soundsOfSyllables(r.syl);
      if (!anySite(sounds)) { tally.roots++; continue; }
      const units = w.writeRoot(w[name], { syllables: syllablesOf(r), rand: spellStream(r) }).spelling.current().units;
      tally.add(gapsOf(sounds, groupsOf(units), r.following));
    }
    const g = tally.row();
    rows.push(`| fitted-pair-${name} ${side} | ${g.doubled} | ${g.finalKc} | ${g.rootFinalC} | ${g.ksX} | ${g.gzX} |`);
    console.error(rows.at(-1), ((performance.now() - t0) / 1000).toFixed(0), "s");
  }
}
const lines = [`# Root-end gaps on ${roots.length} fixed-sound roots from seed ${roots[0].seed}`, "",
  "The study's gap definitions (`gaps.ts`). Doubled: one-syllable root, one short vowel, one coda sound in /f s l z k/, written doubled (`ff ss ll zz ck`). One-syllable `c`: of those with /k/, written `c`. Bare `c`: root ends in `c`, `cs` or `cse` for /k/, outside `-ic`/`-ac` and not before a suffix starting t, a, o or u. /k s/ `x`: a root ending in coda /k s/ ends in `x` or `xe`. /g z/ `x`: /g z/ before a vowel, written with an `x`.", "",
  "| Writer | Doubled | One-syllable `c` | Bare `c` | /k s/ `x` | /g z/ `x` |", "| --- | ---: | ---: | ---: | ---: | ---: |", ...rows,
  "| study: scratch shipped (86e7030d) | 48.6% | 302 of 715 | 237 | 48.6% | 28.4% |",
  "| study: scratch ES | 70.4% | 83 of 715 | 262 | 60.2% | 37.9% |",
  "| study: dictionary | 70.1% | 12 of 132 | 18 | 81.0% | 98.1% |", ""];
writeFileSync(out, lines.join("\n"));
console.log(lines.join("\n"));
