// #604 W4 read-back measurements, adapted from the pair trigram worker's probe so packets, classes and copying are
// measured the same way. Run from the repository root:
//   REPO=$PWD bun <scratch>/probes/measure.ts <mode> <aligned.jsonl> [arg]
// Modes: packet START | classes | copying | e2e | coverage
// Roots: default generator, morphology off, seeds START + 25*i, held fixed, spelled with createSeededRng(seed).
import { readAligned } from "./ngram.ts";
import { configFor, createGenerator, createSeededRng, createWriterFromLanguage, englishConfig, rootOf, show, soundsOf, spell, writers, writeRoot } from "./common.ts";
const { TraceCollector } = await import(`${process.env.REPO}/src/core/trace.ts`);
const [mode, alignedPath, arg] = process.argv.slice(2);
const aligned = readAligned(alignedPath);
const all: Record<string, any> = { ...writers,
  "bigram+read-back": createWriterFromLanguage(configFor("fitted-pair-bigram-read-back")),
  "trigram+read-back": createWriterFromLanguage(configFor("fitted-pair-trigram-read-back")) };
const unitsOf = (w: any, root: any[], seed: number) => spell(w, root, seed).spelling.current().units.map((u: any) => u.selected as string);
/** The spelling as aligned-pair keys: a unit followed by an empty unit spells both sounds. */
const pairKeys = (units: string[], sounds: string[]) => {
  const keys: string[] = [];
  for (let i = 0; i < units.length; i++) {
    if (i + 1 < units.length && units[i + 1] === "") { keys.push(`${units[i]} ${sounds[i]} ${sounds[i + 1]}`); i++; } else keys.push(`${units[i]} ${sounds[i]}`);
  }
  return keys;
};

