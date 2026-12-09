// How much of each gap is composition: generated roots reach sound contexts in other proportions than the
// dictionary. Per context (the sound before the site and its stress, and for /g z/ whether the site is in the
// first syllable) the dictionary's own rate, weighted by how often the generated roots reach that context.
//   REPO=… ALIGNED=… bun composition.ts fixed.jsonl [variant …] > composition.md
import { aligned, readFixed, soundsOfAligned, soundsOfSyllables, spellStream, type RootSound } from "./common.ts";
import { gapsOf, fslzkSite, gzSites, ksSite, type Group } from "./gaps.ts";
import { groupsOf } from "./model.ts";
import { makeSpeller } from "./variants.ts";
const [fixedPath, ...names] = process.argv.slice(2);
type Kind = "dbl" | "kc" | "ks" | "gz";
const stressOf = (s: RootSound) => s.stress === "unstressed" ? "unstressed" : "stressed";
/** Each site of a root: its kind, context key and whether the target was written. */
function sites(sounds: RootSound[], groups: Group[]): { kind: Kind; key: string; hit: boolean }[] {
  const out: { kind: Kind; key: string; hit: boolean }[] = [];
  const g = gapsOf(sounds, groups);
  const f = fslzkSite(sounds);
  if (f && g.fslzk) {
    const v = sounds.find((x) => x.slot === "nucleus")!;
    out.push({ kind: "dbl", key: `/${v.s}/ + /${f}/`, hit: g.fslzk.doubled });
    if (f === "k") out.push({ kind: "kc", key: `/${v.s}/`, hit: g.fslzk.last === "c" });
  }
  if (ksSite(sounds)) { const p = sounds[sounds.length - 3]; out.push({ kind: "ks", key: p ? `/${p.s}/ ${p.slot === "nucleus" ? stressOf(p) : ""}` : "^", hit: !!g.ksX }); }
  for (const i of gzSites(sounds)) {
    const p = sounds[i - 1];
    const x = /x/.test(groups.filter((gr) => gr[1].includes(i) || gr[1].includes(i + 1)).map((gr) => gr[0]).join(""));
    out.push({ kind: "gz", key: `${p ? `/${p.s}/ ${p.slot === "nucleus" ? stressOf(p) : ""}` : "^"}${sounds[i].syl === 0 ? ", first syllable" : ""}`, hit: x });
  }
  return out;
}
const tallyOf = () => new Map<string, { n: number; hit: number }>();
const add = (m: Map<string, { n: number; hit: number }>, k: string, hit: boolean) => { const x = m.get(k) ?? m.set(k, { n: 0, hit: 0 }).get(k)!; x.n++; if (hit) x.hit++; };
const KINDS: Kind[] = ["dbl", "kc", "ks", "gz"];
const dict = Object.fromEntries(KINDS.map((k) => [k, tallyOf()])) as Record<Kind, ReturnType<typeof tallyOf>>;
for (const r of aligned) {
  const sounds = soundsOfAligned(r); let at = 0;
  const groups: Group[] = r.pairs.map((p) => [p.letters, p.sounds.map(() => at++)]);
  for (const s of sites(sounds, groups)) add(dict[s.kind], s.key, s.hit);
}
const roots = readFixed(fixedPath).map((r) => ({ r, sounds: soundsOfSyllables(r.syl) })).filter((x) => fslzkSite(x.sounds) || ksSite(x.sounds) || gzSites(x.sounds).length);
const out = ["# Composition: the dictionary's rate in the contexts generated roots reach", "",
  "Expected = the dictionary's own rate per context, weighted by the generated sites per context. Contexts the",
  "dictionary never has are counted apart (`no dictionary sites`).", ""];
for (const name of ["shipped", ...names]) {
  const spell = makeSpeller(name);
  const gen = Object.fromEntries(KINDS.map((k) => [k, tallyOf()])) as Record<Kind, ReturnType<typeof tallyOf>>;
  for (const { r, sounds } of roots) for (const s of sites(sounds, groupsOf(spell(sounds, spellStream(r))))) add(gen[s.kind], s.key, s.hit);
  out.push(`## ${name}`, "", "| Gap | Generated sites | Generated rate | Dictionary rate | Expected at generated composition | No dictionary sites |", "| --- | ---: | ---: | ---: | ---: | ---: |");
  const detail: string[] = [];
  for (const k of KINDS) {
    let n = 0, hit = 0, exp = 0, covered = 0, none = 0, dn = 0, dh = 0;
    for (const [, v] of dict[k]) { dn += v.n; dh += v.hit; }
    for (const [key, v] of gen[k]) {
      n += v.n; hit += v.hit;
      const d = dict[k].get(key);
      if (d && d.n) { exp += v.n * d.hit / d.n; covered += v.n; } else none += v.n;
    }
    out.push(`| ${k} | ${n} | ${(100 * hit / n).toFixed(1)}% | ${(100 * dh / dn).toFixed(1)}% | ${(100 * exp / covered).toFixed(1)}% | ${none} |`);
    if (name === "shipped" || process.env.DETAIL) {
      detail.push(`### ${k}: per context (generated n, generated rate · dictionary n, dictionary rate)`, "");
      for (const [key, v] of [...gen[k]].sort((a, b) => b[1].n - a[1].n).slice(0, 14)) {
        const d = dict[k].get(key);
        detail.push(`- ${key}: ${v.n}, ${(100 * v.hit / v.n).toFixed(0)}% · ${d ? `${d.n}, ${(100 * d.hit / d.n).toFixed(0)}%` : "none"}`);
      }
      detail.push("");
    }
  }
  out.push("", ...detail);
}
console.log(out.join("\n"));
