// Trace the decisive draw at each gap site (#604 W5 root-end study).
//
// The chain draws each pair in proportion to  A(w) · F(w):  A(w) = P(w | a, b), the pair's chance after the two
// pairs before it, smoothed through six levels; F(w) = the chance of every way to finish the root after w. For the
// last sound, F(w) = P(end | b, w), itself smoothed. For each site this records the draw's history, every
// candidate's A at each level and its F, and P(target) = the target's share of A·F (exact, not sampled).
//
// Sites and targets:  dbl   one-syllable root, short vowel, final /f s l z k/: target the doubled group
//                     kc    the same with final /k/: target `c` (the gap is too much c)
//                     ks    root ends in coda /k s/: target `x`, decided at the /k/ draw
//                     gz    /g z/ before a nucleus: target `x`, decided at the /g/ draw
//
//   REPO=… ALIGNED=… bun trace.ts fixed.jsonl OUT_DIR [variant]
// Writes OUT_DIR/trace-<source>.jsonl (one line per site) for the fixed roots and the dictionary respelled.
import { writeFileSync } from "node:fs";
import { aligned, createSeededRng, readFixed, soundsOfAligned, soundsOfSyllables, spellStream, show, fitted, type RootSound } from "./common.ts";
import { fslzkSite, gzSites, ksSite } from "./gaps.ts";
import { Counts, EDGE, explain, lettersOf, shippedProb, sampler, topSeen, widthOf, type Draw } from "./model.ts";
import { fallback } from "./common.ts";
const [fixedPath, outDir] = process.argv.slice(2);
const c = new Counts(fitted(aligned));
const p = shippedProb(c);
const sample = sampler(c, p, fallback);
const DOUBLE: Record<string, string> = { f: "ff", s: "ss", l: "ll", z: "zz", k: "ck" };

interface Site { kind: "dbl" | "kc" | "ks" | "gz"; at: number; target: (w: string) => boolean }
function sitesOf(sounds: RootSound[]): Site[] {
  const out: Site[] = [];
  const f = fslzkSite(sounds);
  if (f) {
    out.push({ kind: "dbl", at: sounds.length - 1, target: (w) => w === `${DOUBLE[f]} ${f}` });
    if (f === "k") out.push({ kind: "kc", at: sounds.length - 1, target: (w) => w === "c k" });
  }
  if (ksSite(sounds)) out.push({ kind: "ks", at: sounds.length - 2, target: (w) => lettersOf(w).includes("x") });
  for (const i of gzSites(sounds)) out.push({ kind: "gz", at: i, target: (w) => lettersOf(w).includes("x") });
  return out;
}
const r4 = (x: number) => +x.toPrecision(4);
function traceSite(id: string, sounds: RootSound[], draws: Draw[], site: Site) {
  const d = draws.find((x) => x.i === site.at);
  if (!d) return { id, kind: site.kind, covered: true };
  const spelled = draws.map((x) => lettersOf(x.w)).join("");
  const cands = d.options.map((w, k) => {
    const levels = explain(c, d.a, d.b, w);
    return { w, target: site.target(w), share: r4(d.weights[k]), A: r4(levels.at(-1)!.value), F: r4(d.finish[k]),
      levels: levels.map((l) => ({ level: l.level, key: l.key, seen: l.seen, c: l.c, total: l.total, types: l.types, value: r4(l.value) })),
      end: d.i + widthOf(w) === sounds.length ? explain(c, d.b, w, EDGE).map((l) => ({ level: l.level, seen: l.seen, c: l.c, total: l.total, types: l.types, value: r4(l.value) })) : undefined };
  });
  const top = topSeen(explain(c, d.a, d.b, d.options[0]));
  const pTarget = cands.filter((x) => x.target).reduce((s, x) => s + x.share, 0);
  // P(target) with A cut at each level (F unchanged): which level moves the outcome.
  const nLevels = cands[0].levels.length;
  const cut = Array.from({ length: nLevels }, (_, L) => {
    let t = 0, all = 0;
    for (const x of cands) { const v = x.levels[L].value * x.F; all += v; if (x.target) t += v; }
    return { level: cands[0].levels[L].level, pTarget: r4(t / all) };
  });
  // P(target) with F replaced by 1 (no knowledge of what follows).
  let t1 = 0, a1 = 0; for (const x of cands) { a1 += x.A; if (x.target) t1 += x.A; }
  return { id, kind: site.kind, sounds: show(sounds), spelled, drawn: d.w, chosenTarget: site.target(d.w), a: d.a, b: d.b,
    twoPairSeen: c.two.seen(d.a + "\t" + d.b), top, pTarget: r4(pTarget), pTargetNoFinish: r4(t1 / a1), cut, cands };
}
function run(source: string, items: Iterable<{ id: string; sounds: RootSound[]; rand: () => number }>) {
  const lines: string[] = [];
  for (const it of items) {
    const sites = sitesOf(it.sounds);
    if (!sites.length) continue;
    const draws = sample(it.sounds.map((x) => x.s), it.rand);
    for (const s of sites) lines.push(JSON.stringify(traceSite(it.id, it.sounds, draws, s)));
  }
  writeFileSync(`${outDir}/trace-${source}.jsonl`, lines.join("\n") + "\n");
  console.log(source, lines.length, "sites");
}
run("fixed", (function* () { for (const r of readFixed(fixedPath)) yield { id: String(r.seed), sounds: soundsOfSyllables(r.syl), rand: spellStream(r) }; })());
const ORDER = ["onset", "nucleus", "coda"];
run("dict", (function* () {
  let seed = 0;
  for (const r of aligned) {
    const sounds = [...soundsOfAligned(r)].sort((a, b) => a.syl - b.syl || ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot));
    for (let d = 0; d < 3; d++) { seed++; if (sitesOf(sounds).length) yield { id: `${r.spelling}#${d}`, sounds, rand: createSeededRng(seed) }; }
  }
})());
