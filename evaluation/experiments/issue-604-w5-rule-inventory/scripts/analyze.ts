// W5 rule inventory (#604): one measure per legacy spelling rule, on three sources.
//   REPO=<checkout> bun analyze.ts --fixed <collect.jsonl> --dict <aligned.jsonl> --out <dir>
// `--dict` is optional; without it the dictionary column is empty.
// Writes <dir>/measures.md (tables and five examples per nonzero count) and <dir>/measures.json.
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import {
  type View, type Group, loadFixed, loadDict, offsets, groupAt, groupIs, soundsOfGroup, sylOf, syllableLetters,
  lastSyl, sylSounds, suffixWritten, prefixWritten, describe, isVowelSound, LONG, SHORT, CHECKED,
} from "./views.ts";

const R = process.env.REPO;
if (!R) throw new Error("Set REPO to a checkout of unglish/word-generator.");
const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const FIXED = arg("fixed")!, DICT = arg("dict"), OUT = arg("out")!;
mkdirSync(OUT, { recursive: true });
const { englishConfig } = await import(`${R}/src/index.ts`);

const fixed = loadFixed(FIXED);
const dict = DICT && existsSync(DICT) ? loadDict(DICT) : [];
const SOURCES: Array<[string, View[]]> = [["legacy", fixed.legacy], ["trigram", fixed.other], ["dictionary", dict]];

type Result = { n: number; hits: number } | null;
interface Detector {
  id: string; family: string; rules: string[]; what: string;
  unit: "words" | "positions"; dict: boolean; fn: (v: View) => Result;
  scope?: string;
}
const detectors: Detector[] = [];
const add = (d: Partial<Detector> & Pick<Detector, "id" | "family" | "rules" | "what" | "fn">) =>
  detectors.push({ unit: "words", dict: true, ...d } as Detector);

const VL = /[aeiouy]/;
const isV = (c: string | undefined) => !!c && "aeiouy".includes(c);
const isC = (c: string | undefined) => !!c && /[a-z]/.test(c) && !"aeiouy".includes(c);
const word = (v: View) => v.final.toLowerCase();
const hit = (b: boolean): Result => ({ n: 1, hits: b ? 1 : 0 });

// ---------------------------------------------------------------------------
// 1. Spelling rules: the rule's own pattern, applied where the rule looks
// ---------------------------------------------------------------------------
function roleOk(v: View, rule: any, m: RegExpExecArray, base: number): boolean {
  if (!rule.letterRoles) return true;
  for (const role of rule.letterRoles) {
    const span = (m as any).indices?.[role.group];
    if (!span) continue;
    for (let at = span[0]; at < span[1]; at++) {
      const gi = groupAt(v, base + at);
      if (gi < 0) return false;
      const ss = soundsOfGroup(v, v.groups[gi]);
      if (!ss.some((s) => s.slot === role.segment)) return false;
      if (role.sounds && !ss.some((s) => role.sounds.includes(s.s))) return false;
    }
  }
  return true;
}
for (const rule of englishConfig.spellingRules ?? []) {
  const scope = rule.scope ?? "both";
  const re = new RegExp(rule.pattern, "d");
  add({
    id: `rule:${rule.name}`, family: "Spelling rules", rules: [rule.name], scope,
    what: `The rule's pattern \`${rule.pattern}\` (${scope} scope${rule.letterRoles ? ", with its letter roles" : ""}) in the root as written. For legacy: what is left after every stage.`,
    fn: (v) => {
      let found = false;
      if (scope !== "word") {
        const parts = syllableLetters(v);
        let base = 0;
        parts.forEach((p, syl) => {
          const m = re.exec(p);
          const nextStartsVowel = sylSounds(v, syl + 1)[0]?.slot === "nucleus";
          if (m && roleOk(v, rule, m, base) && !(rule.skipBeforeVowel && nextStartsVowel)) found = true;
          base += p.length;
        });
      }
      if (scope !== "syllable" && !found) { const m = re.exec(v.root); if (m && !rule.letterRoles) found = true; }
      return hit(found);
    },
  });
}

/** Adjacent sounds a then b anywhere in the root: how the letters for the pair are written. */
function pairSites(v: View, a: string, b: string, cb: (letters: string, at: number) => void) {
  for (let i = 0; i + 1 < v.sounds.length; i++) {
    if (v.sounds[i].s !== a || v.sounds[i + 1].s !== b) continue;
    const gs = v.groups.filter((g) => g[1].includes(i) || g[1].includes(i + 1));
    cb(gs.map((g) => g[0]).join(""), i);
  }
}
add({ id: "kw:qu-share", family: "Spelling rules", rules: ["cw-to-qu", "cw-before-u-to-kw", "#486 slip 2"], unit: "positions",
  what: "Adjacent /k w/ in the root: share whose letters start with `qu` (`quack`), against `kw`, `cw`, `cqu`, `ckw`…",
  fn: (v) => { let n = 0, h = 0; pairSites(v, "k", "w", (l) => { n++; if (/^c?qu/.test(l)) h++; }); return n ? { n, hits: h } : null; } });
