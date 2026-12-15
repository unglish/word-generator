/**
 * Scratch measurement, not part of the repository.
 *
 * Compares generated roots with the dictionary roots of the aligned corpus on
 * stress, vowels, rimes and sequence novelty. Both sides go through the sound
 * sequence report's parser, so the syllable splits match the report.
 *
 *   bun measure.ts REPO ALIGNED.jsonl ENGINE MODE FIRST_SEED COUNT OUT.json
 *
 * ENGINE: default | sound-first | legacy-weighted
 * MODE:   lexical  generateWord({ seed }), root from word.lexical.root (the report's sample)
 *         surface  generateWord({ seed, morphology: false }), word.syllables (after reduction)
 *         dictionary-half  no generator: fold-A dictionary roots scored against fold-B (noise floor)
 */
import { readFileSync, writeFileSync } from "node:fs";

const [REPO, ALIGNED, ENGINE, MODE, FIRST, COUNT, OUT, TREATMENT] = process.argv.slice(2);
const firstSeed = Number(FIRST);
const count = Number(COUNT);

const api = await import(`${REPO}/src/index.ts`);
const seq = await import(`${REPO}/evaluation/corpus/sound-sequences.ts`);
if (ENGINE === "sound-first") await import(`${REPO}/src/core/engines/sound-first.ts`);
const oldLists = process.env.PROBE_OLD_LISTS ? (await import(`${process.env.PROBE_OLD_LISTS}/src/index.ts`)).englishConfig.unstressedRootNuclei : undefined;

type Stress = "P" | "S" | "U";
interface Syl { onset: string[]; nucleus: string[]; coda: string[]; stress: Stress; stressed: boolean }
interface Root { label: string; syllables: Syl[] }

const levelOf: Record<string, Stress> = { primary: "P", secondary: "S", unstressed: "U" };

function dictionaryRoots(): Root[] {
  return readFileSync(ALIGNED, "utf8").trim().split("\n").map((line) => {
    const record = JSON.parse(line);
    const syllables: Syl[] = [];
    for (const sound of record.pairs.flatMap((pair: any) => pair.sounds)) {
      syllables[sound.syllable] ??= { onset: [], nucleus: [], coda: [], stress: levelOf[sound.stress], stressed: sound.stress !== "unstressed" };
      (syllables[sound.syllable] as any)[sound.slot].push(sound.sound);
    }
    return { label: record.spelling, syllables };
  });
}

function generatedRoots(): Root[] {
  const config: any = ENGINE === "default" ? { ...api.englishConfig } : { ...api.englishConfig, rootEngine: ENGINE };
  // PROBE_ALT varies the hand-set unstressed edge-vowel alternation: asis (default), off, codaonly.
  if (process.env.PROBE_ALT === "off") delete config.unstressedRootNuclei;
  else if (process.env.PROBE_ALT === "codaonly") config.unstressedRootNuclei = { ...api.englishConfig.unstressedRootNuclei, initial: [], final: [] };
  // PROBE_OLD_LISTS=<checkout> puts that checkout's generic initial and final alternation lists back.
  if (oldLists) config.unstressedRootNuclei = { ...api.englishConfig.unstressedRootNuclei, initial: oldLists.initial, final: oldLists.final };
  const generator = api.createGenerator(config);
  const roots: Root[] = [];
  for (let k = 0; k < count; k++) {
    const seed = firstSeed + k;
    const word = MODE === "surface" ? generator.generateWord({ seed, morphology: false }) : generator.generateWord({ seed });
    const source = MODE === "surface" ? word.syllables : word.lexical.root;
    roots.push({
      label: `${seed} ${word.written.clean} /${word.pronunciation}/`,
      syllables: source.map((s: any): Syl => ({
        onset: s.onset.map((p: any) => p.sound), nucleus: s.nucleus.map((p: any) => p.sound), coda: s.coda.map((p: any) => p.sound),
        stress: s.stress === "ˈ" ? "P" : s.stress === "ˌ" ? "S" : "U", stressed: s.stress !== undefined,
      })),
    });
  }
  return roots;
}

const dictionaryAll = dictionaryRoots();
const onsets = seq.onsetInventory(dictionaryAll);
const split = (roots: Root[]): Root[] => roots.map((root) => seq.resyllabify(root, onsets) as Root);

