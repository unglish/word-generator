import path from "node:path";
const [base, head] = process.argv.slice(2);
const b = await import(path.resolve(base, "src/index.ts"));
const h = await import(path.resolve(head, "src/index.ts"));
const rows: string[] = [];
for (const engine of ["joint-rime-onset", "legacy-weighted"]) {
  const gb = b.createGenerator({ ...b.englishConfig, rootEngine: engine });
  const presets: Record<string, () => unknown> = {
    "joint-rime-onset": () => h.createJointRimeOnsetEngine(h.englishJointRimeOnset),
    "legacy-weighted": () => h.createLegacyWeightedEngine(h.englishLegacyWeighted),
  };
  const gh = h.createGenerator(h.englishConfig, { rootEngine: presets[engine]() });
  for (const seed of [1, 42, 555, 2026, 90210]) {
    for (const mode of ["lexicon", "text"]) {
      const x = gb.generateWord({ seed, mode }); const y = gh.generateWord({ seed, mode });
      rows.push(`| ${engine} | ${seed} | ${mode} | ${x.written.clean} /${x.pronunciation}/ | ${y.written.clean} /${y.pronunciation}/ |`);
    }
  }
}
console.log(rows.join("\n"));
