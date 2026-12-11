// End-to-end words through the public API (#604): the default generator beside one whose config names another
// writer. Same seeds. The writer picks its own roots here, so the sounds differ as well as the letters.
//   REPO=<checkout> SHA=<commit> bun end-to-end.ts --writer <id> --mode packet|counts --base <seed> --count <n> --out <dir>
// Copied from archive/issue-604-end-to-end-words for the W6 packet at origin/main; changes: the commit is written
// into each output (SHA), and packet mode also writes the rows as JSON for compare.ts.
import { mkdirSync, writeFileSync } from "node:fs";
const R = process.env.REPO!; const SHA = process.env.SHA ?? "unknown";
const arg = (name: string, fallback?: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback! : process.argv[i + 1]; };
const writer = arg("writer", "fitted-pair-trigram"), mode = arg("mode", "packet");
const base = Number(arg("base", "2604000")), count = Number(arg("count", "48")), out = arg("out", ".");
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const today = createGenerator(englishConfig);
const other = createGenerator({ ...englishConfig, writer, gapSpellings: [], doubling });
mkdirSync(out, { recursive: true });

const phones = (w: any) => w.syllables.reduce((n: number, s: any) => n + s.onset.length + s.nucleus.length + s.coda.length, 0);
const parts = (w: any) => { const m = w.trace?.morphology; if (!m || m.template === "bare") return "root"; return [m.prefix ? `${m.prefix}-` : "", "root", m.suffix ? `-${m.suffix}` : ""].filter(Boolean).join(" + "); };
const gen = (g: any, seed: number) => { try { return g.generateWord({ seed, trace: true }); } catch (e) { return { error: String((e as Error).message) }; } };

