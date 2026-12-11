// Usage: node --import tsx ck-stats.mts <repoRoot> <rngSeed...>
// The medial /k/ figures that contextual-spelling.test.ts bounds, per root engine and rng seed.
const [repo, ...seeds] = process.argv.slice(2);
const { createGenerator, createSeededRng } = await import(`${repo}/src/index.ts`);
const { legacyEnglishConfig } = await import(`${repo}/src/test-support/legacy-english.ts`);
const NEAR = new Set(["b", "d", "f", "g", "h", "m", "n", "p"]);
for (const rootEngine of ["legacy-weighted", "joint-rime-onset"]) {
  for (const seed of seeds.map(Number)) {
    const { generateWord } = createGenerator({ ...legacyEnglishConfig, rootEngine });
    const rand = createSeededRng(seed);
    let medial = 0, alt = 0, pref = 0, prefAlt = 0, kh = 0, beforeT = 0, beforeTc = 0;
    for (let i = 0; i < 50_000; i++) {
      const { trace, lexical } = generateWord({ rand, trace: true });
      const base = trace!.baseSpelling!;
      const surface = new Map<number, string>();
      for (const { origin, text } of base.cells) {
        if (origin.kind === "rewrite") continue;
        surface.set(origin.unitId, (surface.get(origin.unitId) ?? "") + text);
      }
      for (const unit of base.units) {
        const phone = base.phones[unit.phoneIds[0]];
        const next = base.phones[phone.id + 1];
        if (phone.soundAtSpelling !== "k" || phone.segment !== "coda" || next?.segment !== "onset") continue;
        const written = surface.get(unit.id);
        const isAlt = written === "ck" || written === "k";
        medial++; if (isAlt) alt++;
        if (next.soundAtSpelling === "h") kh++;
        if (lexical!.root[phone.syllableIndex].coda.length === 1 && NEAR.has(next.soundAtSpelling)) { pref++; if (isAlt) prefAlt++; }
        if (next.soundAtSpelling === "t") { beforeT++; if (written === "c") beforeTc++; }
      }
    }
    console.log(JSON.stringify({ rootEngine, seed, medial, share: +(alt / medial).toFixed(4), pref, prefShare: +(prefAlt / pref).toFixed(3), kh, beforeT, tc: +(beforeTc / beforeT).toFixed(3) }));
  }
}