add({ id: "kw:kw-letters", family: "Spelling rules", rules: ["cw-before-u-to-kw", "#486 slip 2"], unit: "positions",
  what: "Adjacent /k w/ written with the letters `kw` or `cw`.",
  fn: (v) => { let n = 0, h = 0; pairSites(v, "k", "w", (l) => { n++; if (/^(kw|cw|ckw)/.test(l)) h++; }); return n ? { n, hits: h } : null; } });
add({ id: "ks:x-share-root-final", family: "Spelling rules", rules: ["ks-to-x", "cx-to-x", "hardLetter:hard-c (rootFinal tails)", "#510"], unit: "positions",
  what: "Root ends in coda /k s/: share written `x` (`box`), against `ks`, `cks`, `cs`.",
  fn: (v) => { const k = v.sounds.length - 2; if (k < 0 || v.sounds[k].s !== "k" || v.sounds[k + 1].s !== "s" || v.sounds[k].slot !== "coda") return null; return hit(/x(e)?$/.test(v.root)); } });
add({ id: "ks:x-share-medial", family: "Spelling rules", rules: ["ks-to-x", "cst-to-xt"], unit: "positions",
  what: "Adjacent /k s/ not at the root's end: share written with an `x`.",
  fn: (v) => { let n = 0, h = 0; pairSites(v, "k", "s", (l, at) => { if (at + 2 >= v.sounds.length) return; n++; if (/x/.test(l)) h++; }); return n ? { n, hits: h } : null; } });
add({ id: "gz:x-share", family: "Spelling rules", rules: ["gz-to-x"], unit: "positions",
  what: "Adjacent /g z/ before a vowel: share written with an `x` (`exam`).",
  fn: (v) => { let n = 0, h = 0; pairSites(v, "g", "z", (l, at) => { if (v.sounds[at + 2]?.slot !== "nucleus") return; n++; if (/x/.test(l)) h++; }); return n ? { n, hits: h } : null; } });
add({ id: "ng:ink-share", family: "Spelling rules", rules: ["ngk-to-nk", "ngx-to-nks", "nc-to-nk"], unit: "positions",
  what: "Adjacent /ŋ k/: share written `nk` or `nc` (`think`, `uncle`), against `ngk`, `ngc`.",
  fn: (v) => { let n = 0, h = 0; pairSites(v, "ŋ", "k", (l) => { n++; if (/^n[kcq]/.test(l) && !/^ng/.test(l)) h++; }); return n ? { n, hits: h } : null; } });

// ---------------------------------------------------------------------------
// 2. Silent e
// ---------------------------------------------------------------------------
/** Root-final syllable with one long vowel and exactly one coda consonant sound, not the root's only syllable of a vowel-final root. */
function finalLongClosed(v: View): boolean {
  const ss = sylSounds(v, lastSyl(v));
  const nuc = ss.filter((s) => s.slot === "nucleus"), coda = ss.filter((s) => s.slot === "coda");
  return nuc.length === 1 && LONG.has(nuc[0].s) && coda.length === 1;
}
const SPLIT = /(^|[^aeiouy])[aeiouy][^aeiouy]{1,3}e$/;
add({ id: "silent-e:split-share", family: "Silent e", rules: ["silentE:swap", "silentE:marker", "magic-e", "magic-e-ie-ue", "oa-to-split", "ae-before-e-coda", "ie-ue-before-e-coda"],
  unit: "positions", what: "Root-final syllable with a long vowel /eɪ aɪ i: əʊ u/ and one coda consonant: share whose root ends in the split shape (one vowel letter, consonant letters, final e: `make`, `time`).",
  fn: (v) => finalLongClosed(v) ? hit(SPLIT.test(v.root)) : null });
add({ id: "silent-e:closed-e-digraph", family: "Silent e", rules: ["magic-e", "magic-e-ie-ue", "ae-unsplit-to-ai"],
  unit: "positions", what: "Same syllables: share whose vowel is an e-digraph left before the coda (`tiem`, `baek`, `toek`), the shape magic-e splits.",
  fn: (v) => finalLongClosed(v) ? hit(/(ae|ie|ue|oe|ye)[^aeiouy]+$/.test(v.root)) : null });
add({ id: "silent-e:after-cluster-long", family: "Silent e", rules: ["silentE codaLimit"],
  unit: "positions", what: "Root-final syllable with a long vowel and two or more coda sounds: share written as a split across the cluster (one vowel letter, two or more consonant letters, final e: `snunde`).",
  fn: (v) => { const ss = sylSounds(v, lastSyl(v)); const nuc = ss.filter((s) => s.slot === "nucleus"), coda = ss.filter((s) => s.slot === "coda");
    return nuc.length === 1 && LONG.has(nuc[0].s) && coda.length >= 2 ? hit(/(^|[^aeiouy])[aeiouy][^aeiouy]{2,}e$/.test(v.root)) : null; } });