let D: Root[];
let G: Root[];
if (MODE === "dictionary-half") {
  // Deterministic halves by index parity: the noise floor of every statistic below.
  D = split(dictionaryAll.filter((_, i) => i % 2 === 0));
  G = split(dictionaryAll.filter((_, i) => i % 2 === 1));
} else {
  D = split(dictionaryAll);
  G = split(generatedRoots());
}

// The dictionary side writes every unstressed CMU AH as /ə/ and every stressed one as /ʌ/.
// The generator's lexical root can hold an unstressed /ʌ/ that its pronunciation reduces to /ə/
// (85% inside a word, 95% at its end). Write it the dictionary's way so it is not counted as a gap.
if (MODE !== "dictionary-half") {
  let rewritten = 0;
  for (const root of G) for (const s of root.syllables) if (!s.stressed && s.nucleus.length === 1 && s.nucleus[0] === "ʌ") { s.nucleus = ["ə"]; rewritten++; }
  console.error(`normalized ${rewritten} unstressed /ʌ/ to /ə/ on the generated side`);
}

// ---------------------------------------------------------------------------
// Oracle treatment "restress": keep every generated sound, and give the root the
// stress pattern a dictionary-fitted model samples for those sounds. It answers
// one question: would better stress placement alone remove the stress gap?
// Model: P(pattern | syllable count) x product of P(vowel, open or closed | stress level, position).
// ---------------------------------------------------------------------------
if (TREATMENT === "restress") {
  const posOf = (i: number, n: number) => (n === 1 ? "mono" : i === 0 ? "initial" : i === n - 1 ? "final" : "medial");
  const feature = (s: Syl) => `${s.nucleus.join(" ")}/${s.coda.length ? "closed" : "open"}`;
  const prior = new Map<number, Map<string, number>>();
  const emission = new Map<string, Map<string, number>>();
  const features = new Set<string>();
  for (const root of D) {
    const n = Math.min(root.syllables.length, 6);
    if (!prior.has(n)) prior.set(n, new Map());
    const pattern = root.syllables.map((s) => s.stress).join("");
    if (root.syllables.length <= 6) prior.get(n)!.set(pattern, (prior.get(n)!.get(pattern) ?? 0) + 1);
    root.syllables.forEach((s, i) => {
      const key = `${s.stress}/${posOf(i, root.syllables.length)}`;
      if (!emission.has(key)) emission.set(key, new Map());
      emission.get(key)!.set(feature(s), (emission.get(key)!.get(feature(s)) ?? 0) + 1);
      features.add(feature(s));
    });
  }
  for (const root of G) root.syllables.forEach((s) => features.add(feature(s)));
  const ALPHA = 0.1;
  const emit = (stress: string, pos: string, f: string) => {
    const table = emission.get(`${stress}/${pos}`);
    const totalCount = table ? [...table.values()].reduce((a, b) => a + b, 0) : 0;
    return ((table?.get(f) ?? 0) + ALPHA) / (totalCount + ALPHA * features.size);
  };
  let state = 0x1234abcd;
  const random = () => { state = (state + 0x6d2b79f5) | 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let changed = 0;
  for (const root of G) {
    const n = root.syllables.length;
    const patterns = prior.get(Math.min(n, 6));
    if (!patterns || n > 6) continue;
    const scored = [...patterns].map(([pattern, count]) => {
      let logp = Math.log(count);
      for (let i = 0; i < n; i++) logp += Math.log(emit(pattern[i], posOf(i, n), feature(root.syllables[i])));
      return [pattern, logp] as const;
    });
    const top = Math.max(...scored.map(([, l]) => l));
    const weights = scored.map(([pattern, l]) => [pattern, Math.exp(l - top)] as const);
    let u = random() * weights.reduce((a, [, w]) => a + w, 0);
    let chosen = weights[0][0];
    for (const [pattern, w] of weights) { u -= w; if (u <= 0) { chosen = pattern; break; } }
    if (chosen !== root.syllables.map((s) => s.stress).join("")) changed++;
    root.syllables.forEach((s, i) => { s.stress = chosen[i] as Stress; s.stressed = chosen[i] !== "U"; });
  }
  console.error(`restress: ${changed} of ${G.length} roots changed stress pattern`);
}

// ---------------------------------------------------------------------------
// Counters
// ---------------------------------------------------------------------------
type Counter = Map<string, number>;
const bump = (counter: Counter, key: string, by = 1) => counter.set(key, (counter.get(key) ?? 0) + by);
const total = (counter: Counter) => [...counter.values()].reduce((a, b) => a + b, 0);
function tv(a: Counter, b: Counter): number {
  const [ta, tb] = [total(a), total(b)];
  if (!ta || !tb) return NaN;
  let sum = 0;
  for (const key of new Set([...a.keys(), ...b.keys()])) sum += Math.abs((a.get(key) ?? 0) / ta - (b.get(key) ?? 0) / tb);
  return sum / 2;
}
const pct = (x: number) => (100 * x).toFixed(2);
// Deterministic generator for the resampling floor (mulberry32).
let floorState = 0x9e3779b9;
const floorRandom = () => { floorState = (floorState + 0x6d2b79f5) | 0; let t = floorState; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Mean total variation between the dictionary's distribution and a sample of the generated size drawn from it. */
function floorTv(d: Counter, sampleSize: number, repeats = 5): number {
  const entries = [...d]; const dTotal = total(d);
  if (!dTotal || !sampleSize) return NaN;
  const cumulative: number[] = []; let running = 0;
  for (const [, v] of entries) { running += v / dTotal; cumulative.push(running); }
  let sum = 0;
  for (let r = 0; r < repeats; r++) {
    const sample: Counter = new Map();
    for (let k = 0; k < sampleSize; k++) {
      const u = floorRandom(); let lo = 0, hi = cumulative.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cumulative[mid] < u) lo = mid + 1; else hi = mid; }
      bump(sample, entries[lo][0]);
    }
    sum += tv(d, sample);
  }
  return sum / repeats;
}
const tvWithFloor = (d: Counter, g: Counter) => `${pct(tv(d, g))}% (floor ${pct(floorTv(d, total(g)))}%)`;
const share = (counter: Counter, key: string) => (counter.get(key) ?? 0) / (total(counter) || 1);
function grouped(roots: Root[], groupOf: (root: Root, s: Syl, i: number) => string | undefined, keyOf: (root: Root, s: Syl, i: number) => string) {
  const groups = new Map<string, Counter>();
  for (const root of roots) root.syllables.forEach((s, i) => {
    const group = groupOf(root, s, i);
    if (group === undefined) return;
    if (!groups.has(group)) groups.set(group, new Map());
    bump(groups.get(group)!, keyOf(root, s, i));
  });
  return groups;
}
const position = (i: number, n: number) => (n === 1 ? "mono" : i === 0 ? "initial" : i === n - 1 ? "final" : "medial");
const rime = (s: Syl) => [...s.nucleus, ...s.coda].join(" ");
const vowel = (s: Syl) => s.nucleus.join(" ");
const REDUCED = new Set(["ə", "ɪ", "ɚ"]);

