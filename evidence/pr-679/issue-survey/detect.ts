// Offline detectors over scan.ts records (seeds 0..199999), plus the dictionary side
// counted at run time from the aligned corpus (digest 0ce2c65f...).
// usage: node --import tsx detect.ts on.jsonl off.jsonl aligned.jsonl > report.txt
import { readFileSync } from "node:fs";
import { rootFromAligned, type SpelledRoot, type Sound, type Group } from "./writer-rules-7921.ts";
import {
  rootFromAligned as soundRootFromAligned, onsetInventory, resyllabify, rankSequences, sequencesOf, type SoundRoot,
} from "/Users/ryanbetts/.t3/worktrees/word-generator/t3-c9d9cb62-515c9dc36c5649fc/evaluation/corpus/sound-sequences.ts";

const [onPath, offPath, alignedPath] = process.argv.slice(2);
type Lex = [string[], string[], string[], string][];
interface Rec {
  id: number; w: string; pr: string; tpl: string; pre: string | null; suf: string | null; sufW: string | null;
  parts: [string, string][]; root: string; snd: [string, number, string, number][]; grp: [string, number[]][];
  lex: Lex; wsyl: number; rnwLastCoda: string[] | null;
}
const load = (p: string): Rec[] => readFileSync(p, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const ON = load(onPath), OFF = load(offPath);
const N = ON.length;
const alignedRecords = readFileSync(alignedPath, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const DICT = alignedRecords.map(rootFromAligned);
const ND = DICT.length;

const SLOT: Record<string, Sound["slot"]> = { o: "onset", n: "nucleus", c: "coda" };
function spelled(r: Rec): SpelledRoot {
  return { label: `${r.id} ${r.w}`, letters: r.root,
    sounds: r.snd.map(([sound, syllable, slot, st]) => ({ sound, syllable, slot: SLOT[slot], stressed: st === 1 })),
    groups: r.grp.map(([letters, phones]) => ({ letters, phones })) };
}
const RON = ON.map(spelled), ROFF = OFF.map(spelled);

// ---------------------------------------------------------------- respelling
const MAP: [string, string][] = [["tʃ","ch"],["dʒ","j"],["i:","ee"],["eɪ","ay"],["aɪ","eye"],["əʊ","oh"],["aʊ","ow"],["ɔɪ","oy"],["ɛə","air"],["ɪə","eer"],["ʊə","oor"],
  ["ʰ",""],["ː",""],["θ","th"],["ð","th"],["ʃ","sh"],["ʒ","zh"],["ŋ","ng"],["j","y"],["æ","a"],["ɛ","e"],["ɪ","i"],["ʌ","u"],["ʊ","uu"],["ɑ","ah"],["ɔ","aw"],["ɚ","ur"],["ɜ","ur"],["ə","uh"],["u","oo"],["ɹ","r"],["ɾ","t"],["ʔ",""],["ɫ","l"]];
function respell(ipa: string): string {
  const body = ipa.replace(/^\/|\/$/g, "").replace(/([ˈˌ])/g, ".$1").replace(/^\./, "");
  return body.split(".").filter(Boolean).map((sy) => {
    const stressed = sy.includes("ˈ");
    let t = sy.replace(/[ˈˌ]/g, ""), out = "";
    while (t.length) { const hit = MAP.find(([k]) => t.startsWith(k)); if (hit) { out += hit[1]; t = t.slice(hit[0].length); } else { out += t[0]; t = t.slice(1); } }
    return stressed ? out.toUpperCase() : out;
  }).join("-");
}
const lab = (r: Rec) => `${r.id} ${r.w} "${respell(r.pr)}"`;

// ---------------------------------------------------------------- helpers
const LONG = new Set(["eɪ", "aɪ", "i:", "əʊ", "u"]);
const SHORT = new Set(["æ", "ɛ", "ɪ", "ʌ", "ʊ", "ɑ", "ɔ"]);
const CHECKED = new Set(["æ", "ɛ", "ɪ", "ʌ"]);
const isVowelLetter = (l: string | undefined) => !!l && "aeiouy".includes(l);
const isConsLetter = (l: string | undefined) => !!l && /[a-z]/.test(l) && !"aeiouy".includes(l);
const sole = (r: SpelledRoot, g?: Group) => (g && g.phones.length === 1 ? r.sounds[g.phones[0]] : undefined);
const sylSounds = (r: SpelledRoot, s: number) => r.sounds.filter((x) => x.syllable === s);
const groupOfPhone = (r: SpelledRoot, i: number) => r.groups.findIndex((g) => g.phones.includes(i));
const pairLetters = (r: SpelledRoot, i: number) => r.groups.filter((g) => g.phones.includes(i) || g.phones.includes(i + 1)).map((g) => g.letters).join("");
const nextSound = (r: SpelledRoot, g: Group) => r.sounds[g.phones.at(-1)! + 1];

// ---------------------------------------------------------------- #517 doubling sites (same as the 12-19 probe)
const DOUBLABLE = new Set(["b","d","f","g","l","m","n","p","r","s","t","v","z","k"]);
interface DSite { vowel: string; stressed: boolean; letters: string; doubled: boolean; consonant: string; postStress: boolean }
function doubleSites(r: SpelledRoot): DSite[] {
  const out: DSite[] = [];
  r.groups.forEach((g, i) => {
    const s = sole(r, g);
    if (!s || s.slot !== "onset" || s.syllable === 0 || !DOUBLABLE.has(s.sound)) return;
    if (!/^([bcdfgklmnprstvz])\1?$/.test(g.letters)) return;
    const left = sylSounds(r, s.syllable - 1), right = sylSounds(r, s.syllable);
    if (left.some((x) => x.slot === "coda")) return;
    if (right.filter((x) => x.slot === "onset").length !== 1 || !right.some((x) => x.slot === "nucleus")) return;
    const nuc = left.filter((x) => x.slot === "nucleus");
    if (nuc.length !== 1) return;
    const before = r.groups[i - 1];
    const bs = sole(r, before);
    if (!before || before.letters.length !== 1 || !isVowelLetter(before.letters) || bs?.slot !== "nucleus") return;
    const postStress = r.sounds.some((x) => x.syllable < s.syllable - 1 && x.slot === "nucleus" && x.stressed);
    out.push({ vowel: nuc[0].sound, stressed: nuc[0].stressed, letters: g.letters, doubled: g.letters.length === 2, consonant: s.sound, postStress });
  });
  return out;
}

// ---------------------------------------------------------------- report helpers
const out: string[] = [];
const say = (s: string) => out.push(s);
const pct = (a: number, b: number, d = 2) => (b ? `${(100 * a / b).toFixed(d)}%` : "-");
function examples(recs: Rec[], pick: (r: Rec, i: number) => boolean, n = 5): string[] {
  const e: string[] = [];
  for (let i = 0; i < recs.length && e.length < n; i++) if (pick(recs[i], i)) e.push(lab(recs[i]));
  return e;
}
/** A root-level detector counted on the sample (words) and on dictionary roots, with the expected count. */
function rootRow(name: string, recs: Rec[], roots: SpelledRoot[], f: (r: SpelledRoot) => boolean, extra?: (r: Rec) => boolean) {
  let words = 0; const ex: string[] = [];
  recs.forEach((rec, i) => { if (f(roots[i]) && (!extra || extra(rec))) { words++; if (ex.length < 6) ex.push(lab(rec)); } });
  const d = DICT.filter(f).length;
  const dEx = DICT.filter(f).slice(0, 5).map((r) => r.letters);
  const expected = d / ND * recs.length;
  say(`ROW ${name}: words=${words}/${recs.length} dict=${d}/${ND} expected=${expected.toFixed(1)} excess=${(words - expected).toFixed(1)}`);
  say(`   ex: ${ex.join(" | ")}`);
  say(`   dict ex: ${dEx.join(", ")}`);
  return { words, d, expected };
}

// ================================================================= #517
{
  say("\n## #517 doubling sites (morphology on; root base spelling)");
  type T = { sites: number; doubled: number };
  const tally = (roots: SpelledRoot[]) => {
    const t: Record<string, T> = {};
    const add = (k: string, s: DSite) => { const x = (t[k] ??= { sites: 0, doubled: 0 }); x.sites++; if (s.doubled) x.doubled++; };
    for (const r of roots) for (const s of doubleSites(r)) {
      if (CHECKED.has(s.vowel)) { add(s.stressed ? "checked-stressed" : "checked-unstressed", s); if (!s.stressed) add(s.postStress ? "checked-unstressed-post" : "checked-unstressed-pre", s); }
      if (SHORT.has(s.vowel)) { add(s.stressed ? "short-stressed" : "short-unstressed", s); if (!s.stressed) add(s.postStress ? "short-unstressed-post" : "short-unstressed-pre", s); }
      if (LONG.has(s.vowel) && !(s.vowel === "əʊ" && s.letters === "ll")) add("long-excl-oh-ll", s);
      if (LONG.has(s.vowel)) add("long-all", s);
    }
    return t;
  };
  const ts = tally(RON), td = tally(DICT);
  for (const k of Object.keys(ts).sort()) say(`   ${k}: sample ${ts[k].doubled}/${ts[k].sites} (${pct(ts[k].doubled, ts[k].sites, 1)}) dict ${td[k]?.doubled}/${td[k]?.sites} (${pct(td[k]?.doubled ?? 0, td[k]?.sites ?? 0, 1)})`);
  for (const [cls, isCls] of [["checked", CHECKED], ["short", SHORT]] as const) {
    // words with >=1 post-stress unstressed doubled site
    const hit = (r: SpelledRoot) => doubleSites(r).some((s) => isCls.has(s.vowel) && !s.stressed && s.postStress && s.doubled);
    const words = RON.filter(hit).length;
    const k = `${cls}-unstressed-post`;
    const expectedSites = (td[k].doubled / td[k].sites) * ts[k].sites;
    say(`ROW 517a(${cls}) words with post-stress unstressed doubled site: ${words}; sample doubled sites ${ts[k].doubled}, expected sites at dict rate ${expectedSites.toFixed(1)}, excess sites ${(ts[k].doubled - expectedSites).toFixed(1)}`);
    say(`   ex: ${examples(ON, (_r, i) => hit(RON[i]), 6).join(" | ")}`);
    const kk = `${cls}-unstressed`;
    const exAll = (td[kk].doubled / td[kk].sites) * ts[kk].sites;
    say(`   all unstressed ${cls}: sample doubled ${ts[kk].doubled}, expected ${exAll.toFixed(1)}, excess ${(ts[kk].doubled - exAll).toFixed(1)}; words with any unstressed doubled site ${RON.filter((r) => doubleSites(r).some((s) => isCls.has(s.vowel) && !s.stressed && s.doubled)).length}`);
  }
  const longHit = (r: SpelledRoot) => doubleSites(r).some((s) => LONG.has(s.vowel) && s.doubled && !(s.vowel === "əʊ" && s.letters === "ll"));
  const lw = RON.filter(longHit).length;
  const k = "long-excl-oh-ll";
  const exp = (td[k].doubled / td[k].sites) * ts[k].sites;
  say(`ROW 517b words with long-vowel doubled site (excl oh+ll): ${lw}; sites ${ts[k].doubled}/${ts[k].sites}; expected sites ${exp.toFixed(1)}; excess ${(ts[k].doubled - exp).toFixed(1)}`);
  const byV: Record<string, number> = {};
  for (const r of RON) for (const s of doubleSites(r)) if (LONG.has(s.vowel) && s.doubled && !(s.vowel === "əʊ" && s.letters === "ll")) byV[`${s.vowel}+${s.letters}`] = (byV[`${s.vowel}+${s.letters}`] ?? 0) + 1;
  say(`   by vowel+letters: ${Object.entries(byV).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([a, b]) => `${a}:${b}`).join(" ")}`);
  say(`   ex: ${examples(ON, (_r, i) => longHit(RON[i]), 6).join(" | ")}`);
}

// ================================================================= #486
{
  say("\n## #486 (morphology on)");
  const kwSites = (r: SpelledRoot) => r.sounds.flatMap((s, i) => (s.sound === "k" && r.sounds[i + 1]?.sound === "w" ? [{ i, letters: pairLetters(r, i) }] : []));
  rootRow("486A cr for KW root-initial", ON, RON, (r) => kwSites(r).some((s) => s.i === 0 && s.letters === "cr"));
  rootRow("486A cr for KW inside root", ON, RON, (r) => kwSites(r).some((s) => s.i > 0 && s.letters === "cr"));
  rootRow("486A pb for B", ON, RON, (r) => r.groups.some((g) => g.letters === "pb" && sole(r, g)?.sound === "b"));
  rootRow("486A root-final of for V", ON, RON, (r) => r.sounds.at(-1)?.sound === "v" && /of$/.test(r.letters));
  rootRow("486A root-final ge for hard G", ON, RON, (r) => r.sounds.at(-1)?.sound === "g" && /ge$/.test(r.letters));
  rootRow("486A root-final ce for SH", ON, RON, (r) => r.sounds.at(-1)?.sound === "ʃ" && r.groups.at(-1)?.letters === "ce");
  const shBeforeCons = (r: SpelledRoot, letters: (l: string) => boolean) => r.groups.some((g) => {
    const s = sole(r, g); if (s?.sound !== "ʃ" || !letters(g.letters)) return false;
    const n = nextSound(r, g); return !!n && n.slot !== "nucleus";
  });
  rootRow("486A chi/tsh/se for SH before consonant (root-internal)", ON, RON, (r) => shBeforeCons(r, (l) => ["chi", "tsh", "se"].includes(l)));
  // root-final SH in chi/tsh/se followed by a consonant-initial suffix
  {
    let n = 0; const ex: string[] = [];
    ON.forEach((rec, i) => { const r = RON[i]; const g = r.groups.at(-1); if (g && sole(r, g)?.sound === "ʃ" && ["chi", "tsh", "se"].includes(g.letters) && rec.sufW && isConsLetter(rec.sufW[0])) { n++; if (ex.length < 4) ex.push(lab(rec)); } });
    say(`ROW 486A chi/tsh/se root-final + consonant suffix: words=${n} ex: ${ex.join(" | ")}`);
  }
  // union of group A
  const groupA = (rec: Rec, r: SpelledRoot) => kwSites(r).some((s) => s.letters === "cr") || r.groups.some((g) => g.letters === "pb" && sole(r, g)?.sound === "b")
    || (r.sounds.at(-1)?.sound === "v" && /of$/.test(r.letters)) || (r.sounds.at(-1)?.sound === "g" && /ge$/.test(r.letters))
    || (r.sounds.at(-1)?.sound === "ʃ" && r.groups.at(-1)?.letters === "ce") || shBeforeCons(r, (l) => ["chi", "tsh", "se"].includes(l));
  say(`ROW 486A union words: ${ON.filter((rec, i) => groupA(rec, RON[i])).length}`);
  // B
  rootRow("486B consonant+re for UR inside root", ON, RON, (r) => r.groups.some((g, i) => g.letters === "re" && sole(r, g)?.sound === "ɚ" && i < r.groups.length - 1 && isConsLetter(r.groups[i - 1]?.letters.at(-1))));
  rootRow("486B KW as c+u", ON, RON, (r) => kwSites(r).some((s) => /^c+u$/.test(s.letters)));
  rootRow("486B KW as kw at root start", ON, RON, (r) => kwSites(r).some((s) => s.i === 0 && s.letters === "kw"));
  {
    // coda SH before a consonant, any spelling: share not "sh"
    const sites = (r: SpelledRoot) => r.groups.flatMap((g) => { const s = sole(r, g); if (s?.sound !== "ʃ" || s.slot !== "coda") return []; const n = nextSound(r, g); return n && n.slot !== "nucleus" ? [g.letters] : []; });
    let tot = 0, bad = 0, words = 0; const ex: string[] = [];
    ON.forEach((rec, i) => { const ss = sites(RON[i]); tot += ss.length; const b = ss.filter((l) => l !== "sh").length; bad += b; if (b) { words++; if (ex.length < 5) ex.push(lab(rec)); } });
    let dt = 0, db = 0; for (const r of DICT) { const ss = sites(r); dt += ss.length; db += ss.filter((l) => l !== "sh").length; }
    const exp = db / dt * tot;
    say(`ROW 486B coda SH before consonant not sh: ${bad} of ${tot} sites (${words} words); dict ${db} of ${dt}; expected ${exp.toFixed(1)} excess ${(bad - exp).toFixed(1)}`);
    say(`   ex: ${ex.join(" | ")}`);
  }
  rootRow("486B J before R written ge/dge", ON, RON, (r) => r.groups.some((g) => sole(r, g)?.sound === "dʒ" && /^(ge|dge)$/.test(g.letters) && nextSound(r, g)?.sound === "r"));
  rootRow("486B SH as s at word start, not before oo", ON, RON, (r) => { const g = r.groups[0]; return sole(r, g)?.sound === "ʃ" && g.letters === "s" && r.sounds[1]?.sound !== "ʊ"; }, (rec) => !rec.pre);
  rootRow("486B lk not silent-making", ON, RON, (r) => r.groups.some((g, i) => {
    if (g.letters !== "lk" || sole(r, g)?.sound !== "k") return false;
    const p = r.groups[i - 1]; if (!p) return true;
    if (p.letters === "i" || p.letters === "u") return true;
    return !["ɔ", "ɑ", "əʊ"].includes(r.sounds[p.phones.at(-1)!].sound);
  }));
  { const n = ON.filter((r) => /q(?!u)/.test(r.w)); say(`ROW 486B bare q (written): ${n.length} ${n.slice(0, 3).map(lab).join(" | ")}`); }
  rootRow("486B ssi before consonant", ON, RON, (r) => r.groups.some((g) => g.letters === "ssi" && sole(r, g)?.sound === "ʃ" && !!nextSound(r, g) && nextSound(r, g)!.slot !== "nucleus"));
}

// ================================================================= #484
{
  say("\n## #484 root-final codas (morphology on)");
  const VOW = new Set(["i:","ɪ","ɛ","ə","ɜ","ɚ","æ","ɑ","ɔ","ʊ","u","ʌ","eɪ","aɪ","əʊ","ɔɪ","aʊ"]);
  const INFL = new Set(["t s","l t s","d z","n d z","l z","l m z","r t s"]);
  const cs = (coda: string[]) => coda.length >= 2 && (coda.at(-1) === "s" || coda.at(-1) === "z") && !VOW.has(coda.at(-2)!);
  for (const [label, codaOf] of [["lexical root", (r: Rec) => r.lex.at(-1)![2]], ["repairNucleusWordPositions stage", (r: Rec) => r.rnwLastCoda ?? []]] as const) {
    let c = 0, inf = 0, suff = 0; const shapes: Record<string, number> = {}; const ex: string[] = [];
    for (const r of ON) { const coda = codaOf(r); if (!cs(coda)) continue; c++; if (r.suf) suff++; const k = coda.join(" "); shapes[k] = (shapes[k] ?? 0) + 1; if (INFL.has(k)) { inf++; if (ex.length < 6) ex.push(lab(r)); } }
    say(`ROW 484 (${label}): C+s/z ${c} (${pct(c, N)}), suffixed ${suff}, inflection-shaped ${inf} (${pct(inf, N)})`);
    say(`   shapes: ${Object.entries(shapes).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a}:${b}`).join(", ")}`);
    say(`   ex: ${ex.join(" | ")}`);
  }
  // dictionary from aligned roots (last syllable coda)
  let dc = 0, di = 0;
  for (const rec of alignedRecords) {
    const snds = rec.pairs.flatMap((p: any) => p.sounds); const last = Math.max(...snds.map((s: any) => s.syllable));
    const coda = snds.filter((s: any) => s.syllable === last && s.slot === "coda").map((s: any) => s.sound);
    if (cs(coda)) { dc++; if (INFL.has(coda.join(" "))) di++; }
  }
  say(`   aligned-dictionary: C+s/z ${dc}/${ND} (${pct(dc, ND)}), inflection-shaped ${di} (${pct(di, ND)}); issue's audited-root reference 2.93% and 0.10%`);
}

// ================================================================= #671
{
  say("\n## #671 root-final KS (morphology off)");
  const ks = (r: SpelledRoot) => { const k = r.sounds.length - 2; return k >= 0 && r.sounds[k].sound === "k" && r.sounds[k + 1].sound === "s" && r.sounds[k].slot === "coda" ? (r.sounds[k - 1]?.sound ?? "^") : undefined; };
  for (const [lbl, recs, roots] of [["off", OFF, ROFF], ["on", ON, RON]] as const) {
    let tot = 0, ei = 0, ax = 0; const ex: string[] = [];
    recs.forEach((rec, i) => { const b = ks(roots[i]); if (b === undefined) return; tot++; if (b === "eɪ") { ei++; if (/ax$/.test(roots[i].letters)) ax++; if (ex.length < 6) ex.push(lab(rec)); } });
    const dt = DICT.filter((r) => ks(r) !== undefined).length, de = DICT.filter((r) => ks(r) === "eɪ").length;
    say(`ROW 671 (${lbl}): root-final ks ${tot}; AY before ${ei} (${pct(ei, tot, 1)}), written ax ${ax}; dict ${de}/${dt}; expected AYKS at dict share ${(de / dt * tot).toFixed(1)}`);
    say(`   ex: ${ex.join(" | ")}`);
  }
}

// ================================================================= #619
{
  say("\n## #619 root starts (morphology on; root letters)");
  const STARTS = ["ph", "kh", "pf", "ps", "gn", "wh"];
  const mono = (r: SpelledRoot) => Math.max(...r.sounds.map((s) => s.syllable)) === 0;
  for (const st of STARTS) {
    const all = RON.filter((r) => r.letters.startsWith(st)).length, monoN = RON.filter((r) => mono(r) && r.letters.startsWith(st)).length;
    const dAll = DICT.filter((r) => r.letters.startsWith(st)).length, dMono = DICT.filter((r) => mono(r) && r.letters.startsWith(st)).length;
    const sMonoTot = RON.filter(mono).length, dMonoTot = DICT.filter(mono).length;
    const wordInitial = ON.filter((r) => r.w.startsWith(st)).length;
    say(`ROW 619 ${st}: all roots ${all} (${pct(all, N, 3)}) dict ${dAll}/${ND} (${pct(dAll, ND, 3)}) expected ${(dAll / ND * N).toFixed(1)} | one-syl ${monoN}/${sMonoTot} (${pct(monoN, sMonoTot, 3)}) dict ${dMono}/${dMonoTot} (${pct(dMono, dMonoTot, 3)}) expected ${(dMono / dMonoTot * sMonoTot).toFixed(1)} | word-initial ${wordInitial}`);
    say(`   ex: ${examples(ON, (_r, i) => RON[i].letters.startsWith(st) && (st !== "ph" || mono(RON[i])), 5).join(" | ")}`);
  }
}

// ================================================================= #487
{
  say("\n## #487 root-initial Z written x");
  for (const [lbl, recs, roots] of [["on", ON, RON], ["off", OFF, ROFF]] as const) {
    const zs = recs.filter((_r, i) => roots[i].sounds[0]?.sound === "z");
    const zx = recs.filter((_r, i) => roots[i].sounds[0]?.sound === "z" && roots[i].letters.startsWith("x"));
    const notEY = zx.filter((r) => !/^x[ey]/.test(r.root));
    const pre = zx.filter((r) => r.parts[0]?.[0] === "prefix");
    const consX = recs.filter((r) => /[bcdfghjklmpqrstvwxz]x/.test(r.w));
    say(`ROW 487 (${lbl}): root-initial Z ${zs.length}, written x ${zx.length} (${pct(zx.length, zs.length, 1)}), x before non-e/y ${notEY.length}, prefix before x ${pre.length}, consonant-not-n before x (word) ${consX.length}`);
    say(`   ex: ${notEY.slice(0, 4).map(lab).join(" | ")}`);
    say(`   prefix ex: ${pre.slice(0, 4).map(lab).join(" | ")}`);
    if (lbl === "off") say(`   consX ex: ${consX.slice(0, 4).map(lab).join(" | ")}`);
  }
  const dz = DICT.filter((r) => r.sounds[0]?.sound === "z"), dzx = dz.filter((r) => r.letters.startsWith("x"));
  say(`   dict: ${dzx.length}/${dz.length} (${dzx.map((r) => r.letters).join(", ")})`);
}

// ================================================================= #674
{
  say("\n## #674 triple consonant letters");
  const tri = (s: string) => /([^aeiou])\1\1/i.test(s);
  const w = ON.filter((r) => tri(r.w)), rt = ON.filter((r) => tri(r.root));
  say(`ROW 674 written words ${w.length}, in root spelling ${rt.length}; dict roots ${DICT.filter((r) => tri(r.letters)).length}`);
  say(`   ex: ${w.slice(0, 6).map(lab).join(" | ")}`);
}

// ================================================================= #672
{
  say("\n## #672 gue/que + ist/ism/ian/ial");
  const SUF = new Set(["ist", "ism", "ian", "ial"]);
  const elig = ON.filter((r) => /(gue|que)$/.test(r.root) && r.suf && SUF.has(r.suf));
  const kept = elig.filter((r) => r.parts.find((p) => p[0] === "root")?.[1].endsWith("e"));
  const ingElig = ON.filter((r) => /(gue|que)$/.test(r.root) && r.suf === "ing");
  say(`ROW 672 eligible ${elig.length}, kept e ${kept.length}; (for contrast, gue/que + ing: ${ingElig.length}, kept e ${ingElig.filter((r) => /(gue|que)ing$/.test(r.w)).length})`);
  say(`   ex: ${kept.slice(0, 5).map(lab).join(" | ")}`);
}

// ================================================================= #658
{
  say("\n## #658 -ed/-ing by root ending (morphology on)");
  const isShun = (r: Rec) => { const l = r.lex.at(-1)!; return r.lex.length >= 2 && l[0].at(-1) === "ʃ" && l[1].join() === "ə" && l[2].join() === "n" && l[3] === ""; };
  const isIng = (r: Rec) => { const l = r.lex.at(-1)!; return r.lex.length >= 2 && l[1].join() === "ɪ" && l[2].join() === "ŋ" && l[3] === ""; };
  const suffixed = (r: Rec) => !!r.suf;
  const edIng = (r: Rec) => r.suf === "ed" || r.suf === "ing";
  for (const [name, f, ref] of [["unstressed SHUN", isShun, 50 / 651], ["unstressed ING", isIng, 0 / 37]] as const) {
    const grp = ON.filter((r) => f(r) && suffixed(r)); const hit = grp.filter(edIng);
    say(`ROW 658 ${name}: suffixed ${grp.length}, -ed/-ing ${hit.length} (${pct(hit.length, grp.length, 1)}); dict share ${(100 * ref).toFixed(1)}% -> expected ${(ref * grp.length).toFixed(1)}, excess ${(hit.length - ref * grp.length).toFixed(1)}; bare words with this ending ${ON.filter((r) => f(r) && !r.suf).length}`);
    say(`   ex: ${hit.slice(0, 5).map(lab).join(" | ")}`);
  }
  const inging = ON.filter((r) => /inging/.test(r.w));
  say(`ROW 658 -inging written: ${inging.length} ex: ${inging.slice(0, 5).map(lab).join(" | ")}`);
}

// ================================================================= #667
{
  say("\n## #667 4+ syllable roots, letters");
  const syl = (r: SpelledRoot) => Math.max(...r.sounds.map((s) => s.syllable)) + 1;
  for (const [lbl, set] of [["all words", RON], ["bare words", RON.filter((_r, i) => ON[i].tpl === "bare")]] as const) {
    const four = set.filter((r) => syl(r) >= 4); const long12 = four.filter((r) => r.letters.length >= 12);
    const hist: Record<string, number> = {}; for (const r of four) { const k = r.letters.length >= 12 ? "12+" : String(r.letters.length); hist[k] = (hist[k] ?? 0) + 1; }
    const dfour = DICT.filter((r) => syl(r) >= 4), dlong = dfour.filter((r) => r.letters.length >= 12);
    const mean = four.reduce((a, r) => a + r.letters.length, 0) / four.length, dmean = dfour.reduce((a, r) => a + r.letters.length, 0) / dfour.length;
    say(`ROW 667 (${lbl}): 4+syl roots ${four.length}, 12+ letters ${long12.length} (${pct(long12.length, four.length, 1)}), mean ${mean.toFixed(2)}; dict ${dlong.length}/${dfour.length} (${pct(dlong.length, dfour.length, 1)}) mean ${dmean.toFixed(2)}; expected 12+ ${(dlong.length / dfour.length * four.length).toFixed(1)} excess ${(long12.length - dlong.length / dfour.length * four.length).toFixed(1)}`);
    say(`   hist: ${["8", "9", "10", "11", "12+"].map((k) => `${k}:${pct(hist[k] ?? 0, four.length, 1)}`).join(" ")}`);
  }
  say(`   ex: ${examples(ON, (_r, i) => syl(RON[i]) >= 4 && RON[i].letters.length >= 13, 5).join(" | ")}`);
}

// ================================================================= #618 per-word membership
{
  say("\n## #618 sound sequences (lexical roots, morphology on)");
  const dictS = alignedRecords.map(soundRootFromAligned);
  const onsets = onsetInventory(dictS);
  const dict = dictS.map((r) => resyllabify(r, onsets));
  const gen: SoundRoot[] = ON.map((r) => resyllabify({ label: `${r.id}`, syllables: r.lex.map(([o, n, c, s]) => ({ onset: o, nucleus: n, coda: c, stressed: s !== "" })) }, onsets));
  const ranking = rankSequences(dict, gen, 10);
  const flagged = new Set(ranking.rows.filter((row) => row.ratio >= 20 || row.dictionary.roots === 0).map((row) => row.sequence));
  const zero = new Set(ranking.rows.filter((row) => row.dictionary.roots === 0).map((row) => row.sequence));
  let words = 0, wordsZero = 0; const ex: string[] = [];
  gen.forEach((r, i) => { const seqs = sequencesOf(r); let f = false, z = false; for (const s of seqs) { if (flagged.has(s)) f = true; if (zero.has(s)) z = true; } if (f) { words++; if (ex.length < 6) ex.push(lab(ON[i])); } if (z) wordsZero++; });
  say(`ROW 618 ranked rows ${ranking.rows.length}; flagged (>=20x or absent) ${flagged.size} (absent ${zero.size}); words holding any flagged ${words}; any absent ${wordsZero}`);
  say(`   ex: ${ex.join(" | ")}`);
  ranking.rows.slice(0, 15).forEach((row, k) => say(`   ${k + 1}. ${row.sequence}  gen ${row.generated.roots} dict ${row.dictionary.roots} ratio ${row.ratio.toFixed(1)}  ex ${row.generated.examples.slice(0, 2).map((e) => lab(ON[Number(e)])).join("; ")}`));
}

console.log(out.join("\n"));
