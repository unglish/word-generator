// W5 acceptance cases (#604): rerun each open spelling issue's own sample, end to end, with today's default
// generator and with a fitted-writer config. Public API only (plus the trace).
// Copied from archive/issue-604-w5-rule-inventory for the W6 packet; the only change writes SHA into the report.
//   REPO=<checkout> SHA=<commit> bun acceptance.ts --out <dir> [--writer fitted-pair-trigram] [--only 486,488]
// A "batch" sample (`generateWords(n, { seed })`) is rebuilt as `gen.generateWord({ rand })` on one shared
// seeded stream, which is what generateWords does; the first 200 words are checked against generateWords.
// Each writer picks its own roots, so the two columns are different words from the same sample definition.
import { writeFileSync, mkdirSync } from "node:fs";
const R = process.env.REPO; if (!R) throw new Error("Set REPO");
const arg = (n: string, f?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : f; };
const OUT = arg("out")!, WRITER = arg("writer", "fitted-pair-trigram")!, ONLY = arg("only")?.split(",");
mkdirSync(OUT, { recursive: true });
const { createGenerator, englishConfig, generateWords } = await import(`${R}/src/index.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const GENS: Record<string, any> = { today: createGenerator(englishConfig), [WRITER]: createGenerator({ ...englishConfig, writer: WRITER, gapSpellings: [], doubling }) };

// ---------------------------------------------------------------------------
// Samples
// ---------------------------------------------------------------------------
type Item = { label: string; word: any };
type Sample = { id: string; text: string; words: (gen: any) => Iterable<Item> };
function* batch(gen: any, seed: number, n: number, extra: any = {}): Iterable<Item> {
  const rand = createSeededRng(seed);
  for (let i = 0; i < n; i++) yield { label: `${seed}/${i + 1}`, word: gen.generateWord({ rand, trace: true, ...extra }) };
}
function* seeds(gen: any, from: number, to: number, extra: any = {}): Iterable<Item> {
  for (let s = from; s <= to; s++) yield { label: String(s), word: gen.generateWord({ seed: s, trace: true, ...extra }) };
}
const SAMPLES: Record<string, Sample> = {
  S1: { id: "S1", text: "`generateWords(20000, { seed: 20261121, trace: true })` (draw numbers one-based)", words: (g) => batch(g, 20261121, 20000) },
  S2: { id: "S2", text: "`generateWord({ seed, trace: true })`, seeds 4000000–4019999", words: (g) => seeds(g, 4000000, 4019999) },
  S3: { id: "S3", text: "`generateWords(20000, { seed: 20261123, morphology: true, trace: true })`", words: (g) => batch(g, 20261123, 20000, { morphology: true }) },
  S4: { id: "S4", text: "`generateWords(20000, { seed: 20261124, trace: true })`", words: (g) => batch(g, 20261124, 20000) },
  S5: { id: "S5", text: "`generateWord({ seed, trace: true })`, seeds 5000000–5099999 (100,000)", words: (g) => seeds(g, 5000000, 5099999) },
  S5a: { id: "S5a", text: "`generateWord({ seed, trace: true })`, seeds 5000000–5019999", words: (g) => seeds(g, 5000000, 5019999) },
  S6: { id: "S6", text: "five `generateWords(4000, { seed, trace: true })` calls, seeds 20261122, 111823, 37029, 99173, 61057", words: function* (g) { for (const s of [20261122, 111823, 37029, 99173, 61057]) yield* batch(g, s, 4000); } },
  S7: { id: "S7", text: "two `generateWords(10000, { seed, trace: true })` calls, seeds 69212153 and 101601885", words: function* (g) { for (const s of [69212153, 101601885]) yield* batch(g, s, 10000); } },
  S8: { id: "S8", text: "`generateWord({ seed, trace: true })`, seeds 8172000–8181999", words: (g) => seeds(g, 8172000, 8181999) },
  S9: { id: "S9", text: "`generateWord({ seed, morphology })`, seeds 0–19999, morphology off and on (40,000 words)", words: function* (g) { yield* seeds(g, 0, 19999, { morphology: false }); yield* seeds(g, 0, 19999, { morphology: true }); } },
  S10: { id: "S10", text: "`generateWord({ seed, morphology: false, trace: true })`, seeds 0–39999", words: (g) => seeds(g, 0, 39999, { morphology: false }) },
};

// ---------------------------------------------------------------------------
// A word's root as letter groups
// ---------------------------------------------------------------------------
const VOWELS = new Set(["i:", "ɪ", "eɪ", "ɛ", "æ", "ɑ", "ɔ", "əʊ", "ʊ", "u", "ʌ", "ə", "ɚ", "ɜ", "aɪ", "aʊ", "ɔɪ"]);
interface Root { sounds: { s: string; syl: number; slot: string; stress?: string }[]; groups: [string, number[]][]; surface: string; emitted: string; suffix: string; prefix: string; lost: number[]; joined: boolean }
function rootOf(w: any): Root {
  const b = w.trace.baseSpelling;
  const lexRoot = w.lexical?.root ?? w.syllables;
  const stress = (syl: number) => ({ "ˈ": "primary", "ˌ": "secondary" } as any)[lexRoot[syl]?.stress] ?? "unstressed";
  const sounds = b.phones.map((p: any) => ({ s: p.soundAtSpelling, syl: p.syllableIndex, slot: p.segment, stress: stress(p.syllableIndex) }));
  const out: [string, number[], string][] = [];
  for (const cell of b.cells) {
    const o = cell.origin;
    const owners = o.kind === "selection" || o.kind === "licensed" ? [o.unitId] : o.spellingUnitId !== undefined ? [o.spellingUnitId] : [...o.sourceUnitIds].sort((x: number, y: number) => x - y);
    const phones = owners.flatMap((u: number) => b.units[u]?.phoneIds ?? []);
    const key = owners.join(",");
    const last = out.at(-1);
    if (last && last[2] === key) last[0] += cell.text; else out.push([cell.text, phones, key]);
  }
  const covered = new Set(out.flatMap((g) => g[1])); const lost: number[] = [];
  for (const u of b.units) for (const id of u.phoneIds) {
    if (covered.has(id)) continue;
    if (u.afterDoubling === "") { const g = out.find((x) => x[1].includes(id - 1)); if (g && w.trace.writer !== "legacy") { g[1].push(id); continue; } }
    lost.push(id);
  }
  const parts = w.trace.morphology?.realization?.emittedParts as any[] | undefined;
  const rootPart = parts?.find((p) => p.role === "root")?.text;
  return { sounds, groups: out.map(([l, p]) => [l, p]), surface: b.surface, emitted: rootPart ?? w.written.clean,
    suffix: parts?.find((p) => p.role === "suffix")?.text ?? "", prefix: parts?.find((p) => p.role === "prefix")?.text ?? "", lost, joined: !!parts };
}
const is1 = (r: Root, g: [string, number[]], s: string) => g[1].length === 1 && r.sounds[g[1][0]]?.s === s;
const sels = (w: any) => w.trace.graphemeSelections as any[];
const show = (it: Item) => `${it.label} \`${it.word.written.clean}\` /${it.word.pronunciation}/`;

// ---------------------------------------------------------------------------
// Predicates: each returns a list of hit tags for one word (empty when none), or null when the word does not qualify
// ---------------------------------------------------------------------------
type Pred = (w: any, r: Root) => string[] | null;
interface Case { issue: string; sample: string; title: string; tags: string[]; denom?: string; pred: Pred; note?: string }
const cases: Case[] = [];
const c = (x: Case) => cases.push(x);

c({ issue: "486", sample: "S1", title: "Spelling slips (seven inventory slips)", tags: ["q not before u", "/kw/ written kw", "/ʃ/ written s in an onset", "initial ci/ti/si for /ʃ/", "/b/ written pb", "initial ew for /u/", "consonant + re for final /ɚ/"],
  pred: (w, r) => { const t: string[] = []; const word = w.written.clean;
    if (/q(?!u)/.test(word)) t.push("q not before u");
    for (let i = 0; i + 1 < r.sounds.length; i++) if (r.sounds[i].s === "k" && r.sounds[i + 1].s === "w") { const l = r.groups.filter((g) => g[1].includes(i) || g[1].includes(i + 1)).map((g) => g[0]).join(""); if (/^(kw|ckw)/.test(l)) t.push("/kw/ written kw"); }
    r.groups.forEach((g, i) => { if (is1(r, g, "ʃ") && g[0] === "s" && r.sounds[g[1][0]].slot === "onset") t.push("/ʃ/ written s in an onset");
      if (i === 0 && is1(r, g, "ʃ") && /^(ci|ti|si)$/.test(g[0]) && !r.prefix) t.push("initial ci/ti/si for /ʃ/");
      if (is1(r, g, "b") && g[0] === "pb") t.push("/b/ written pb");
      if (i === 0 && is1(r, g, "u") && g[0] === "ew" && !r.prefix) t.push("initial ew for /u/");
      if (i === r.groups.length - 1 && i > 0 && is1(r, g, "ɚ") && g[0] === "re" && /[b-df-hj-np-tv-z]$/.test(r.groups[i - 1][0])) t.push("consonant + re for final /ɚ/"); });
    return [...new Set(t)]; } });
c({ issue: "486 (comment)", sample: "S2", title: "Other /ʃ/ spellings: ce, ssi, sc, sch", tags: ["/ʃ/ ce", "/ʃ/ ssi before a consonant", "/ʃ/ sc", "/ʃ/ sch"],
  pred: (w, r) => { const t: string[] = []; r.groups.forEach((g, i) => { if (!is1(r, g, "ʃ")) return;
    if (g[0] === "ce") t.push("/ʃ/ ce"); if (g[0] === "ssi" && r.groups[i + 1] && !VOWELS.has(r.sounds[r.groups[i + 1][1][0]]?.s)) t.push("/ʃ/ ssi before a consonant");
    if (g[0] === "sc") t.push("/ʃ/ sc"); if (g[0] === "sch") t.push("/ʃ/ sch"); }); return [...new Set(t)]; } });
c({ issue: "488", sample: "S1", title: "Coda /ʃ/ written ch", tags: ["coda /ʃ/ ch"],
  pred: (w, r) => (r.groups.some((g) => is1(r, g, "ʃ") && g[0] === "ch" && r.sounds[g[1][0]].slot === "coda") ? ["coda /ʃ/ ch"] : []) });
c({ issue: "489", sample: "S1", title: "Rules delete pronounced letters; trace and surface disagree", tags: ["a root sound with no letters", "a vowel sound with no letters", "eng-to-ing on an ee or ie", "iw/uw/iy deleted a vowel", "selections differ from the root's letters"],
  pred: (w, r) => { const t: string[] = []; if (r.lost.length) t.push("a root sound with no letters"); if (r.lost.some((id) => VOWELS.has(r.sounds[id].s))) t.push("a vowel sound with no letters");
    const edits = w.trace.baseSpelling.edits as any[];
    if (edits.some((e) => e.rule === "eng-to-ing" && e.before !== e.after) && sels(w).some((s) => s.phoneme === "i:" && /^(ee|ie)$/.test(s.emitted))) t.push("eng-to-ing on an ee or ie");
    if (edits.some((e) => /^(iw-to-w|uw-to-w|iy-to-y)$/.test(e.rule) && e.before !== e.after)) t.push("iw/uw/iy deleted a vowel");
    if (sels(w).map((s) => s.emitted).join("") !== r.surface) t.push("selections differ from the root's letters");
    return t; } });
c({ issue: "504", sample: "S6", title: "Soft g before a or o (gack for /dʒæk/)", tags: ["onset /dʒ/ g before a/o/u", "ge/dge lost its e before a suffix's a/o/u"],
  pred: (w, r) => { const t: string[] = []; let off = 0; const em = r.emitted;
    r.groups.forEach((g) => { if (is1(r, g, "dʒ") && g[0] === "g" && r.sounds[g[1][0]].slot === "onset") { const next = r.surface[off + 1]; if (next && "aou".includes(next)) t.push("onset /dʒ/ g before a/o/u"); } off += g[0].length; });
    const last = r.groups.at(-1); if (r.joined && last && is1(r, last, "dʒ") && /ge$/.test(last[0]) && /g$/.test(em) && /^[aou]/.test(r.suffix)) t.push("ge/dge lost its e before a suffix's a/o/u");
    return t; } });
c({ issue: "504 (comment)", sample: "S5a", title: "/ʒ/ written g before a, o or u", tags: ["/ʒ/ g before a/o/u"],
  pred: (w, r) => { let off = 0; const t: string[] = []; r.groups.forEach((g) => { if (is1(r, g, "ʒ") && g[0] === "g") { const next = r.surface[off + 1]; if (next && "aou".includes(next)) t.push("/ʒ/ g before a/o/u"); } off += g[0].length; }); return [...new Set(t)]; } });
c({ issue: "507", sample: "S2", title: "/v/ written f at the root's end, ph in an onset", tags: ["root-final /v/ written f or fe", "onset /v/ written ph"],
  pred: (w, r) => { const t: string[] = []; const last = r.groups.at(-1)!; if (r.sounds.at(-1)?.s === "v" && last[1].includes(r.sounds.length - 1) && /^fe?$/.test(last[0])) t.push("root-final /v/ written f or fe");
    if (r.groups.some((g) => is1(r, g, "v") && g[0] === "ph" && r.sounds[g[1][0]].slot === "onset")) t.push("onset /v/ written ph"); return t; } });
c({ issue: "510", sample: "S2", title: "Root-final /ks/ written x", tags: ["x", "ks", "cks", "cs", "other"], denom: "roots ending in coda /k s/",
  pred: (w, r) => { const n = r.sounds.length; if (n < 2 || r.sounds[n - 2].s !== "k" || r.sounds[n - 1].s !== "s" || r.sounds[n - 2].slot !== "coda") return null;
    const root = r.emitted; const m = /(x|cks|ks|cs)e?$/.exec(root); return [m ? m[1] : "other"]; }, note: "share of qualifying roots" });
c({ issue: "517 (comment screen)", sample: "S4", title: "Root-internal doubling after a stressed short vowel", tags: ["doubled"], denom: "qualifying positions (counted as words with one or more)",
  pred: (w, r) => { let n = 0, h = 0; const VOW: Record<string, string> = { "æ": "a", "ɛ": "e", "ɪ": "i", "ʌ": "u" };
    r.groups.forEach((g, i) => { if (g[1].length !== 1) return; const s = r.sounds[g[1][0]]; if (s.slot !== "onset" || s.syl === 0 || !"b d f g l m n p s t".split(" ").includes(s.s)) return;
      const left = r.sounds.filter((x) => x.syl === s.syl - 1); if (left.some((x) => x.slot === "coda")) return; const nuc = left.filter((x) => x.slot === "nucleus");
      if (nuc.length !== 1 || !VOW[nuc[0].s] || nuc[0].stress === "unstressed") return; const p = r.groups[i - 1]; if (!p || p[0] !== VOW[nuc[0].s]) return;
      if (r.sounds.filter((x) => x.syl === s.syl && x.slot === "onset").length !== 1) return; const nx = r.groups[i + 1]; if (!nx || !/^[aeiouy]/.test(nx[0])) return;
      n++; if (g[0] === s.s + s.s) h++; });
    return n ? (h ? ["doubled"] : []) : null; }, note: "words with a qualifying site; a hit has at least one doubled" });
c({ issue: "535", sample: "S3", title: "Silent e after a hard /g/ (smoge)", tags: ["root ends ge for /g/", "still ends ge after morphology"],
  pred: (w, r) => { const t: string[] = []; if (r.sounds.at(-1)?.s === "g" && /ge$/.test(r.surface)) { t.push("root ends ge for /g/"); if (/ge$/.test(r.emitted)) t.push("still ends ge after morphology"); } return t; } });
c({ issue: "536", sample: "S3", title: "/k/ written ch", tags: ["/k/ ch", "onset /k/ ch"],
  pred: (w, r) => { const t: string[] = []; for (const g of r.groups) if (is1(r, g, "k") && g[0] === "ch") { t.push("/k/ ch"); if (r.sounds[g[1][0]].slot === "onset") t.push("onset /k/ ch"); } return [...new Set(t)]; } });
c({ issue: "547", sample: "S4", title: "lk for /k/ after written i or u", tags: ["coda /k/ lk after i/u"],
  pred: (w, r) => (r.groups.some((g, i) => is1(r, g, "k") && g[0] === "lk" && /[iu]$/.test(r.groups[i - 1]?.[0] ?? "")) ? ["coda /k/ lk after i/u"] : []) });
c({ issue: "534", sample: "S5", title: "Medial /dʒ/ before /g/, /d/, /r/", tags: ["/dʒ/ ge before /g/", "/dʒ/ dg before /d/", "/dʒ/ ge before /r/", "any /dʒ/ before /g d r/"],
  pred: (w, r) => { const t: string[] = []; r.groups.forEach((g, i) => { if (!is1(r, g, "dʒ")) return; const id = g[1][0]; const nx = r.sounds[id + 1]; if (!nx || nx.syl === r.sounds[id].syl || !["g", "d", "r"].includes(nx.s)) return;
      t.push("any /dʒ/ before /g d r/"); if (nx.s === "g" && /ge$/.test(g[0])) t.push("/dʒ/ ge before /g/"); if (nx.s === "d" && g[0] === "dg") t.push("/dʒ/ dg before /d/"); if (nx.s === "r" && /ge$/.test(g[0])) t.push("/dʒ/ ge before /r/"); }); return [...new Set(t)]; } });
c({ issue: "545", sample: "S7", title: "Suffix removes the e of root-final ge", tags: ["ge (/dʒ/) lost its e before a/o/u"],
  pred: (w, r) => { const last = r.groups.at(-1); return r.joined && last && is1(r, last, "dʒ") && /ge$/.test(last[0]) && /g$/.test(r.emitted) && /^[aou]/.test(r.suffix) ? ["ge (/dʒ/) lost its e before a/o/u"] : []; } });
c({ issue: "549", sample: "S8", title: "Suffix strips the e of root-final re for /ɚ/", tags: ["re (/ɚ/) lost its e"],
  pred: (w, r) => { const last = r.groups.at(-1); return r.joined && last && is1(r, last, "ɚ") && last[0] === "re" && /[b-df-hj-np-tv-z]re$/.test(r.surface) && /r$/.test(r.emitted) && r.surface.endsWith("re") ? ["re (/ɚ/) lost its e"] : []; } });
c({ issue: "550", sample: "S8", title: "u inserted after ng for /ŋ/", tags: ["u after ng (/ŋ/)"],
  pred: (w, r) => { const edits = w.trace.baseSpelling.edits as any[]; let off = 0; let hitAny = false;
    r.groups.forEach((g) => { off += g[0].length; if (is1(r, g, "ŋ") && /ng$/.test(g[0]) && r.surface[off] === "u") { const owner = r.groups.find((x, j) => { let o = 0; for (let k = 0; k < j; k++) o += r.groups[k][0].length; return o === off; });
      if (!owner || !owner[1].some((id) => ["ʌ", "u", "ʊ", "ə", "w", "ɚ"].includes(r.sounds[id].s))) hitAny = true; } });
    if (edits.some((e) => e.rule === "orthographicRepair:hard-g-silent-u" && /ng$/.test(e.before.slice(0, e.start)))) hitAny = true;
    return hitAny ? ["u after ng (/ŋ/)"] : []; } });
c({ issue: "514", sample: "S5a", title: "False digraph over a coda + /h/ inside the root", tags: ["sh/ch/th/ph/gh over a coda + /h/", "h lost after a digraph"],
  pred: (w, r) => { const t: string[] = []; r.groups.forEach((g, i) => { const n = r.groups[i + 1]; if (n && n[0] === "h" && is1(r, n, "h") && /[sctpg]$/.test(g[0]) && g[1].length && !VOWELS.has(r.sounds[g[1].at(-1)!].s)) t.push("sh/ch/th/ph/gh over a coda + /h/"); });
    if (r.lost.some((id) => r.sounds[id].s === "h")) t.push("h lost after a digraph"); return t; } });
c({ issue: "557", sample: "S9", title: "Hyphenated form disagrees with the clean form", tags: ["hyphenated ≠ clean"],
  pred: (w) => (w.written.hyphenated.replaceAll("&shy;", "").replaceAll("-", "") !== w.written.clean ? ["hyphenated ≠ clean"] : []), note: "affixed words join parts with '-' in `hyphenated`; both '-' and '&shy;' are removed before comparing" });
c({ issue: "454", sample: "S10", title: "Selected aue + final ce/se emits other letters", tags: ["final /s/ selected ce/se and the root differs from the selections", "any word whose selections differ from its letters"],
  pred: (w, r) => { const t: string[] = []; const ss = sels(w); const differs = ss.map((s) => s.emitted).join("") !== r.surface;
    if (differs) t.push("any word whose selections differ from its letters"); const lastS = ss.at(-1); if (lastS?.phoneme === "s" && /^(ce|se)$/.test(lastS.selected) && differs) t.push("final /s/ selected ce/se and the root differs from the selections"); return t; } });
c({ issue: "457", sample: "S1", title: "fallbackOnly /i:/ ee selected", tags: ["fallback /i:/ ee"],
  pred: (w) => (sels(w).some((s) => s.phoneme === "i:" && s.selected === "ee" && s.selection?.fallback) ? ["fallback /i:/ ee"] : []), note: "only `legacy` has an inventory fallback; the fitted writers never record `selection.fallback`" });

// ---------------------------------------------------------------------------
// Run, sample by sample
// ---------------------------------------------------------------------------
// Self-check: the batch rebuild equals generateWords for the default generator.
{ const a = generateWords(200, { seed: 20261121 }); const it = batch(GENS.today, 20261121, 200); let k = 0, bad = 0;
  for (const x of it) { if (x.word.written.clean !== a[k++].written.clean) bad++; } if (bad) throw new Error(`batch rebuild differs from generateWords in ${bad} of 200`); }
const active = cases.filter((x) => !ONLY || ONLY.some((o) => x.issue.startsWith(o)));
const results: any[] = [];
for (const sid of [...new Set(active.map((x) => x.sample))]) {
  const sc = active.filter((x) => x.sample === sid);
  const acc = sc.map(() => Object.fromEntries(Object.keys(GENS).map((g) => [g, { words: 0, qualifying: 0, throws: 0, tags: {} as Record<string, number>, ex: {} as Record<string, string[]> }])));
  for (const [gname, gen] of Object.entries(GENS)) {
    const t0 = performance.now(); let n = 0;
    const iter = SAMPLES[sid].words(gen)[Symbol.iterator]();
    while (true) {
      let next: IteratorResult<Item>;
      try { next = iter.next(); } catch (e) { sc.forEach((_, k) => acc[k][gname].throws++); continue; }
      if (next.done) break; const it = next.value; n++;
      let r: Root; try { r = rootOf(it.word); } catch { continue; }
      sc.forEach((cs, k) => { const a = acc[k][gname]; a.words++; const res = cs.pred(it.word, r); if (res === null) return; a.qualifying++;
        for (const tag of new Set(res)) { a.tags[tag] = (a.tags[tag] ?? 0) + 1; (a.ex[tag] ??= []).length < 5 && a.ex[tag].push(show(it)); } });
    }
    console.log(`${sid} ${gname}: ${n} words in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  }
  sc.forEach((cs, k) => results.push({ ...cs, pred: undefined, acc: acc[k] }));
}
const order = cases.map((x) => x.issue);
results.sort((a, b) => order.indexOf(a.issue) - order.indexOf(b.issue));
const L = [`# Acceptance cases, rerun end to end`, "", `Made at \`${process.env.SHA ?? "unknown"}\`. Each issue's own sample, run twice through the public API: \`today\` is the default English generator; \`${WRITER}\` is the same config with \`writer: "${WRITER}"\`, \`gapSpellings: []\` and no \`doubling.medialOnset\`, as \`docs/fitted-writer.md\` sets a fitted writer. Each writer picks its own roots, so the columns are different words from the same sample definition. Counts are words.`, ""];
for (const r of results) {
  L.push(`## #${r.issue}: ${r.title}`, "", `Sample: ${SAMPLES[r.sample].text}.${r.note ? ` Note: ${r.note}.` : ""}`, "");
  const gs = Object.keys(GENS);
  L.push(`| | ${gs.join(" | ")} |`, `|---|${gs.map(() => "---:").join("|")}|`);
  L.push(`| words | ${gs.map((g) => r.acc[g].words).join(" | ")} |`);
  if (r.denom) L.push(`| ${r.denom} | ${gs.map((g) => r.acc[g].qualifying).join(" | ")} |`);
  for (const tag of r.tags) L.push(`| ${tag} | ${gs.map((g) => { const v = r.acc[g].tags[tag] ?? 0; return r.denom ? `${v} (${r.acc[g].qualifying ? (100 * v / r.acc[g].qualifying).toFixed(1) : "–"}%)` : String(v); }).join(" | ")} |`);
  if (gs.some((g) => r.acc[g].throws)) L.push(`| throws | ${gs.map((g) => r.acc[g].throws).join(" | ")} |`);
  L.push("");
  for (const g of gs) for (const tag of r.tags) { const ex = r.acc[g].ex[tag]; if (ex?.length) L.push(`- ${g}, ${tag}: ${ex.join("; ")}`); }
  L.push("");
}
writeFileSync(`${OUT}/acceptance.md`, L.join("\n") + "\n");
writeFileSync(`${OUT}/acceptance.json`, JSON.stringify(results.map((r) => ({ issue: r.issue, sample: r.sample, tags: r.tags, acc: Object.fromEntries(Object.entries(r.acc).map(([g, a]: any) => [g, { words: a.words, qualifying: a.qualifying, tags: a.tags, throws: a.throws }])) })), null, 1));
console.log("done");
