// #604 W4 control re-measure. Run from the repository root:
//   REPO=$PWD bun <scratch>/probes/measure.ts <mode> <table-v1.json>
// Modes: packet | classes | e2e | coverage. Seeds and roots follow the earlier probes
// (packet.ts, classes.ts): default generator, morphology off, seeds 604000 + 25*i.
import { readFileSync } from "node:fs";
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
await import(`${R}/src/core/writers/builtin.ts`);
const { createWriterFromLanguage, writeRoot } = await import(`${R}/src/core/writers/registry.ts`);
const { createFittedContextFreeWriter } = await import(`${R}/src/core/writers/fitted-context-free.ts`);
const { fittedContextFreeConfigFromLanguage } = await import(`${R}/src/core/writers/language-adapters.ts`);
const { createSeededRng } = await import(`${R}/src/utils/random.ts`);

const [mode, v1Path] = process.argv.slice(2);
const doubling = { ...englishConfig.doubling! }; delete doubling.medialOnset;
const controlConfig = { ...englishConfig, writer: "fitted-context-free", gapSpellings: [], doubling };
const base = createGenerator(englishConfig);
const control = createGenerator(controlConfig);
const v2Config = fittedContextFreeConfigFromLanguage(controlConfig);
const v1Table = JSON.parse(readFileSync(v1Path, "utf8"));
const v1Fallback: Record<string, string> = {};
for (const [s, l] of Object.entries(v2Config.fallback)) if (!v1Table.sounds[s]) v1Fallback[s] = l as string;
const tables: Record<string, any> = { v1: v1Table, v2: v2Config.table };
const writers: Record<string, any> = {
  legacy: createWriterFromLanguage(englishConfig),
  v1: createFittedContextFreeWriter({ table: v1Table, fallback: v1Fallback }),
  v2: createWriterFromLanguage(controlConfig),
};
const show = (root: any[]) => root.map(s => (s.stress ?? "") + [...s.onset, ...s.nucleus, ...s.coda].map((p: any) => p.sound).join("")).join(".");
const copy = (root: any[]) => root.map(s => ({ ...s, onset: [...s.onset], nucleus: [...s.nucleus], coda: [...s.coda] }));
const rootOf = (seed: number) => base.generateWord({ seed, morphology: false }).lexical!.root;