add({ id: "silent-e:final-v", family: "Silent e", rules: ["silentE:append (v)", "no-final-v"],
  what: "Root ends in the letter v.", fn: (v) => hit(/v$/.test(v.root)) });
add({ id: "silent-e:final-j", family: "Silent e", rules: ["no-final-j"],
  what: "Root ends in the letter j.", fn: (v) => hit(/j$/.test(v.root)) });
add({ id: "silent-e:hard-g-e", family: "Silent e", rules: ["silentE:marker", "#535"],
  what: "Root's last sound is /g/ and the root ends in `ge` (`smoge`), which reads /dʒ/.",
  fn: (v) => hit(v.sounds.at(-1)?.s === "g" && /ge$/.test(v.root)) });

// ---------------------------------------------------------------------------
// 3. Hard letters and letter contexts
// ---------------------------------------------------------------------------
/** Each group spelling one sound in a set, with the letter after it in the root (or the suffix). */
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
add({ id: "hard-c:inside-root", family: "Hard letters and letter contexts", rules: ["hardLetter:hard-c (soft-letter)", "ae-hard-c-to-k", "ie-ue-hard-c-to-k"],
  what: "Inside the root, a letter group ending in c (not ck) spells /k/ and the next letter is e, i or y (`farcew`). Letters the join drops do not count.",
  fn: (v) => { let n = 0; const off = offsets(v); const limit = v.joinedRoot && v.root.startsWith(v.joinedRoot) ? v.joinedRoot.length : v.root.length;
    eachGroup(v, (g) => cForK(v, g), (g, i, next) => { if (off[i] + g[0].length < limit && "eiy".includes(next)) n++; }); return hit(n > 0); } });
add({ id: "hard-c:at-join", family: "Hard letters and letter contexts", rules: ["hardLetter:hard-c (sees the suffix)", "hard-c-to-ck", "unstressed-ic-to-ick"], dict: false,
  what: "After the join, the root ends in a c that spells /k/ and the suffix starts with e, i or y (`miereaced`). `-ity` roots whose /k/ becomes /s/ are left out.",
  fn: (v) => { if (!v.affixed || !v.suffix) return null; if ((v.steps ?? []).some((s) => s.startsWith("ity-velar")) || (v.soundOnly ?? []).length) return { n: 1, hits: 0 };
    const last = v.groups.at(-1)!; const jr = v.joinedRoot ?? v.root; const sfx = suffixWritten(v);
    return hit(v.sounds.at(-1)?.s === "k" && /c$/.test(jr) && /^[eiy]/.test(sfx) && groupIs(v, last, "k")); } });
const BEFORE_K = new Set(["ɪ", "ɛ", "æ", "ʌ", "ɑ", "ɔ", "ʊ", "ə"]); // shortVowelsBeforeK
add({ id: "hard-c:root-final-c", family: "Hard letters and letter contexts", rules: ["hardLetter:hard-c (rootFinal)"],
  what: "The rule's own test: the root ends in c, cs or cse where the c spells /k/; not -ic/-ac (single i or a for a short vowel or /ə/ before it), and not before a suffix starting t, a, o or u (`molstisc`, `bac`).",
  fn: (v) => { const n = v.groups.length; let gi = -1;
    for (let i = n - 1; i >= Math.max(0, n - 2); i--) if (cForK(v, v.groups[i]) && v.groups[i][0] === "c") { const rest = v.groups.slice(i + 1).map((g) => g[0]).join(""); if (["", "s", "se"].includes(rest)) gi = i; }
    if (gi < 0) return hit(false);
    const rest = v.groups.slice(gi + 1).map((g) => g[0]).join(""); const sfx = suffixWritten(v);
    if (rest === "" && /^[taou]/.test(sfx)) return hit(false);
    const prev = v.groups[gi - 1]; const ic = !!prev && /^[ia]$/.test(prev[0]) && BEFORE_K.has(v.sounds[prev[1][0]]?.s ?? "");
    return hit(!ic); } });
add({ id: "hard-c:ck-not-after-short", family: "Hard letters and letter contexts", rules: ["hardLetter:hard-c (onlyAfterShortVowel)"],
  what: "A `ck` group for /k/ that does not follow a single short-vowel letter (`yarck`, `eack`).",
  fn: (v) => { let bad = false; v.groups.forEach((g, i) => { if (g[0] !== "ck" || !groupIs(v, g, "k")) return; const p = v.groups[i - 1];
    const ok = p && p[0].length === 1 && isV(p[0]) && p[1].length === 1 && SHORT.has(v.sounds[p[1][0]].s) || (p && p[1].length === 1 && v.sounds[p[1][0]].s === "ə" && p[0].length === 1);
    if (!ok) bad = true; }); return hit(bad); } });
