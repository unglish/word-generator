/**
 * Scratch check, not part of the repository.
 *
 * The fitted draw throws when the table has no pattern for a root's length, so this sweeps
 * every engine over plain, forced-length and no-morphology calls and counts what it sees:
 * a throw, a root with no primary or more than one, a missing or wrong trace record, and a
 * traced word that differs from the untraced one.
 *
 *   bun sweep.ts REPO FIRST_SEED COUNT OUT.json
 */
import { writeFileSync } from "node:fs";
const [REPO, FIRST, COUNT, OUT] = process.argv.slice(2);
const api = await import(`${REPO}/src/index.ts`);
await import(`${REPO}/src/core/engines/sound-first.ts`);
const first = Number(FIRST), count = Number(COUNT);
const level = (stress: string | undefined) => (stress === "ˈ" ? "P" : stress === "ˌ" ? "S" : "U");
const report: Record<string, Record<string, number | string>> = {};
for (const engine of ["default", "legacy-weighted", "sound-first"]) {
  const generator = api.createGenerator(engine === "default" ? api.englishConfig : { ...api.englishConfig, rootEngine: engine });
  const tally: Record<string, number | string> = {};
  const bump = (key: string, example?: string) => {
    tally[key] = ((tally[key] as number) ?? 0) + 1;
    if (example && !tally[`first ${key}`]) tally[`first ${key}`] = example;
  };
  for (let k = 0; k < count; k++) {
    const seed = first + k;
    const variants: [string, Record<string, unknown>][] = [
      ["plain", { seed }],
      ["forced", { seed, syllableCount: 1 + (k % 7) }],
      ["no morphology", { seed, morphology: false }],
    ];
    for (const [name, options] of variants) {
      let word: any;
      try {
        word = generator.generateWord({ ...options, trace: true });
      } catch (error) {
        bump(`${name}: threw`, `${seed}: ${String((error as Error).message).slice(0, 160)}`);
        continue;
      }
      bump(`${name}: words`);
      const root = word.lexical.root.map((s: any) => level(s.stress)).join("");
      bump(`root syllables ${root.length}`);
      const primaries = root.split("P").length - 1;
      if (primaries !== 1) bump(`${name}: root with ${primaries} primaries`, `${seed} ${word.written.clean} ${root}`);
      const drawn = word.trace.fittedStress;
      if (root.length >= 2 && !drawn) bump(`${name}: no fittedStress on a longer root`, `${seed} ${word.written.clean}`);
      if (root.length < 2 && drawn) bump(`${name}: fittedStress on a one-syllable root`, `${seed} ${word.written.clean}`);
      if (drawn && drawn.pattern.length !== root.length) bump(`${name}: pattern length differs from root`, `${seed} ${word.written.clean} ${drawn.pattern} ${root}`);
      if (drawn && !(drawn.probability > 0 && drawn.probability <= 1)) bump(`${name}: probability out of range`, `${seed} ${drawn.probability}`);
      if (drawn && drawn.pattern !== root) bump(`${name}: root stress differs from the drawn pattern`, `${seed} ${word.written.clean} drew ${drawn.pattern} root ${root}`);
      if (word.trace.stressWeight) bump(`${name}: rule trace present`, `${seed}`);
      if (k % 10 === 0) {
        const { trace: _trace, ...plain } = word;
        const again = generator.generateWord(options);
        if (JSON.stringify(plain) !== JSON.stringify(again)) bump(`${name}: traced differs from untraced`, `${seed} ${word.written.clean} ${again.written.clean}`);
        else bump(`${name}: traced equals untraced`);
      }
    }
  }
  report[engine] = tally;
}
writeFileSync(OUT, JSON.stringify({ first, count, report }, null, 1));
console.log(JSON.stringify(report, null, 1));