if (mode === "packet") {
  const rows: any[] = [];
  const lines = [`# End-to-end words, seeds ${base} to ${base + count - 1}`, "", `Made at \`${SHA}\`.`, "",
    `Public API, default options, \`trace: true\`. Left: the default generator. Right: the same config with \`writer: "${writer}"\`, no gap spellings and no medial onset doubler, as \`docs/fitted-writer.md\` sets a fitted writer. Each writer picks its own roots, so a row's two words share only the seed. Every seed in order.`, "",
    `| Seed | Today: sounds | Today | ${writer}: sounds | ${writer} | Parts (today / ${writer}) |`, "| --- | --- | --- | --- | --- | --- |"];
  let same = 0;
  for (let seed = base; seed < base + count; seed++) {
    const a = gen(today, seed), b = gen(other, seed);
    if (!a.error && !b.error && a.pronunciation === b.pronunciation) same++;
    rows.push({ seed, today: { sounds: a.pronunciation, word: a.error ?? a.written.clean, parts: a.error ? "–" : parts(a) }, other: { sounds: b.pronunciation, word: b.error ?? b.written.clean, parts: b.error ? "–" : parts(b) } });
    lines.push(`| ${seed} | /${a.pronunciation ?? "–"}/ | ${a.error ?? a.written.clean} | /${b.pronunciation ?? "–"}/ | ${b.error ?? b.written.clean} | ${a.error ? "–" : parts(a)} / ${b.error ? "–" : parts(b)} |`);
  }
  lines.push("", `Same sounds in both columns: ${same} of ${count}.`, "");
  writeFileSync(`${out}/packet-${base}-${writer}.md`, lines.join("\n"));
  writeFileSync(`${out}/packet-${base}-${writer}.json`, JSON.stringify({ sha: SHA, writer, base, count, same, rows }, null, 1));
  console.log(`packet ${base}: same sounds ${same} of ${count}`);
} else {
  const stat = () => ({ n: 0, errors: {} as Record<string, number>, letters: 0, phones: 0, affixed: 0, status: {} as Record<string, number>, acceptedBy: {} as Record<string, number>, attempts: 0, reasons: {} as Record<string, number>, overBudget: 0, lengths: {} as Record<number, number>, ms: 0 });
  const A = stat(), B = stat(); let sameSounds = 0, sameWord = 0;
  const bump = (o: Record<string, number>, k: string, by = 1) => { o[k] = (o[k] ?? 0) + by; };
  const take = (s: ReturnType<typeof stat>, g: any, seed: number) => {
    const t0 = performance.now(); const w = gen(g, seed); s.ms += performance.now() - t0; s.n++;
    if (w.error) { bump(s.errors, w.error.slice(0, 80)); return w; }
    s.letters += w.written.clean.length; s.phones += phones(w); bump(s.lengths as any, String(w.written.clean.length));
    if (parts(w) !== "root") s.affixed++;
    const sel = w.trace.selection; bump(s.status, sel.status); bump(s.acceptedBy, String(sel.acceptedBy)); s.attempts += sel.attemptsExecuted;
    for (const [k, v] of Object.entries(sel.rejectionReasons ?? {})) bump(s.reasons, k, v as number);
    if ((w.trace.spellingBudgets ?? []).some((m: any) => m.before?.exceeded?.length)) s.overBudget++;
    return w;
  };
  // Warm both generators so the first-word setup cost is not in the timing.
  for (let seed = 1; seed <= 200; seed++) { gen(today, seed); gen(other, seed); }
  for (let seed = base; seed < base + count; seed++) {
    const a = take(A, today, seed), b = take(B, other, seed);
    if (!a.error && !b.error) { if (a.pronunciation === b.pronunciation) sameSounds++; if (a.written.clean === b.written.clean) sameWord++; }
  }
  const ok = (s: ReturnType<typeof stat>) => s.n - Object.values(s.errors).reduce((x, y) => x + y, 0);
  const pct = (x: number, n: number) => `${(100 * x / n).toFixed(1)}%`;
  const row = (label: string, f: (s: ReturnType<typeof stat>) => string) => `| ${label} | ${f(A)} | ${f(B)} |`;
  const keys = (pick: (s: ReturnType<typeof stat>) => Record<string, number>) => [...new Set([...Object.keys(pick(A)), ...Object.keys(pick(B))])].sort();
  const lines = [`# End-to-end counts, ${count} words from seed ${base}`, "", `Made at \`${SHA}\`.`, "", `| | today | ${writer} |`, "| --- | ---: | ---: |",
    row("throws", s => String(s.n - ok(s))),
    row("letters per word", s => (s.letters / ok(s)).toFixed(2)),
    row("sounds per word", s => (s.phones / ok(s)).toFixed(2)),
    row("letters per sound", s => (s.letters / s.phones).toFixed(3)),
    row("words with an affix", s => pct(s.affixed, ok(s))),
    row("root attempts per word", s => (s.attempts / ok(s)).toFixed(2)),
    row("over a spelling budget before the cap", s => pct(s.overBudget, ok(s))),
    row("time per word with trace, µs", s => (1000 * s.ms / s.n).toFixed(0)),
    ...keys(s => s.status).map(k => row(`selection: ${k}`, s => pct(s.status[k] ?? 0, ok(s)))),
    ...keys(s => s.acceptedBy).map(k => row(`accepted by: ${k}`, s => pct(s.acceptedBy[k] ?? 0, ok(s)))),
    ...keys(s => s.reasons).map(k => row(`rejected attempts per word: ${k}`, s => ((s.reasons[k] ?? 0) / ok(s)).toFixed(2))),
    "", `Same sounds for a seed: ${pct(sameSounds, count)}. Same word: ${pct(sameWord, count)}.`, "",
    "## Letters per word", "", `| letters | today | ${writer} |`, "| ---: | ---: | ---: |",
    ...keys(s => s.lengths as any).map(Number).sort((x, y) => x - y).map(k => `| ${k} | ${pct(A.lengths[k] ?? 0, ok(A))} | ${pct(B.lengths[k] ?? 0, ok(B))} |`),
    "", ...[A, B].flatMap((s, i) => Object.entries(s.errors).map(([k, v]) => `- ${i ? writer : "today"} threw ${v}×: ${k}`)), ""];
  writeFileSync(`${out}/counts-${base}-${writer}.md`, lines.join("\n"));
  console.log(lines.slice(0, 30).join("\n"));
}