const result: any = { engine: ENGINE, mode: MODE, treatment: TREATMENT ?? "none", firstSeed, count: G.length, dictionary: D.length };
const out: string[] = [];
const say = (line = "") => out.push(line);

say(`# ${ENGINE} / ${MODE} / treatment ${TREATMENT ?? "none"} — ${G.length} sample roots (seeds ${firstSeed}..${firstSeed + G.length - 1}) vs ${D.length} dictionary roots`);

// (1) Shape
{
  const stats = (roots: Root[]) => {
    const syl: Counter = new Map();
    let phones = 0, vowelInitial = 0, secondary = 0, stressed = 0, noPrimary = 0;
    for (const root of roots) {
      bump(syl, String(Math.min(root.syllables.length, 5)));
      phones += root.syllables.reduce((n, s) => n + s.onset.length + s.nucleus.length + s.coda.length, 0);
      if (!root.syllables[0].onset.length) vowelInitial++;
      secondary += root.syllables.filter((s) => s.stress === "S").length;
      stressed += root.syllables.filter((s) => s.stressed).length;
      if (!root.syllables.some((s) => s.stress === "P")) noPrimary++;
    }
    const n = roots.length;
    return { syl, meanSyllables: roots.reduce((a, r) => a + r.syllables.length, 0) / n, meanPhones: phones / n, vowelInitial: vowelInitial / n,
      secondaryPerRoot: secondary / n, stressedPerRoot: stressed / n, noPrimary: noPrimary / n };
  };
  const [d, g] = [stats(D), stats(G)];
  say(`\n## Shape`);
  say(`syllables 1/2/3/4/5+  D ${["1", "2", "3", "4", "5"].map((k) => pct(share(d.syl, k))).join(" / ")}   G ${["1", "2", "3", "4", "5"].map((k) => pct(share(g.syl, k))).join(" / ")}`);
  say(`mean syllables D ${d.meanSyllables.toFixed(3)} G ${g.meanSyllables.toFixed(3)} | mean phones D ${d.meanPhones.toFixed(3)} G ${g.meanPhones.toFixed(3)} | vowel-initial D ${pct(d.vowelInitial)}% G ${pct(g.vowelInitial)}%`);
  say(`secondary stresses per root D ${d.secondaryPerRoot.toFixed(3)} G ${g.secondaryPerRoot.toFixed(3)} | stressed syllables per root D ${d.stressedPerRoot.toFixed(3)} G ${g.stressedPerRoot.toFixed(3)} | roots with no primary D ${pct(d.noPrimary)}% G ${pct(g.noPrimary)}%`);
  result.shape = { d: { ...d, syl: Object.fromEntries(d.syl) }, g: { ...g, syl: Object.fromEntries(g.syl) } };
}

