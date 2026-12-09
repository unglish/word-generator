// Which letter-only detectors catch the listed odd trigram spellings. REPO=<repo> bun detect-listed.ts
const R = process.env.REPO!;
const { readSpellings } = await import(`${R}/evaluation/quality/uci/reference.ts`);
const spellings: string[] = await readSpellings();
const grams = (s: string, k: number) => { const m = `^${s}$`; return Array.from({ length: Math.max(0, m.length - k + 1) }, (_, i) => m.slice(i, i + k)); };
const count = (k: number) => { const c = new Map<string, number>(); for (const s of spellings) for (const g of new Set(grams(s, k))) c.set(g, (c.get(g) ?? 0) + 1); return c; };
const c3 = count(3), c4 = count(4);
const listed = "cousewled criteearn sosimed calvamipant lonwhal dinues potshle awrway hearchhow newrtern tranaerv".split(" ");
for (const w of listed) {
  const g3 = grams(w, 3).map((g) => [g, c3.get(g) ?? 0] as const), g4 = grams(w, 4).map((g) => [g, c4.get(g) ?? 0] as const);
  console.log(w.padEnd(12), "tri min:", g3.reduce((a, b) => b[1] < a[1] ? b : a), " 4g zero:", g4.filter((x) => x[1] === 0).map((x) => x[0]).join(","), " tri<5:", g3.filter((x) => x[1] < 5).map((x) => `${x[0]}=${x[1]}`).join(","), " 4g<3:", g4.filter((x) => x[1] < 3).map((x) => `${x[0]}=${x[1]}`).join(","));
}