if (mode === "packet") {
  const start = Number(arg);
  const cols = ["legacy", "bigram", "trigram", "bigram+read-back", "trigram+read-back"];
  const lines = [`| # | Seed | Sounds | ${cols.join(" | ")} |`, `| ---: | ---: | --- | ${cols.map(() => "---").join(" | ")} |`];
  for (let i = 0; i < 48; i++) {
    const seed = start + 25 * i; const root = rootOf(seed);
    lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${cols.map((w) => spell(all[w], root, seed).written.clean).join(" | ")} |`);
  }
  console.log(lines.join("\n"));
} else if (mode === "classes") {
  const N = 5000;
  const names = ["legacy", "control", "bigram", "trigram", "bigram+read-back", "trigram+read-back"];
  const controlTable = (await import(`${process.env.REPO}/src/core/writers/fitted-writer-data.ts`)).loadFittedWriterTable();
  const res: Record<string, Record<string, number>> = {}; const ex: Record<string, Record<string, string[]>> = {};
  for (const n of names) { res[n] = {}; ex[n] = {}; }
  const bump = (w: string, k: string, word: string) => { res[w][k] = (res[w][k] ?? 0) + 1; const e = (ex[w][k] ??= []); if (e.length < 6 && !e.includes(word)) e.push(word); };
  const rare = new Set(Object.entries(controlTable.sequences).filter(([, s]: any) => Object.values(s.joint as Record<string, number>).reduce((a, b) => a + b, 0) < 10).map(([k]) => k));
  for (let i = 0; i < N; i++) {
    const seed = 604_000 + 25 * i; const root = rootOf(seed);
    const phones = root.flatMap((s: any) => (["onset", "nucleus", "coda"] as const).flatMap((segment) => s[segment].map((p: any) => ({ sound: p.sound, segment }))));
    for (const name of names) {
      const out = spell(all[name], root, seed); const units = out.spelling.current().units.map((u: any) => ({ letters: u.selected as string, phone: u.choiceId as number }));
      const clean = out.written.clean; const word = `${clean} /${show(root)}/`;
      if (/^([b-df-hj-np-tv-z])\1/.test(clean)) bump(name, "doubled consonant at word start", word);
      if (/q(?!u)/.test(clean)) bump(name, "q without u", word);
      let pos = 0;
      units.forEach((u, idx) => {
        const p = phones[u.phone]; const nextLetter = clean[pos + u.letters.length];
        if (p.sound === "s" && u.letters === "c" && !/[eiy]/.test(nextLetter ?? "")) bump(name, "c for /s/ not before e, i or y", word);
        if (p.sound === "ʃ" && /^(ti|ci|si)$/.test(u.letters)) bump(name, "/ʃ/ as ti, ci or si", word);
        if (p.sound === "ʃ" && /^(ti|ci|si|ssi|ch|sc|s)$/.test(u.letters)) bump(name, "(wide) /ʃ/ as ti, ci, si, ssi, ch, sc or s", word);
        if (p.sound === "k" && u.letters === "ck" && idx === 0) bump(name, "root-initial ck", word);
        if (p.sound === "k" && /^(cal|ck|ke|que|lk)$/.test(u.letters) && idx === 0) bump(name, "(wide) root-initial ck, ke, cal, que or lk", word);
        if (u.letters.length > 1 && /e$/.test(u.letters) && p.segment !== "nucleus" && idx < units.length - 1) bump(name, "consonant + silent-e group inside the root", word);
        if (u.letters === "" && idx > 0) {
          const key = `${phones[units[idx - 1].phone].sound} ${p.sound}`;
          bump(name, rare.has(key) ? "two-sound pair from a rare sequence (<10 roots)" : "(info) two-sound pair, common sequence", word);
        }
        if (p.sound === "l" && /^(all|al|ol|ull)$/.test(u.letters)) bump(name, "(info) /l/ as all, al, ol or ull", word);
        if (p.segment === "nucleus" && /^[^aeiouy]/.test(u.letters)) bump(name, "(info) vowel spelled from a consonant letter (ce, t, te, h …)", word);
        if (p.sound === "k" && u.letters === "c" && idx === units.length - 1 && root.length === 1) bump(name, "(new) one-syllable root ending in c for /k/", word);
        if (p.sound === "k" && u.letters === "ch") bump(name, "(new) ch for /k/", word);
        if (p.sound === "tʃ" && /^(t|ti|tu|c|cc|cz)$/.test(u.letters) && !/^ur?e?/.test(clean.slice(pos + u.letters.length))) bump(name, "(new) /tʃ/ as t, ti, tu, c or cc, not in -ture", word);
        if (p.sound === "ʃ" && /^(ti|ci|si)$/.test(u.letters) && !/[aeiou]/.test(nextLetter ?? "")) bump(name, "(new) /ʃ/ as ti, ci or si not before a vowel letter", word);
        pos += u.letters.length;
      });
    }
  }
  const classes = [...new Set(names.flatMap((n) => Object.keys(res[n])))].sort();
  const table = [`| Class | ${names.join(" | ")} |`, `| --- | ${names.map(() => "---:").join(" | ")} |`, ...classes.map((c) => `| ${c} | ${names.map((n) => res[n][c] ?? 0).join(" | ")} |`)];
  console.log(table.join("\n"));
  console.log(JSON.stringify({ N, examples: { trigram: ex.trigram, "trigram+read-back": ex["trigram+read-back"] } }, null, 1));
} else if (mode === "copying") {
  // Runs of aligned pairs copied from one dictionary root: for each k, the set of k-pair windows of every aligned root.
  const keyOf = (p: any) => [p.letters, ...p.sounds.map((s: any) => s.sound)].join(" ");
  const chains = aligned.map((r) => r.pairs.map(keyOf));
  const windows = new Map<number, Set<string>>();
  for (let k = 1; k <= 12; k++) { const set = new Set<string>(); for (const c of chains) for (let i = 0; i + k <= c.length; i++) set.add(c.slice(i, i + k).join("\t")); windows.set(k, set); }
  const whole = new Set(chains.map((c) => c.join("\t")));
  const longest = (keys: string[]) => { let best = 0; for (let k = 1; k <= Math.min(12, keys.length); k++) { let found = false; for (let i = 0; i + k <= keys.length && !found; i++) found = windows.get(k)!.has(keys.slice(i, i + k).join("\t")); if (!found) break; best = k; } return best; };
  const N = 5000; const out: Record<string, any> = {};
  // Upper bound: roots whose own sounds hold a run of 5 that some dictionary root's sounds hold in a row, however spelled.
  const soundRuns = new Set<string>();
  for (const r of aligned) { const s = r.pairs.flatMap((p) => p.sounds.map((x) => x.sound)); for (let i = 0; i + 5 <= s.length; i++) soundRuns.add(s.slice(i, i + 5).join(" ")); }
  let soundBound = 0, soundEligible = 0;
  for (let i = 0; i < N; i++) { const s = soundsOf(rootOf(604_000 + 25 * i)).map((x) => x.sound); if (s.length < 5) continue; soundEligible++; let hit = false; for (let j = 0; j + 5 <= s.length && !hit; j++) hit = soundRuns.has(s.slice(j, j + 5).join(" ")); if (hit) soundBound++; }
  out.soundsOnly = { rootsWith5PlusSounds: soundEligible, withRunOf5SoundsInOneRoot: soundBound, share: +(100 * soundBound / soundEligible).toFixed(1) };
  for (const name of ["legacy", "bigram", "trigram", "bigram+read-back", "trigram+read-back"]) {
    let atLeast5 = 0, eligible = 0, wholeCopy = 0, wholeCopyEligible = 0; const hist: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const seed = 604_000 + 25 * i; const root = rootOf(seed); const sounds = soundsOf(root).map((s) => s.sound);
      const keys = pairKeys(unitsOf(all[name], root, seed), sounds);
      const run = longest(keys); hist[run >= 8 ? "8+" : String(run)] = (hist[run >= 8 ? "8+" : String(run)] ?? 0) + 1;
      if (keys.length >= 5) { eligible++; if (run >= 5) atLeast5++; if (whole.has(keys.join("\t"))) wholeCopyEligible++; }
      if (whole.has(keys.join("\t"))) wholeCopy++;
    }
    out[name] = { roots: N, rootsWith5PlusPairs: eligible, withRun5Plus: atLeast5, shareOfEligible: +(100 * atLeast5 / eligible).toFixed(1), shareOfAll: +(100 * atLeast5 / N).toFixed(1), wholeRootCopies: wholeCopy, wholeRootCopiesAmong5Plus: wholeCopyEligible, longestRunHistogram: hist };
  }
  console.log(JSON.stringify(out, null, 1));
} else if (mode === "e2e") {
  const gens: Record<string, any> = { rb: createGenerator(configFor("fitted-pair-trigram-read-back")), trigram: createGenerator(configFor("fitted-pair-trigram")), default: createGenerator(englishConfig) };
  const lines = ["| Seed | pair trigram with read-back | pair trigram | English default |", "| ---: | --- | --- | --- |"];
  const cell = (w: any) => { const parts = w.trace?.morphology?.realization?.emittedParts?.filter((p: any) => p.text) ?? []; return `${w.written.clean} /${w.pronunciation}/${parts.length > 1 ? ` (${parts.map((p: any) => p.text).join("+")})` : ""}`; };
  for (let i = 0; i < 20; i++) { const seed = 604_500 + i; lines.push(`| ${seed} | ${["rb", "trigram", "default"].map((g) => cell(gens[g].generateWord({ seed, trace: true }))).join(" | ")} |`); }
  console.log(lines.join("\n"));
} else if (mode === "coverage") {
  // 20,000 default-generator roots (seeds 0..19999, morphology off) through each read-back writer, traced; then
  // 20,000 words from each read-back config.
  const out: Record<string, any> = {};
  for (const name of ["bigram+read-back", "trigram+read-back"]) {
    let threw = 0, firstKept = 0, allFlagged = 0, draws = 0, keptFlagged = 0; const firstErrors: string[] = []; const hist: Record<number, number> = {};
    for (let seed = 0; seed < 20000; seed++) {
      const trace = new TraceCollector();
      try { writeRoot(all[name], { syllables: rootOf(seed), rand: createSeededRng(seed), trace }); } catch (e) { threw++; if (firstErrors.length < 3) firstErrors.push(String(e)); continue; }
      const rb = trace.readBack!; draws += rb.candidates.length; hist[rb.candidates.length] = (hist[rb.candidates.length] ?? 0) + 1;
      if (rb.kept === 0 && !rb.candidates[0].flagged) firstKept++;
      if (rb.candidates.every((c: any) => c.flagged)) allFlagged++;
      if (rb.candidates[rb.kept].flagged) keptFlagged++;
    }
    const gen = createGenerator(configFor(name.startsWith("bigram") ? "fitted-pair-bigram-read-back" : "fitted-pair-trigram-read-back")); let wordThrows = 0;
    for (let seed = 0; seed < 20000; seed++) { try { gen.generateWord({ seed }); } catch (e) { wordThrows++; if (firstErrors.length < 3) firstErrors.push(String(e)); } }
    out[name] = { roots: 20000, rootThrows: threw, firstDrawKept: firstKept, firstDrawKeptPct: +(firstKept / 200).toFixed(2), everyDrawFlagged: allFlagged, everyDrawFlaggedPct: +(allFlagged / 200).toFixed(3), keptFlagged, meanDraws: +(draws / 20000).toFixed(3), drawsHistogram: hist, words: 20000, wordThrows, firstErrors };
  }
  console.log(JSON.stringify(out, null, 1));
}