// (2) Stress patterns by syllable count
{
  say(`\n## Stress patterns by syllable count (P primary, S secondary, U unstressed)`);
  result.stressPatterns = {};
  for (const n of [2, 3, 4]) {
    const patterns = (roots: Root[]) => {
      const counter: Counter = new Map();
      for (const root of roots) if (root.syllables.length === n) bump(counter, root.syllables.map((s) => s.stress).join(""));
      return counter;
    };
    const [d, g] = [patterns(D), patterns(G)];
    const keys = [...new Set([...d.keys(), ...g.keys()])].sort((a, b) => Math.max(share(d, b), share(g, b)) - Math.max(share(d, a), share(g, a))).slice(0, 8);
    say(`n=${n}  TV ${tvWithFloor(d, g)}  (D ${total(d)} roots, G ${total(g)})`);
    say(`   ${keys.map((k) => `${k} D${pct(share(d, k))} G${pct(share(g, k))}`).join(" | ")}`);
    result.stressPatterns[n] = { tv: tv(d, g), d: Object.fromEntries(d), g: Object.fromEntries(g) };
  }
}

// (3) Vowel given stress level, and stress level given vowel
{
  say(`\n## Vowel given stress level`);
  const by = (roots: Root[]) => grouped(roots, (_r, s) => s.stress, (_r, s) => vowel(s));
  const [d, g] = [by(D), by(G)];
  result.vowelByStress = {};
  for (const level of ["P", "S", "U"]) {
    const [dc, gc] = [d.get(level) ?? new Map(), g.get(level) ?? new Map()];
    const keys = [...new Set([...dc.keys(), ...gc.keys()])].sort((a, b) => Math.abs(share(gc, b) - share(dc, b)) - Math.abs(share(gc, a) - share(dc, a))).slice(0, 10);
    say(`${level}  TV ${tvWithFloor(dc, gc)}  (D ${total(dc)} syllables, G ${total(gc)})  biggest gaps: ${keys.map((k) => `${k} D${pct(share(dc, k))} G${pct(share(gc, k))}`).join(" | ")}`);
    result.vowelByStress[level] = { tv: tv(dc, gc), d: Object.fromEntries(dc), g: Object.fromEntries(gc) };
  }
  const reducedShare = (counter: Counter) => [...counter].filter(([k]) => REDUCED.has(k)).reduce((a, [, v]) => a + v, 0) / (total(counter) || 1);
  say(`unstressed syllables with /ə ɪ ɚ/: D ${pct(reducedShare(d.get("U") ?? new Map()))}%  G ${pct(reducedShare(g.get("U") ?? new Map()))}%`);
  say(`stressed (P or S) syllables with /ə/: D ${pct(((d.get("P")?.get("ə") ?? 0) + (d.get("S")?.get("ə") ?? 0)) / (total(d.get("P") ?? new Map()) + total(d.get("S") ?? new Map())))}%  G ${pct(((g.get("P")?.get("ə") ?? 0) + (g.get("S")?.get("ə") ?? 0)) / (total(g.get("P") ?? new Map()) + total(g.get("S") ?? new Map())))}%`);

  say(`\n## Share of each vowel's syllables that are unstressed`);
  const byVowel = (roots: Root[]) => grouped(roots, (_r, s) => vowel(s), (_r, s) => (s.stressed ? "stressed" : "unstressed"));
  const [dv, gv] = [byVowel(D), byVowel(G)];
  const vowels = [...new Set([...dv.keys(), ...gv.keys()])].sort((a, b) => total(gv.get(b) ?? new Map()) - total(gv.get(a) ?? new Map()));
  say(vowels.map((v) => `${v} D${pct(share(dv.get(v) ?? new Map(), "unstressed"))} G${pct(share(gv.get(v) ?? new Map(), "unstressed"))}`).join(" | "));
  result.unstressedShareByVowel = Object.fromEntries(vowels.map((v) => [v, { d: share(dv.get(v) ?? new Map(), "unstressed"), g: share(gv.get(v) ?? new Map(), "unstressed"), dn: total(dv.get(v) ?? new Map()), gn: total(gv.get(v) ?? new Map()) }]));
}

