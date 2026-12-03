import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const fromRepo = path => import(pathToFileURL(resolve(path)).href);
const { createGenerator, englishConfig, createSeededRng } = await fromRepo("src/index.ts");
const protocol = JSON.parse(readFileSync("evaluation/quality/protocol.json", "utf8"));
const profile = protocol.profiles.find(p => p.id === "lexicon-bare");
const [variant, stream, blocksArg, outDir] = process.argv.slice(2);
const seed = profile.seeds.development[Number(stream)];
const structures = {
  fitted: englishConfig.syllableStructure,
  unscheduled: { ...englishConfig.syllableStructure, letterLengthRelaxedAfter: undefined },
  raisedPeak: { ...englishConfig.syllableStructure, letterLengthTargets: { ...englishConfig.syllableStructure.letterLengthTargets, 1: [2,5,6,8] } }
};
const generator = createGenerator({ ...englishConfig, syllableStructure: structures[variant] });
const rand = createSeededRng(seed);
const blocks = [], witnesses = {};
for (let block = 0; block < Number(blocksArg); block++) {
  const counts = {}, outcomes = {};
  for (let i = 0; i < protocol.wordsPerReplicate; i++) {
    const word = generator.generateWord({ ...profile.options, rand, trace: true });
    if (word.syllables.length !== 1) continue;
    const length = word.written.clean.length;
    counts[length] = (counts[length] ?? 0) + 1;
    if (length > 3) continue;
    const selection = word.trace.selection;
    const outcome = selection.scheduledRelaxedAfter !== undefined ? 'scheduled' : selection.acceptedBy;
    const key = length + '-' + outcome;
    outcomes[key] = (outcomes[key] ?? 0) + 1;
    if (!(key in witnesses)) witnesses[key] = {
      drawIndex: block * protocol.wordsPerReplicate + i, spelling: word.written.clean,
      selection, stages: word.trace.stages
    };
  }
  blocks.push({ counts, outcomes });
}
writeFileSync(resolve(outDir, variant + '-' + seed + '.json'), JSON.stringify({ variant, seed, drawsPerBlock: protocol.wordsPerReplicate, blocks, witnesses }, null, 2) + '\n');