add({ id: "soft-c:before-a-o-u", family: "Hard letters and letter contexts", rules: ["letterContext:soft-c", "drop-silent-e (ce before -able)"],
  what: "A `c` or `sc` group for /s/ followed by a, o or u, in the root or by the suffix's first letter (`canc·able`).",
  fn: (v) => { let bad = false; const sfx = suffixWritten(v); const off = offsets(v); const jr = v.joinedRoot ?? v.root;
    v.groups.forEach((g, i) => { if (!groupIs(v, g, "s") || !/^s?c$/.test(g[0])) return; const end = off[i] + g[0].length;
      const next = end < jr.length ? jr[end] : (end === jr.length ? sfx[0] : undefined); if (next && "aou".includes(next)) bad = true; }); return hit(bad); } });
add({ id: "hard-c-onset:k-before-ei-er", family: "Hard letters and letter contexts", rules: ["letterContext:hard-c-onset"],
  unit: "positions", what: "Onset /k/ before /eɪ/ or /ɚ/ whose vowel is written with a, o or u: share spelled `k` rather than `c` (`kader` against `cader`).",
  fn: (v) => { let n = 0, h = 0; v.groups.forEach((g, i) => { if (!groupIs(v, g, "k") || v.sounds[g[1][0]].slot !== "onset") return; const nx = v.groups[i + 1];
    if (!nx || !nx[1].length) return; const ns = v.sounds[nx[1][0]]; if (!["eɪ", "ɚ"].includes(ns.s) || !/^[aou]/.test(nx[0])) return; if (!/^[ck]$/.test(g[0])) return; n++; if (g[0] === "k") h++; });
    return n ? { n, hits: h } : null; } });
add({ id: "hard-g:g-before-e-i-y", family: "Hard letters and letter contexts", rules: ["orthographicRepair:hard-g-silent-u"],
  what: "A `g` group for /g/ followed by e, i or y inside the root (`gerk` for /gɚk/). English has these (`get`, `give`).",
  fn: (v) => { let bad = false; eachGroup(v, (g) => groupIs(v, g, "g") && g[0] === "g", (_g, _i, next, inRoot) => { if (inRoot && "eiy".includes(next)) bad = true; }); return hit(bad); } });
add({ id: "hard-g:u-after-ng", family: "Hard letters and letter contexts", rules: ["orthographicRepair:hard-g-silent-u", "#550"],
  what: "A `u` that spells no sound right after an `ng` group for /ŋ/ (`hanguive`).",
  fn: (v) => { let bad = false; const off = offsets(v); v.groups.forEach((g, i) => { if (!/ng$/.test(g[0]) || !groupIs(v, g, "ŋ")) return; const at = off[i] + g[0].length;
    if (v.root[at] !== "u") return; const gi = groupAt(v, at); const ss = soundsOfGroup(v, v.groups[gi]); if (!ss.some((s) => ["ʌ", "u", "ʊ", "ə", "w", "ɚ"].includes(s.s)) || gi === i) bad = true; }); return hit(bad); } });
add({ id: "soft-g:before-a-o-u", family: "Hard letters and letter contexts", rules: ["(none today)", "#504"],
  what: "A `g` group for /dʒ/ or /ʒ/ followed by a, o or u in the root (`gack` for /dʒæk/).",
  fn: (v) => { let bad = false; eachGroup(v, (g) => (groupIs(v, g, "dʒ") || groupIs(v, g, "ʒ")) && g[0] === "g", (_g, _i, next, inRoot) => { if (inRoot && "aou".includes(next)) bad = true; }); return hit(bad); } });

// ---------------------------------------------------------------------------
// 4. Doubling
// ---------------------------------------------------------------------------
const DOUBLE_FORMS: Record<string, string[]> = { f: ["ff"], s: ["ss"], l: ["ll"], z: ["zz"], k: ["ck"] };
add({ id: "doubling:final-fslzk", family: "Doubling", rules: ["selection doubling (finalDoublingOnly)", "hardLetter:hard-c (ck)"],
  unit: "positions", what: "One-syllable root, short vowel /æ ɛ ɪ ʌ ʊ ɑ ɔ/, one coda sound /f s l z k/: share written doubled (`ff ss ll zz ck`: `staff`, `kiss`, `bell`, `back`).",
  fn: (v) => { if (lastSyl(v) !== 0) return null; const nuc = v.sounds.filter((s) => s.slot === "nucleus"), coda = v.sounds.filter((s) => s.slot === "coda");
    if (nuc.length !== 1 || !SHORT.has(nuc[0].s) || coda.length !== 1 || !DOUBLE_FORMS[coda[0].s]) return null; const last = v.groups.at(-1)!;
    if (!groupIs(v, last, coda[0].s)) return null; return hit(DOUBLE_FORMS[coda[0].s].includes(last[0])); } });