// (4) Unstressed full vowels by context
{
  say(`\n## Unstressed syllables whose vowel is not /ə ɪ ɚ/, by position and closure (share of that context's unstressed syllables; and per 100 roots)`);
  const contexts = (roots: Root[]) => {
    const all: Counter = new Map(); const full: Counter = new Map();
    for (const root of roots) root.syllables.forEach((s, i) => {
      if (s.stressed) return;
      const key = `${position(i, root.syllables.length)}/${s.coda.length ? "closed" : "open"}`;
      bump(all, key);
      if (!REDUCED.has(vowel(s))) bump(full, key);
    });
    return { all, full, n: roots.length };
  };
  const [d, g] = [contexts(D), contexts(G)];
  result.unstressedFull = {};
  for (const key of ["initial/open", "initial/closed", "medial/open", "medial/closed", "final/open", "final/closed"]) {
    const row = { dShare: (d.full.get(key) ?? 0) / (d.all.get(key) ?? 1), gShare: (g.full.get(key) ?? 0) / (g.all.get(key) ?? 1),
      dPer100: 100 * (d.full.get(key) ?? 0) / d.n, gPer100: 100 * (g.full.get(key) ?? 0) / g.n };
    say(`${key.padEnd(15)} share D ${pct(row.dShare)}% G ${pct(row.gShare)}%   per 100 roots D ${row.dPer100.toFixed(2)} G ${row.gPer100.toFixed(2)}`);
    result.unstressedFull[key] = row;
  }
  const dAll = 100 * total(d.full) / d.n, gAll = 100 * total(g.full) / g.n;
  say(`all contexts: per 100 roots D ${dAll.toFixed(2)} G ${gAll.toFixed(2)}`);
  result.unstressedFull.all = { dPer100: dAll, gPer100: gAll };
}

// (6) Rime by position and stress; (7) coda length
{
  say(`\n## Rime (vowel + coda) and coda length by position and stress: total variation from the dictionary`);
  const group = (_r: Root, s: Syl, i: number, n: number) => `${position(i, n)}/${s.stressed ? "stressed" : "unstressed"}`;
  const rimes = (roots: Root[]) => grouped(roots, (r, s, i) => group(r, s, i, r.syllables.length), (_r, s) => rime(s));
  const codaLengths = (roots: Root[]) => grouped(roots, (r, s, i) => group(r, s, i, r.syllables.length), (_r, s) => String(s.coda.length));
  const [dr, gr, dl, gl] = [rimes(D), rimes(G), codaLengths(D), codaLengths(G)];
  result.rimes = {};
  for (const key of ["mono/stressed", "initial/stressed", "initial/unstressed", "medial/stressed", "medial/unstressed", "final/stressed", "final/unstressed"]) {
    const [a, b, la, lb] = [dr.get(key) ?? new Map(), gr.get(key) ?? new Map(), dl.get(key) ?? new Map(), gl.get(key) ?? new Map()];
    const open = (c: Counter) => pct(share(c, "0"));
    say(`${key.padEnd(18)} rime TV ${tvWithFloor(a, b)}  coda-length TV ${pct(tv(la, lb))}%  open D ${open(la)}% G ${open(lb)}%  (D ${total(a)}, G ${total(b)} syllables)`);
    result.rimes[key] = { rimeTv: tv(a, b), codaLengthTv: tv(la, lb), dOpen: share(la, "0"), gOpen: share(lb, "0"), dn: total(a), gn: total(b) };
  }
}

