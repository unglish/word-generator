// Print each unit (letters=sound) of the pair bigram's spelling of a generated word's root, for given seeds and config.
import { bigramConfig, createGenerator, createSeededRng, spell, writers } from "./common.ts";
const gen = createGenerator(bigramConfig);
for (const seed of process.argv.slice(2).map(Number)) {
  const w = gen.generateWord({ seed, trace: true });
  const sel = w.trace?.graphemeSelections ?? [];
  console.log(seed, w.written.clean, sel.map((s: any) => `${s.selected || "∅"}=${s.phoneme}`).join(" "));
}