/** Root-internal: a stressed open syllable with /æ ɛ ɪ ʌ/ written with one vowel letter, then a single onset consonant, then a vowel. */
function medialSites(v: View, consonants: string[], cb: (g: Group, i: number) => void) {
  v.groups.forEach((g, i) => {
    if (g[1].length !== 1) return; const s = v.sounds[g[1][0]];
    if (s.slot !== "onset" || s.syl === 0 || !consonants.includes(s.s)) return;
    const syl = s.syl; const left = sylSounds(v, syl - 1); const right = sylSounds(v, syl);
    if (left.some((x) => x.slot === "coda") || right.filter((x) => x.slot === "onset").length !== 1) return;
    const nuc = left.filter((x) => x.slot === "nucleus"); if (nuc.length !== 1 || !CHECKED.has(nuc[0].s) || nuc[0].stress === "unstressed") return;
    const p = v.groups[i - 1]; if (!p || p[0].length !== 1 || !isV(p[0]) || p[1].length !== 1 || v.sounds[p[1][0]].slot !== "nucleus") return;
    if (!right.some((x) => x.slot === "nucleus")) return;
    cb(g, i);
  });
}
add({ id: "doubling:medial-onset", family: "Doubling", rules: ["selection doubling", "medialOnsetDoubling", "#517"],
  unit: "positions", what: "Inside the root, after a stressed open syllable with /æ ɛ ɪ ʌ/ written with one vowel letter, a single onset /b d f g l m n p s t/: share doubled (`letter`, `happy`).",
  fn: (v) => { let n = 0, h = 0; medialSites(v, ["b", "d", "f", "g", "l", "m", "n", "p", "s", "t"], (g) => { n++; if (g[0].length === 2 && g[0][0] === g[0][1]) h++; }); return n ? { n, hits: h } : null; } });
add({ id: "doubling:medial-closure", family: "Doubling", rules: ["medialClosureSpelling"],
  unit: "positions", what: "Same sites with /k tʃ dʒ/: share written `ck`, `tch` or `dg(e)` (`jacket`, `kitchen`, `budget`).",
  fn: (v) => { let n = 0, h = 0; medialSites(v, ["k", "tʃ", "dʒ"], (g) => { n++; if (/^(ck|tch|dge?)$/.test(g[0])) h++; }); return n ? { n, hits: h } : null; } });
add({ id: "doubling:after-vowel-group", family: "Doubling", rules: ["doubling: neverDoubleAfter ea, nucleus-ends-consonant-letter"],
  what: "A doubled consonant group (`tt`, `ss`, `ck`, …) right after a vowel group of two or more letters (`headd`, `fairr`, `burrn`).",
  fn: (v) => { let bad = false; v.groups.forEach((g, i) => { if (!(g[0].length === 2 && g[0][0] === g[0][1] && isC(g[0][0])) && g[0] !== "ck") return; const p = v.groups[i - 1];
    if (p && p[1].length === 1 && isVowelSound(v.sounds[p[1][0]].s) && p[0].length >= 2) bad = true; }); return hit(bad); } });
add({ id: "doubling:two-or-more", family: "Doubling", rules: ["doubling maxPerWord 1"],
  what: "Root has two or more doubled consonant groups (`ll`, `ss`, `ck`, `tt`, …): `committee`.",
  fn: (v) => hit(v.groups.filter((g) => (g[0].length === 2 && g[0][0] === g[0][1] && isC(g[0][0])) || /^(ck|tch|dge)$/.test(g[0])).length >= 2) });
add({ id: "doubling:final-bdg", family: "Doubling", rules: ["doubling neverDoubleFinal b d g"],
  what: "Root ends in `bb`, `dd` or `gg`.", fn: (v) => hit(/(bb|dd|gg)$/.test(v.root)) });
add({ id: "doubling:before-consonant", family: "Doubling", rules: ["doubling coda-before-consonant guard"],
  what: "A doubled consonant letter pair followed by another consonant letter inside the root (`nnt`, `lld`).",
  fn: (v) => hit(/([b-df-hj-np-tv-z])\1[b-df-hj-np-tv-z]/.test(v.root.slice(0, -1))) });

// ---------------------------------------------------------------------------
// 5. Spelling budgets (letter caps)
// ---------------------------------------------------------------------------
const wfc = englishConfig.writtenFormConstraints;
add({ id: "budget:vowel-run-root", family: "Spelling budgets", rules: [`maxVowelLetters ${wfc.maxVowelLetters}`, "spellingBudget:respell"],
  what: `Three or more vowel letters in a row in the root (a e i o u; y not counted).`, fn: (v) => hit(/[aeiou]{3}/.test(v.root)) });
add({ id: "budget:consonant-run-root", family: "Spelling budgets", rules: [`maxConsonantLetters ${wfc.maxConsonantLetters}`, `maxConsonantGraphemes ${wfc.maxConsonantGraphemes}`, "spellingBudget:respell"],
  what: `Five or more consonant letters in a row in the root.`, fn: (v) => hit(/[b-df-hj-np-tv-z]{5}/.test(v.root)) });
add({ id: "budget:final-consonants-root", family: "Spelling budgets", rules: [`maxFinalConsonantLetters ${wfc.maxFinalConsonantLetters}`],
  what: `Four or more consonant letters at the end of the root.`, fn: (v) => hit(/[b-df-hj-np-tv-z]{4}$/.test(v.root)) });
