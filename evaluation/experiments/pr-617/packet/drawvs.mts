// At each /k s/ and /g z/ decision in the sample: the draw's own chance of an x against what the kept root holds.
const SRC = process.env.SRC!;
const { createGenerator, englishConfig } = await import(`${SRC}/index.ts`);
const FIRST = Number(process.env.FIRST ?? 7_604_000), N = Number(process.env.N ?? 16_000);
const doubling = { ...englishConfig.doubling }; delete doubling.medialOnset;
const gen = createGenerator({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });
const t = new Map<string, [number, number, number]>();
let attempts = 0;
for (let seed = FIRST; seed < FIRST + N; seed++) {
  const w = gen.generateWord({ seed, trace: true });
  const sp = w.trace.baseSpelling;
  const sel = new Map(w.trace.graphemeSelections.map((s: any) => [s.index, s]));
  const ph = sp.phones;
  for (let i = 0; i + 1 < ph.length; i++) {
    const win = `${ph[i].soundAtSpelling} ${ph[i + 1].soundAtSpelling}`;
    if (win !== "k s" && win !== "g z") continue;
    const s: any = sel.get(i);
    if (!s?.weights || !sp.units[i].selected) continue;
    const px = s.weights.filter(([l]: any) => /x/.test(l)).reduce((a: number, [, p]: any) => a + p, 0);
    const pos = i + 2 === ph.length ? "end" : "in";
    const cls = i === 0 ? "^" : ph[i - 1].segment === "nucleus" ? (ph[i - 1].soundAtSpelling === "ɚ" ? "ɚ" : "V") : /^[nŋ]$/.test(ph[i - 1].soundAtSpelling) ? "N" : "C";
    for (const key of [`${win} ${cls}/${pos}`, `all ${pos}`]) {
      const e = t.get(key) ?? [0, 0, 0]; e[0]++; e[1] += px; if (/x/.test(sp.units[i].selected)) e[2]++; t.set(key, e);
    }
  }
}
console.log("context        sites  draw's x (sum)  kept x");
for (const [k, [n, e, x]] of [...t].sort()) console.log(k.padEnd(14), String(n).padStart(4), e.toFixed(1).padStart(8), `(${(100 * e / n).toFixed(0)}%)`, String(x).padStart(5), `(${(100 * x / n).toFixed(0)}%)`);
