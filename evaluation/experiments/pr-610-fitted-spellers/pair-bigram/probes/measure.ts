// #604 W4 pair bigram measurements. Run from the repository root:
//   REPO=$PWD bun <scratch>/probes/measure.ts <mode> <aligned.jsonl>
// Modes: packet START | classes | e2e | coverage | speed
// Roots: default generator, morphology off, seeds START + 25*i, held fixed, spelled with createSeededRng(seed).
import { buildNgram, readAligned, type Stats } from "./ngram.ts";
import { adapters, bigramConfig, controlConfig, createGenerator, createSeededRng, englishConfig, rootOf, show, soundsOf, spell, writers } from "./common.ts";
const [mode, alignedPath, arg] = process.argv.slice(2);
const aligned = readAligned(alignedPath);
const fallback = adapters.fittedPairBigramConfigFromLanguage(bigramConfig).fallback;
const controlTable = adapters.fittedContextFreeConfigFromLanguage(controlConfig).table;

if (mode === "packet") {
  const start = Number(arg);
  const lines = ["| # | Seed | Sounds | legacy | control | pair bigram |", "| ---: | ---: | --- | --- | --- | --- |"];
  for (let i = 0; i < 48; i++) {
    const seed = start + 25 * i; const root = rootOf(seed);
    lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${["legacy", "control", "bigram"].map((w) => spell(writers[w], root, seed).written.clean).join(" | ")} |`);
  }
  console.log(lines.join("\n"));
} else if (mode === "classes") {
  const N = 5000;
  const bi = buildNgram(aligned, 2, fallback), tri = buildNgram(aligned, 3, fallback);
  const names = ["legacy", "control", "bigram", "bigram-ltr", "trigram"];
  const res: Record<string, Record<string, number>> = {}; const ex: Record<string, Record<string, string[]>> = {};
  for (const n of names) { res[n] = {}; ex[n] = {}; }
  const bump = (w: string, k: string, word: string) => { res[w][k] = (res[w][k] ?? 0) + 1; const e = (ex[w][k] ??= []); if (e.length < 6 && !e.includes(word)) e.push(word); };
  const rare = new Set(Object.entries(controlTable.sequences).filter(([, s]: any) => Object.values(s.joint as Record<string, number>).reduce((a, b) => a + b, 0) < 10).map(([k]) => k));
  for (let i = 0; i < N; i++) {
    const seed = 604_000 + 25 * i; const root = rootOf(seed);
    const phones = root.flatMap((s: any) => (["onset", "nucleus", "coda"] as const).flatMap((segment) => s[segment].map((p: any) => ({ sound: p.sound, segment }))));
    const spelled: Record<string, { clean: string; units: { letters: string; phone: number }[] }> = {};
    for (const w of ["legacy", "control", "bigram"]) {
      const out = spell(writers[w], root, seed); const { units } = out.spelling.current();
      spelled[w] = { clean: out.written.clean, units: units.map((u: any) => ({ letters: u.selected, phone: u.choiceId })) };
    }
    for (const [w, f, m] of [["bigram-ltr", bi, "ltr"], ["trigram", tri, "whole"]] as const) {
      const units = f(soundsOf(root), createSeededRng(seed), m);
      spelled[w] = { clean: units.join(""), units: units.map((letters, phone) => ({ letters, phone })) };
    }
    for (const name of names) {
      const { clean, units } = spelled[name]; const word = `${clean} /${show(root)}/`;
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
        // New detectors, written after reading the packets; information only.
        if (p.sound === "k" && u.letters === "c" && idx === units.length - 1 && root.length === 1) bump(name, "(new) one-syllable root ending in c for /k/", word);
        if (p.sound === "k" && u.letters === "ch") bump(name, "(new) ch for /k/", word);
        if (p.sound === "tʃ" && /^(t|ti|tu|c|cc|cz)$/.test(u.letters) && !/^ur?e?/.test(clean.slice(pos + u.letters.length)) ) bump(name, "(new) /tʃ/ as t, ti, tu, c or cc, not in -ture", word);
        if (p.sound === "ʃ" && /^(ti|ci|si)$/.test(u.letters) && !/[aeiou]/.test(nextLetter ?? "")) bump(name, "(new) /ʃ/ as ti, ci or si not before a vowel letter", word);
        pos += u.letters.length;
      });
    }
  }
  console.log(JSON.stringify({ N, counts: res, examples: ex }, null, 1));
} else if (mode === "e2e") {
  const gen = createGenerator(bigramConfig);
  const lines = ["| Seed | Word | Pronunciation | Root sounds | Affixed |", "| ---: | --- | --- | --- | --- |"];
  for (let i = 0; i < 20; i++) {
    const seed = 604_500 + i; const w = gen.generateWord({ seed, trace: true });
    const parts = w.trace?.morphology?.realization?.emittedParts?.filter((p: any) => p.text) ?? [];
    lines.push(`| ${seed} | ${w.written.clean} | /${w.pronunciation}/ | /${show(w.lexical!.root)}/ | ${parts.length > 1 ? parts.map((p: any) => p.text).join("+") : "no"} |`);
  }
  console.log(lines.join("\n"));
} else if (mode === "coverage") {
  // 20,000 roots from the default generator (seeds 0..19999, morphology off) spelled by the shipped writer,
  // checked against the scratch bigram, which also counts backoff and fallback draws; then 20,000 words from the bigram config.
  const bi = buildNgram(aligned, 2, fallback); const stats: Stats = { transitions: 0, backoff: 0, fallback: 0 };
  let threw = 0, mismatch = 0, rootsWithBackoff = 0, rootsWithFallback = 0;
  for (let seed = 0; seed < 20000; seed++) {
    const root = rootOf(seed); let shipped = "";
    try { shipped = spell(writers.bigram, root, seed).written.clean; } catch { threw++; }
    const before = { ...stats };
    const scratch = bi(soundsOf(root), createSeededRng(seed), "whole", stats).join("");
    if (stats.backoff > before.backoff) rootsWithBackoff++;
    if (stats.fallback > before.fallback) rootsWithFallback++;
    if (scratch !== shipped) mismatch++;
  }
  const gen = createGenerator(bigramConfig); let wordThrows = 0; const firstErrors: string[] = [];
  for (let seed = 0; seed < 20000; seed++) { try { gen.generateWord({ seed }); } catch (e) { wordThrows++; if (firstErrors.length < 3) firstErrors.push(String(e)); } }
  console.log(JSON.stringify({ fallbackSpellings: fallback, roots: 20000, rootThrows: threw, scratchMismatch: mismatch, drawnTransitions: stats.transitions, backoffDraws: stats.backoff, fallbackDraws: stats.fallback, rootsWithBackoff, rootsWithFallback, words: 20000, wordThrows, firstErrors }));
} else if (mode === "speed") {
  // Alternating runs on this machine: spell the 5,000 fixed roots with each writer, then generate 2,000 words per config.
  const roots = Array.from({ length: 5000 }, (_, i) => rootOf(604_000 + 25 * i));
  const gens: Record<string, any> = { legacy: createGenerator(englishConfig), control: createGenerator(controlConfig), bigram: createGenerator(bigramConfig) };
  const writerMs: Record<string, number[]> = { legacy: [], control: [], bigram: [] }; const genMs: Record<string, number[]> = { legacy: [], control: [], bigram: [] };
  for (let rep = 0; rep < 5; rep++) {
    for (const w of ["legacy", "control", "bigram"]) {
      let t = performance.now(); roots.forEach((r, i) => spell(writers[w], r, i)); writerMs[w].push((performance.now() - t) / roots.length * 1000);
      t = performance.now(); for (let s = 0; s < 2000; s++) gens[w].generateWord({ seed: 900_000 + s }); genMs[w].push((performance.now() - t) / 2000 * 1000);
    }
  }
  const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)].toFixed(1);
  console.log(JSON.stringify({ unit: "microseconds, median of 5 alternating runs", writerPerRoot: Object.fromEntries(Object.entries(writerMs).map(([k, v]) => [k, med(v)])), generatorPerWord: Object.fromEntries(Object.entries(genMs).map(([k, v]) => [k, med(v)])) }));
}