add({ id: "budget:vowel-run-word", family: "Spelling budgets", rules: ["(join) no rule"], dict: false,
  what: "Three or more vowel letters in a row in the finished word.", fn: (v) => hit(/[aeiou]{3}/.test(word(v))) });
add({ id: "budget:consonant-run-word", family: "Spelling budgets", rules: ["consonant-letter cap at the join"], dict: false,
  what: "Five or more consonant letters in a row in the finished word.", fn: (v) => hit(/[b-df-hj-np-tv-z]{5}/.test(word(v))) });

// ---------------------------------------------------------------------------
// 6. Junction and letter repairs inside the root
// ---------------------------------------------------------------------------
add({ id: "junction:lost-sound", family: "Junction and letter repairs", rules: ["deduplicateSyllableJoin", "deduplicateAdjacentLetters", "iw-to-w", "uw-to-w", "iy-to-y"], dict: false,
  what: "A root sound left with no letters of its own (a deleted vowel or consonant).", fn: (v) => hit((v.lost ?? []).length > 0) });
add({ id: "junction:same-letter-two-sounds", family: "Junction and letter repairs", rules: ["deduplicateSyllableJoin", "deduplicateAdjacentLetters"],
  what: "Two adjacent letter groups for different sounds where the first ends with the letter the second starts with (`c·c` /k s/ as in `accent`, `e·e`).",
  fn: (v) => { let bad = false; v.groups.forEach((g, i) => { const n = v.groups[i + 1]; if (!n || !g[0] || !n[0]) return; if (g[0].at(-1) === n[0][0] && g[1].join() !== n[1].join()) bad = true; }); return hit(bad); } });
add({ id: "junction:tripled-letter", family: "Junction and letter repairs", rules: ["deduplicateSyllableJoin", "deduplicateAdjacentLetters"],
  what: "The same letter three times in a row in the root (`birgeeer`).", fn: (v) => hit(/(.)\1\1/.test(v.root)) });
add({ id: "junction:false-digraph-h", family: "Junction and letter repairs", rules: ["(none today)", "#514"],
  what: "A consonant group ending in s, c, t, p or g, then an `h` group for /h/: the pair reads as `sh`, `ch`, `th`, `ph`, `gh` (`wosheek` /wɑz.hi:k/).",
  fn: (v) => { let bad = false; v.groups.forEach((g, i) => { const n = v.groups[i + 1]; if (n && n[0] === "h" && groupIs(v, n, "h") && /[sctpg]$/.test(g[0]) && g[1].length && !isVowelSound(v.sounds[g[1].at(-1)!].s)) bad = true; }); return hit(bad); } });

// ---------------------------------------------------------------------------
// 7. Joins (run for both writers)
// ---------------------------------------------------------------------------
const steps = (v: View) => v.steps ?? [];
const fired = (name: string) => (v: View): Result => (v.affixed ? hit(steps(v).includes(name)) : null);
for (const name of ["y-to-i", "suffix-spelled-es", "drop-silent-e:final-e", "drop-silent-e:closed", "double-consonant", "double-voiceless-s", "voiced-s-to-zz", "hard-c-to-ck", "unstressed-ic-to-ick", "collapse-triple-letter", "ity-velar-softening", "ity-diphthong-flattening", "budget-exceeded-cap-skipped", "consonant-letter-cap"])
  add({ id: `join-fires:${name}`, family: "Joins", rules: [name], dict: false, what: `Affixed words where \`${name}\` fired after the writer.`, fn: fired(name) });
const lastGroup = (v: View) => v.groups.at(-1)!;
add({ id: "join:e-dropped-from-vowel", family: "Joins", rules: ["drop-silent-e:final-e"], dict: false,
  what: "The join's drop-e took an e that is part of a vowel's letters (`nakee`+`ed` → `naked`, `sishue`+`ing` → `sishuing`). Groups ending in `re` (`ure`, `ere` for /ɚ/) are left to the next row or left out, since `cured` is English.",
  fn: (v) => { if (!v.affixed) return null; if (!steps(v).some((s) => s.startsWith("drop-silent-e"))) return hit(false); const g = lastGroup(v);
    const vowel = g[1].length === 1 && isVowelSound(v.sounds[g[1][0]].s); return hit(vowel && /e$/.test(g[0]) && !/re$/.test(g[0])); } });
add({ id: "join:e-dropped-from-re", family: "Joins", rules: ["drop-silent-e:final-e", "#549"], dict: false,
  what: "The join's drop-e took the e of an `re` group for /ɚ/ after a consonant letter (`mabre`+`ing` → `mabring`).",
  fn: (v) => { if (!v.affixed) return null; const g = lastGroup(v); return hit(steps(v).some((s) => s.startsWith("drop-silent-e")) && g[0] === "re" && /[b-df-hj-np-tv-z]re$/.test(v.root) && soundsOfGroup(v, g).some((s) => s.s === "ɚ")); } });