// (8, 9) Novel sequences: with stress marks, and with stress ignored
{
  const strip = (root: Root): Root => ({ label: root.label, syllables: root.syllables.map((s) => ({ ...s, stressed: false })) });
  const tally = (roots: Root[], marked: boolean) => {
    const counter: Counter = new Map();
    for (const root of roots) for (const key of seq.sequencesOf(marked ? root : strip(root)) as Set<string>) bump(counter, key);
    return counter;
  };
  const marked = tally(D, true);
  const plain = tally(D, false);
  const vowels = new Set(D.flatMap((root) => root.syllables.flatMap((s) => s.nucleus)).concat(G.flatMap((root) => root.syllables.flatMap((s) => s.nucleus))));
  const classify = (key: string): "unstressed-full-vowel" | "stressed-vowel" | "reduced-vowel-or-none" => {
    const parts = key.split(" ");
    if (parts.some((p) => vowels.has(p) && !REDUCED.has(p))) return "unstressed-full-vowel";
    if (parts.some((p) => p.startsWith(seq.STRESS_MARK))) return "stressed-vowel";
    return "reduced-vowel-or-none";
  };
  // For the dictionary itself, leave the root out: a sequence only it has counts as novel.
  const novelty = (roots: Root[], selfCounted: boolean, threshold: number) => {
    const classes: Counter = new Map(); const byLength = new Map<string, Counter>();
    const stressOnlyKinds: Counter = new Map(); const topStressOnly: Counter = new Map(); const topSegmental: Counter = new Map();
    const examples = new Map<string, string>();
    for (const root of roots) {
      const own = selfCounted ? 1 : 0;
      const novelMarked = [...(seq.sequencesOf(root) as Set<string>)].filter((key) => (marked.get(key) ?? 0) - own < threshold);
      const novelPlain = [...(seq.sequencesOf(strip(root)) as Set<string>)].filter((key) => (plain.get(key) ?? 0) - own < threshold);
      const cls = novelPlain.length ? "segmental" : novelMarked.length ? "stress-only" : "none";
      bump(classes, cls);
      const n = String(Math.min(root.syllables.length, 4));
      if (!byLength.has(n)) byLength.set(n, new Map());
      bump(byLength.get(n)!, cls);
      if (cls === "stress-only") {
        for (const kind of new Set(novelMarked.map(classify))) bump(stressOnlyKinds, kind);
        for (const key of novelMarked) { bump(topStressOnly, key); if (!examples.has(key)) examples.set(key, root.label); }
      }
      if (cls === "segmental") for (const key of novelPlain) { bump(topSegmental, key); if (!examples.has(`plain:${key}`)) examples.set(`plain:${key}`, root.label); }
    }
    return { classes, byLength, stressOnlyKinds, topStressOnly, topSegmental, examples };
  };
  // Pairs only: two symbols. 20k roots cover legal pairs far better than triples.
  {
    const pairsOf = (root: Root) => [...(seq.sequencesOf(root) as Set<string>)].filter((key) => key.split(" ").length === 2);
    const pairTally = (roots: Root[], markedStress: boolean) => { const c: Counter = new Map(); for (const root of roots) for (const key of pairsOf(markedStress ? root : strip(root))) bump(c, key); return c; };
    const [markedPairs, plainPairs] = [pairTally(D, true), pairTally(D, false)];
    const pairNovelty = (roots: Root[], own: number) => {
      const byLength = new Map<string, Counter>(); const top: Counter = new Map(); const topStress: Counter = new Map(); const examples = new Map<string, string>();
      for (const root of roots) {
        const novelPlain = pairsOf(strip(root)).filter((key) => (plainPairs.get(key) ?? 0) - own < 1);
        const novelMarked = pairsOf(root).filter((key) => (markedPairs.get(key) ?? 0) - own < 1);
        const cls = novelPlain.length ? "segmental" : novelMarked.length ? "stress-only" : "none";
        for (const n of [String(Math.min(root.syllables.length, 4)), "all"]) { if (!byLength.has(n)) byLength.set(n, new Map()); bump(byLength.get(n)!, cls); }
        for (const key of novelPlain) { bump(top, key); if (!examples.has(key)) examples.set(key, root.label); }
        if (cls === "stress-only") for (const key of novelMarked) { bump(topStress, key); if (!examples.has("m:" + key)) examples.set("m:" + key, root.label); }
      }
      return { byLength, top, topStress, examples };
    };
    const [d, g] = [pairNovelty(D, 1), pairNovelty(G, 0)];
    say(`\n## Roots holding a boundary-crossing PAIR of sounds (or edge + sound) that no other dictionary root has`);
    for (const n of ["all", "1", "2", "3", "4"]) {
      const [dc, gc] = [d.byLength.get(n) ?? new Map(), g.byLength.get(n) ?? new Map()];
      say(`  ${n === "all" ? "all roots" : n + (n === "4" ? "+" : "") + " syllables"}: stress-only D ${pct(share(dc, "stress-only"))}% G ${pct(share(gc, "stress-only"))}%  segmental D ${pct(share(dc, "segmental"))}% G ${pct(share(gc, "segmental"))}%  (D ${total(dc)}, G ${total(gc)})`);
    }
    const list = (counter: Counter, prefix: string) => [...counter].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, v]) => `${k} ×${v} (${g.examples.get(prefix + k)?.replace(/^\d+ /, "")})`).join("\n     ");
    say(`top segmental novel pairs in G (stress ignored):\n     ${list(g.top, "")}`);
    say(`top stress-only novel pairs in G:\n     ${list(g.topStress, "m:")}`);
    result.pairNovelty = { byLength: Object.fromEntries([...g.byLength].map(([n, c]) => [n, { g: Object.fromEntries(c), d: Object.fromEntries(d.byLength.get(n) ?? []) }])),
      top: [...g.top].sort((a, b) => b[1] - a[1]).slice(0, 300), topStress: [...g.topStress].sort((a, b) => b[1] - a[1]).slice(0, 300) };
  }
  result.novelty = {};
  for (const threshold of [1, 3]) {
    const [d, g] = [novelty(D, true, threshold), novelty(G, false, threshold)];
    say(`\n## Roots holding a boundary-crossing sequence found in fewer than ${threshold} other dictionary roots`);
    say(`(segmental: novel even with stress ignored; stress-only: every sound sequence is attested, but not with that stress)`);
    for (const cls of ["none", "stress-only", "segmental"]) say(`${cls.padEnd(12)} D (leave-one-out) ${pct(share(d.classes, cls))}%   G ${pct(share(g.classes, cls))}%`);
    for (const n of ["1", "2", "3", "4"]) {
      const [dc, gc] = [d.byLength.get(n) ?? new Map(), g.byLength.get(n) ?? new Map()];
      say(`  ${n}${n === "4" ? "+" : ""} syllables: stress-only D ${pct(share(dc, "stress-only"))}% G ${pct(share(gc, "stress-only"))}%  segmental D ${pct(share(dc, "segmental"))}% G ${pct(share(gc, "segmental"))}%  (D ${total(dc)}, G ${total(gc)})`);
    }
    say(`stress-only roots by what the novel sequence holds (a root can count in several): ${[...g.stressOnlyKinds].map(([k, v]) => `${k} ${pct(v / G.length)}% of G roots`).join(" | ")}`);
    say(`   same for D: ${[...d.stressOnlyKinds].map(([k, v]) => `${k} ${pct(v / D.length)}% of D roots`).join(" | ")}`);
    const top = (counter: Counter, prefix: string, source: typeof g) => [...counter].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k} ×${v} (${source.examples.get(prefix + k)?.replace(/^\d+ /, "")})`).join("\n     ");
    if (threshold === 1) {
      say(`top stress-only novel sequences in G:\n     ${top(g.topStressOnly, "", g)}`);
      say(`top segmental novel sequences in G (stress ignored):\n     ${top(g.topSegmental, "plain:", g)}`);
    }
    result.novelty[threshold] = {
      d: Object.fromEntries(d.classes), g: Object.fromEntries(g.classes),
      gKinds: Object.fromEntries(g.stressOnlyKinds), dKinds: Object.fromEntries(d.stressOnlyKinds),
      byLength: Object.fromEntries(["1", "2", "3", "4"].map((n) => [n, { d: Object.fromEntries(d.byLength.get(n) ?? []), g: Object.fromEntries(g.byLength.get(n) ?? []) }])),
      topStressOnly: [...g.topStressOnly].sort((a, b) => b[1] - a[1]).slice(0, 200), topSegmental: [...g.topSegmental].sort((a, b) => b[1] - a[1]).slice(0, 200),
    };
  }
}

writeFileSync(OUT, JSON.stringify(result, null, 1));
writeFileSync(OUT.replace(/\.json$/, ".txt"), out.join("\n") + "\n");
console.log(out.join("\n"));
