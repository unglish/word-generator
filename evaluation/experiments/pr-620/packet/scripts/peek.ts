// Letter groups per sound for given seeds, trigram config, from the trace's base spelling.
//   REPO=<checkout> bun peek.ts <seed> [<seed> ...]
const R = process.env.REPO!;
const { createGenerator, englishConfig } = await import(`${R}/src/index.ts`);
const doubling = { ...englishConfig.doubling }; delete (doubling as any).medialOnset;
const g = createGenerator({ ...englishConfig, writer: "fitted-pair-trigram", gapSpellings: [], doubling });
for (const seed of process.argv.slice(2).map(Number)) {
  const w = g.generateWord({ seed, trace: true }); const b = w.trace.baseSpelling;
  const units = b.units.map((u: any) => `${u.afterDoubling ?? u.selected}=${u.phoneIds.map((i: number) => b.phones[i].soundAtSpelling).join("+")}`);
  console.log(seed, w.written.clean, `/${w.pronunciation}/`, "root:", b.surface, "|", units.join(" "));
}