add({ id: "join:soft-ge-before-a-o-u", family: "Joins", rules: ["drop-silent-e:final-e", "#545", "#504"], dict: false,
  what: "The join's drop-e took the e of a `ge`/`dge` group for /dʒ/ (or `ce` for /s/) before a, o or u (`sige`+`al` → `sigal`).",
  fn: (v) => { if (!v.affixed) return null; const g = lastGroup(v); const sfx = suffixWritten(v);
    return hit(steps(v).some((s) => s.startsWith("drop-silent-e")) && /[gc]e$/.test(g[0]) && (groupIs(v, g, "dʒ") || groupIs(v, g, "s")) && /^[aou]/.test(sfx)); } });
add({ id: "join:silent-e-kept", family: "Joins", rules: ["drop-silent-e:closed"], dict: false,
  what: "A consonant group ending in a silent e kept before a vowel suffix (`bake`+`ing` left as `bakeing`).",
  fn: (v) => { if (!v.affixed) return null; const sfx = suffixWritten(v); if (!/^[aeiou]/.test(sfx)) return hit(false); const g = lastGroup(v); const jr = v.joinedRoot ?? v.root;
    return hit(jr === v.root && /[b-df-hj-np-tv-z]e$/.test(jr) && g[1].length >= 1 && !isVowelSound(v.sounds[g[1].at(-1)!].s) && /e$/.test(g[0]) && !/[gc]e$/.test(jr)); } });
add({ id: "join:y-left-before-suffix", family: "Joins", rules: ["y-to-i", "silentE:swap (ye)"], dict: false,
  what: "Root still ends in consonant + y before a suffix that does not start with i (`gry`+`ed`).",
  fn: (v) => (v.affixed && v.suffix ? hit(/[^aeiou]y$/.test(v.joinedRoot ?? v.root) && !/^i/.test(suffixWritten(v))) : null) });
add({ id: "join:ii", family: "Joins", rules: ["y-to-i", "no-final-i"], dict: false,
  what: "Root ends in i and the suffix starts with i (`thrai`+`ing`).",
  fn: (v) => (v.affixed && v.suffix ? hit(/i$/.test(v.joinedRoot ?? v.root) && /^i/.test(suffixWritten(v))) : null) });
add({ id: "join:doubled-vowel-group-letter", family: "Joins", rules: ["double-consonant", "double-voiceless-s", "voiced-s-to-zz"], dict: false,
  what: "A join doubling copied the last letter of a vowel group (`wer`+`ing` → `werring`; `ir`, `ur`, `or` for /ɚ/). English does this after stressed /ɚ/ (`stirring`).",
  fn: (v) => { if (!v.affixed) return null; if (!steps(v).some((s) => /double|zz/.test(s))) return hit(false); const g = lastGroup(v); return hit(g[1].length === 1 && isVowelSound(v.sounds[g[1][0]].s)); } });
add({ id: "join:doubled-after-group", family: "Joins", rules: ["double-consonant"], dict: false,
  what: "A join doubling after a vowel written with two or more letters, or inside a consonant group of two or more letters (`colon`+`ed` → `colonned` with `olo`=/ɚ/; `ffe`).",
  fn: (v) => { if (!v.affixed) return null; if (!steps(v).some((s) => /double|zz/.test(s))) return hit(false); const g = lastGroup(v), p = v.groups.at(-2);
    return hit(g[0].length > 1 && !isVowelSound(v.sounds[g[1][0]].s) || (!!p && p[0].length > 1 && p[1].length === 1 && isVowelSound(v.sounds[p[1][0]].s))); } });
add({ id: "join:tripled-letter", family: "Joins", rules: ["collapse-triple-letter"], dict: false,
  what: "The same letter three times in a row in the finished word.", fn: (v) => (v.affixed ? hit(/(.)\1\1/.test(word(v))) : null) });
add({ id: "join:ity-letters-kept", family: "Joins", rules: ["ity-velar-softening", "ity-diphthong-flattening"], dict: false,
  what: "An `-ity` rule changed the root's sound but found no letters to change.", fn: (v) => (v.affixed && v.suffix === "ity" ? hit((v.soundOnly ?? []).length > 0) : null) });
