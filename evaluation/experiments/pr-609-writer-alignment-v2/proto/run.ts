// usage: bun run.ts <name> <out.tsv>   name: none|P1|P2|P3|P4
import { writeFileSync } from "node:fs";
const R = "../../../..";
const { loadWriterRoots } = await import(`${R}/evaluation/corpus/writer-roots.ts`);
const { rootSounds, alignRoots } = await import(`${R}/evaluation/corpus/writer-alignment-corpus.ts`);
const { graphemes } = await import(`${R}/src/elements/graphemes/index.ts`);
const { englishDoublingRealizations } = await import(`${R}/src/elements/graphemes/doubling.ts`);
import { fitProto, type ProtoOptions } from "./aligner.ts";
const C = process.env.WRITER_CORPUS ?? "corpus";
const [name, out] = process.argv.slice(2);
const inventory = new Set<string>(graphemes.map((g: any) => `${g.form}\t${g.phoneme}`));
for (const d of englishDoublingRealizations) inventory.add(`${d.to}\t${d.phoneme}`);
const OPTIONS: Record<string, ProtoOptions> = {
  none: {},
  P1: { pairSpan: true },
  P2: { letterGaps: true },
  P3: { pairSpan: true, letterGaps: true },
  P4: { inventory, inventoryFloor: Number(process.env.FLOOR ?? 0.1) },
  P5: { pairSpan: true, letterGaps: true, inventory, inventoryFloor: Number(process.env.FLOOR ?? 0.1) },
};
const roots = await loadWriterRoots(`${C}/dl/cmudict.dict`, `${C}/root.json`);
const inputs = roots.usable.map(rootSounds);
const t0 = performance.now();
const model = fitProto(inputs, OPTIONS[name]);
const { aligned, unaligned } = alignRoots(inputs, model as any);
writeFileSync(out, aligned.map((r: any) => r.spelling + "\t" + r.pairs.map((p: any) => `${p.letters}=${p.sounds.map((s: any) => s.sound).join(" ")}`).join("|")).join("\n") + "\n");
console.error(JSON.stringify({ name, aligned: aligned.length, unaligned: unaligned.map((u: any) => u.spelling), seconds: ((performance.now() - t0) / 1000).toFixed(1) }));