if (mode === "packet") {
  const lines = ["| # | Seed | Sounds | legacy | control, v1 table | control, v2 table |", "| ---: | ---: | --- | --- | --- | --- |"];
  for (let i = 0; i < 48; i++) {
    const seed = 604_000 + 25 * i; const root = rootOf(seed);
    const spell = (w: any) => writeRoot(w, { syllables: copy(root), rand: createSeededRng(seed) }).written.clean;
    lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${spell(writers.legacy)} | ${spell(writers.v1)} | ${spell(writers.v2)} |`);
  }
  console.log(lines.join("\n"));
} else if (mode === "classes") {
  const N = 5000;
  const res: Record<string, Record<string, number>> = { legacy: {}, v1: {}, v2: {} };
  const ex: Record<string, Record<string, string[]>> = { legacy: {}, v1: {}, v2: {} };
  const bump = (w: string, k: string, word: string) => {
    res[w][k] = (res[w][k] ?? 0) + 1;
    const e = (ex[w][k] ??= []); if (e.length < 6 && !e.includes(word)) e.push(word);
  };
  // A two-sound pair is rare when fewer than 10 aligned roots spell that sequence as one pair, in the writer's own table.
  const rare = (t: any) => new Set(Object.entries(t.sequences).filter(([, s]: any) => Object.values(s.joint as Record<string, number>).reduce((a, b) => a + b, 0) < 10).map(([k]) => k));
  const rareOf: Record<string, Set<string>> = { legacy: rare(tables.v2), v1: rare(tables.v1), v2: rare(tables.v2) };
  for (let i = 0; i < N; i++) {
    const seed = 604_000 + 25 * i; const root = rootOf(seed);
    for (const [name, w] of Object.entries(writers)) {
      let out; try { out = writeRoot(w, { syllables: copy(root), rand: createSeededRng(seed) }); } catch { bump(name, "threw", String(seed)); continue; }
      const clean: string = out.written.clean; const { units, phones } = out.spelling.current();
      const word = `${clean} /${show(root)}/`;
      if (/^([b-df-hj-np-tv-z])\1/.test(clean)) bump(name, "doubled consonant at word start", word);
      if (/q(?!u)/.test(clean)) bump(name, "q without u", word);
      let pos = 0;
      units.forEach((u: any, idx: number) => {
        const p = phones[u.choiceId]; const nextLetter = clean[pos + u.selected.length];
        if (p.soundAtSpelling === "s" && u.selected === "c" && !/[eiy]/.test(nextLetter ?? "")) bump(name, "c for /s/ not before e, i or y", word);
        if (p.soundAtSpelling === "ʃ" && /^(ti|ci|si)$/.test(u.selected)) bump(name, "/ʃ/ as ti, ci or si", word);
        if (p.soundAtSpelling === "ʃ" && /^(ti|ci|si|ssi|ch|sc|s)$/.test(u.selected)) bump(name, "(wide) /ʃ/ as ti, ci, si, ssi, ch, sc or s", word);
        if (p.soundAtSpelling === "k" && u.selected === "ck" && idx === 0) bump(name, "root-initial ck", word);
        if (p.soundAtSpelling === "k" && /^(cal|ck|ke|que|lk)$/.test(u.selected) && idx === 0) bump(name, "(wide) root-initial ck, ke, cal, que or lk", word);
        if (u.selected.length > 1 && /e$/.test(u.selected) && p.segment !== "nucleus" && idx < units.length - 1) bump(name, "consonant + silent-e group inside the root", word);
        if (u.selected === "") {
          const prev = units[idx - 1]; const key = `${phones[prev.choiceId].soundAtSpelling} ${p.soundAtSpelling}`;
          bump(name, rareOf[name].has(key) ? "two-sound pair from a rare sequence (<10 roots)" : "(info) two-sound pair, common sequence", word);
        }
        // v2 table rows seen when reading the table diff, counted for information.
        if (p.soundAtSpelling === "l" && /^(all|al|ol|ull)$/.test(u.selected)) bump(name, "(info) /l/ as all, al, ol or ull", word);
        if (p.segment === "nucleus" && /^[^aeiouy]/.test(u.selected)) bump(name, "(info) vowel spelled from a consonant letter (ce, t, te, h …)", word);
        pos += u.selected.length;
      });
    }
  }
  console.log(JSON.stringify({ N, counts: res, examples: ex }, null, 1));
} else if (mode === "e2e") {
  const lines = ["| Seed | Word | Pronunciation | Root sounds | Affixed |", "| ---: | --- | --- | --- | --- |"];
  for (let i = 0; i < 20; i++) {
    const seed = 604_500 + i;
    const w = control.generateWord({ seed, trace: true });
    const parts = w.trace?.morphology?.realization?.emittedParts?.filter((p: any) => p.text) ?? [];
    lines.push(`| ${seed} | ${w.written.clean} | /${w.pronunciation}/ | /${show(w.lexical!.root)}/ | ${parts.length > 1 ? parts.map((p: any) => p.text).join("+") : "no"} |`);
  }
  console.log(lines.join("\n"));
} else if (mode === "coverage") {
  // 20,000 roots from the default generator and 20,000 words from the control config, seeds 0..19999.
  const table = tables.v2;
  const outside = (gen: any) => {
    const counts = new Map<string, number>(); let sounds = 0, threw = 0;
    for (let seed = 0; seed < 20000; seed++) {
      try {
        const root = gen.generateWord({ seed }).lexical!.root;
        for (const s of root) for (const p of [...s.onset, ...s.nucleus, ...s.coda]) { sounds++; if (!table.sounds[p.sound]) counts.set(p.sound, (counts.get(p.sound) ?? 0) + 1); }
      } catch { threw++; }
    }
    return { roots: 20000, sounds, outsideTable: Object.fromEntries(counts), threw };
  };
  console.log(JSON.stringify({ fallback: v2Config.fallback, default: outside(base), control: outside(control) }));
}