add({ id: "join:three-vowels", family: "Joins", rules: ["(none)"], dict: false,
  what: "Three or more vowel letters across the root–suffix join (`spau`+`ed`, `ritia`+`ing`).",
  fn: (v) => { if (!v.affixed || !v.suffix) return null; const jr = v.joinedRoot ?? v.root; const t = (/[aeiou]+$/.exec(jr)?.[0] ?? "") + (/^[aeiou]+/.exec(suffixWritten(v))?.[0] ?? ""); return hit(t.length >= 3 && /[aeiou]$/.test(jr) && /^[aeiou]/.test(suffixWritten(v))); } });

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------
interface Cell { words: number; qualifying: number; n: number; hits: number; hitWords: number; examples: string[] }
const results: Record<string, Record<string, Cell>> = {};
for (const d of detectors) {
  results[d.id] = {};
  for (const [name, views] of SOURCES) {
    if (name === "dictionary" && (!d.dict || !views.length)) continue;
    const c: Cell = { words: views.length, qualifying: 0, n: 0, hits: 0, hitWords: 0, examples: [] };
    for (const v of views) {
      let r: Result;
      try { r = d.fn(v); } catch (e) { throw new Error(`${d.id} on ${v.source} ${v.id}: ${(e as Error).message}`); }
      if (!r) continue;
      c.qualifying++; c.n += r.n; c.hits += r.hits;
      if (r.hits > 0) { c.hitWords++; if (c.examples.length < 5) c.examples.push(describe(v)); }
    }
    results[d.id][name] = c;
  }
}
// Legacy fire counts per rule name, from the trace (words with at least one firing).
const fires: Record<string, number> = {};
for (const v of fixed.legacy) for (const k of Object.keys(v.events ?? {})) if (k.startsWith("edit:")) fires[k.slice(5)] = (fires[k.slice(5)] ?? 0) + 1;
const selDoubling: Record<string, number> = {};
for (const v of fixed.legacy) for (const k of Object.keys(v.events ?? {})) if (k.startsWith("selectionDoubling:")) { const f = k.split(":").slice(1).join(":"); selDoubling[f] = (selDoubling[f] ?? 0) + 1; }

const pct = (a: number, b: number) => (b ? `${(100 * a / b).toFixed(b >= 1000 ? 2 : 1)}%` : "–");
const fmt = (d: Detector, c?: Cell) => !c ? "–" : d.unit === "positions" ? `${c.hits} / ${c.n} (${pct(c.hits, c.n)})` : `${c.hitWords} / ${c.qualifying} (${pct(c.hitWords, c.qualifying)})`;
const lines: string[] = [];
const affixedN = fixed.legacy.filter((v) => v.affixed).length;
lines.push(`# Per-rule measures, sounds held fixed`, "",
  `- Generated: ${fixed.legacy.length} consecutive seeds from ${fixed.rows[0]?.seed} (every word; ${affixedN} affixed). Each seed's root sounds are the default generator's. \`legacy\` is the default generator's own word. The trigram (\`fitted-pair-trigram\`) spells the same root on the same spell stream, sees the same suffix, and then runs what a fitted config runs after the writer: the join rules, the budget check and the consonant-letter cap. No gap spellings, no medial onset doubler.`,
  `- Dictionary: ${dict.length} audited CMU roots from the writer alignment (\`aligned.jsonl\`, one vote each), letters grouped as the aligner grouped them.${dict.length ? "" : " **Not available in this run.**"}`,
  `- "words" rows count words that show the pattern, over the words where it can occur. "positions" rows count sites. Examples: the first five in seed order (dictionary: alphabetical), with each root's letter groups as \`letters=sounds\`. Legacy groups after a rewrite can own several sounds; a group with \`∅\` owns letters no sound claims.`, "");
let family = "";
for (const d of detectors) {
  if (d.family !== family) { family = d.family; lines.push(`## ${family}`, ""); }
  lines.push(`### ${d.id}`, "", `Rules: ${d.rules.map((r) => `\`${r}\``).join(", ")}. ${d.what}`, "");
  lines.push(`| | legacy | trigram | dictionary |`, `|---|---|---|---|`);
  lines.push(`| ${d.unit} | ${fmt(d, results[d.id].legacy)} | ${fmt(d, results[d.id].trigram)} | ${fmt(d, results[d.id].dictionary)} |`, "");
  for (const [name] of SOURCES) { const c = results[d.id][name]; if (c?.examples.length) { lines.push(`${name}:`); for (const e of c.examples) lines.push(`- ${e}`); lines.push(""); } }
}
lines.push(`## Legacy: words where each named edit fired (trace, \`baseSpelling.edits\`)`, "", "| edit | words |", "|---|---:|");
for (const [k, n] of Object.entries(fires).sort((a, b) => b[1] - a[1])) lines.push(`| \`${k}\` | ${n} |`);
lines.push("", `## Legacy: doubling at selection (trace, \`graphemeSelections[].doubling.result\`)`, "", "| sound:form | words |", "|---|---:|");
for (const [k, n] of Object.entries(selDoubling).sort((a, b) => b[1] - a[1])) lines.push(`| \`${k}\` | ${n} |`);
writeFileSync(`${OUT}/measures.md`, lines.join("\n") + "\n");
writeFileSync(`${OUT}/measures.json`, JSON.stringify({ detectors: detectors.map(({ fn, ...d }) => d), results, fires, selDoubling }, null, 1));
console.log(`wrote ${detectors.length} measures`);
for (const d of detectors) console.log(`${d.id.padEnd(44)} ${fmt(d, results[d.id].legacy).padEnd(24)} ${fmt(d, results[d.id].trigram).padEnd(24)} ${fmt(d, results[d.id].dictionary)}`);
