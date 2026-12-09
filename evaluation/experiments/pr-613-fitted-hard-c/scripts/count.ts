// #604 W5 hard c: count the three faults (and the shapes the rule does not cover) in a collect.ts sample.
//   bun count.ts <collect.jsonl> [--side other|legacy] [--examples 5] [--json <out.json>]
// The detectors are the inventory's (`archive/issue-604-w5-rule-inventory`, scripts/analyze.ts):
// `hard-c:inside-root`, `hard-c:at-join` and `soft-c:before-a-o-u`, copied unchanged, plus a split of each
// by where it sits and by letter group, and counts for shapes outside the rule.
import { writeFileSync } from "node:fs";
import { type View, type Group, loadFixed, offsets, groupIs, suffixWritten } from "./views.ts";

const args = process.argv.slice(2);
const arg = (name: string, fallback?: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const FILE = args[0];
const SIDE = arg("side", "other")!;
const EXAMPLES = Number(arg("examples", "5"));
const JSON_OUT = arg("json");

const fixed = loadFixed(FILE);
const views: View[] = SIDE === "legacy" ? fixed.legacy : fixed.other;

function eachGroup(v: View, pred: (g: Group, i: number) => boolean, cb: (g: Group, i: number, next: string, nextInRoot: boolean) => void) {
  const off = offsets(v);
  v.groups.forEach((g, i) => {
    if (!pred(g, i)) return;
    const end = off[i] + g[0].length;
    const inRoot = end < v.root.length;
    cb(g, i, inRoot ? v.root[end] : "", inRoot);
  });
}
const cForK = (v: View, g: Group) => groupIs(v, g, "k") && /c$/.test(g[0]) && !/ck$/.test(g[0]);
const shown = (v: View) => (v.parts ? v.parts.join("·") : v.final);

/** `hard-c:inside-root`; returns the offending groups' letters, empty when none. */
function insideRoot(v: View): string[] {
  const out: string[] = []; const off = offsets(v);
  const limit = v.joinedRoot && v.root.startsWith(v.joinedRoot) ? v.joinedRoot.length : v.root.length;
  eachGroup(v, (g) => cForK(v, g), (g, i, next) => { if (off[i] + g[0].length < limit && "eiy".includes(next)) out.push(g[0]); });
  return out;
}
/** `hard-c:at-join`: null when the word has no suffix. */
function atJoin(v: View): boolean | null {
  if (!v.affixed || !v.suffix) return null;
  if ((v.steps ?? []).some((s) => s.startsWith("ity-velar")) || (v.soundOnly ?? []).length) return false;
  const last = v.groups.at(-1)!; const jr = v.joinedRoot ?? v.root; const sfx = suffixWritten(v);
  return v.sounds.at(-1)?.s === "k" && /c$/.test(jr) && /^[eiy]/.test(sfx) && groupIs(v, last, "k");
}
/** `soft-c:before-a-o-u`; returns where each hit sits ("root" or "join") and its letters. */
function softC(v: View): string[] {
  const out: string[] = []; const sfx = suffixWritten(v); const off = offsets(v); const jr = v.joinedRoot ?? v.root;
  v.groups.forEach((g, i) => {
    if (!groupIs(v, g, "s") || !/^s?c$/.test(g[0])) return;
    const end = off[i] + g[0].length;
    const next = end < jr.length ? jr[end] : (end === jr.length ? sfx[0] : undefined);
    if (next && "aou".includes(next)) out.push(`${end < jr.length ? "root" : "join"}:${g[0]}`);
  });
  return out;
}
/** Shapes outside the rule: a two-sound group ending in c for /… k/ before e, i or y inside the root (`sc` for /s k/). */
function twoSoundC(v: View): string[] {
  const out: string[] = []; const off = offsets(v);
  v.groups.forEach((g, i) => {
    if (g[1].length !== 2 || !/c$/.test(g[0]) || v.sounds[g[1][1]]?.s !== "k") return;
    const end = off[i] + g[0].length;
    if (end < v.root.length && "eiy".includes(v.root[end])) out.push(g[0]);
  });
  return out;
}
/** Soft g (`g` for /dʒ/ or /ʒ/) before a, o or u inside the root (#504; out of scope). */
function softG(v: View): boolean {
  let bad = false;
  eachGroup(v, (g) => (groupIs(v, g, "dʒ") || groupIs(v, g, "ʒ")) && g[0] === "g", (_g, _i, next, inRoot) => { if (inRoot && "aou".includes(next)) bad = true; });
  return bad;
}
/** A bare root (no suffix) whose last group is `c` for /k/ (out of scope: root-final c). */
const bareFinalC = (v: View) => !v.affixed && v.groups.length > 0 && v.groups.at(-1)![0] === "c" && groupIs(v, v.groups.at(-1)!, "k");

const tally: Record<string, number> = {};
const examples: Record<string, string[]> = {};
const bump = (key: string, v: View) => {
  tally[key] = (tally[key] ?? 0) + 1;
  (examples[key] ??= []).length < EXAMPLES && examples[key].push(`${v.id} ${shown(v)}`);
};
let suffixed = 0;
for (const v of views) {
  const inside = insideRoot(v);
  if (inside.length) { bump("hard-c:inside-root", v); for (const l of new Set(inside)) bump(`hard-c:inside-root:group=${l}`, v); }
  const join = atJoin(v);
  if (join !== null) { suffixed++; if (join) bump("hard-c:at-join", v); }
  const soft = softC(v);
  if (soft.length) { bump("soft-c:before-a-o-u", v); for (const s of new Set(soft)) bump(`soft-c:before-a-o-u:${s}`, v); }
  for (const l of new Set(twoSoundC(v))) bump(`outside-rule:two-sound-${l}-before-eiy`, v);
  if (softG(v)) bump("out-of-scope:soft-g-before-a-o-u", v);
  if (bareFinalC(v)) bump("out-of-scope:bare-root-final-c", v);
}
console.log(`${FILE.split("/").at(-1)} (${SIDE}): ${views.length} words, ${suffixed} with a suffix`);
for (const key of Object.keys(tally).sort()) console.log(`  ${key}: ${tally[key]}   e.g. ${examples[key].join(", ")}`);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify({ words: views.length, suffixed, tally, examples }, null, 2) + "\n");
