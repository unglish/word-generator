// Packet with variant columns: REPO=$PWD bun variants.ts ALIGNED.jsonl START
import { buildNgram, readAligned } from "./ngram.ts";
import { adapters, bigramConfig, createSeededRng, rootOf, show, soundsOf, spell, writers } from "./common.ts";
const [alignedPath, startArg] = process.argv.slice(2);
const start = Number(startArg ?? 604000);
const roots = readAligned(alignedPath);
const fallback = adapters.fittedPairBigramConfigFromLanguage(bigramConfig).fallback;
const bi = buildNgram(roots, 2, fallback), tri = buildNgram(roots, 3, fallback);
const lines = ["| # | Seed | Sounds | legacy | control | bigram, whole root | bigram, left to right | trigram, whole root |", "| ---: | ---: | --- | --- | --- | --- | --- | --- |"];
let mismatch = 0;
for (let i = 0; i < 48; i++) {
  const seed = start + 25 * i; const root = rootOf(seed); const sounds = soundsOf(root);
  const shipped = spell(writers.bigram, root, seed).written.clean;
  const scratch = bi(sounds, createSeededRng(seed), "whole").join("");
  if (scratch !== shipped) { mismatch++; console.error("MISMATCH", seed, shipped, scratch); }
  lines.push(`| ${i + 1} | ${seed} | /${show(root)}/ | ${spell(writers.legacy, root, seed).written.clean} | ${spell(writers.control, root, seed).written.clean} | ${shipped} | ${bi(sounds, createSeededRng(seed), "ltr").join("")} | ${tri(sounds, createSeededRng(seed), "whole").join("")} |`);
}
console.log(lines.join("\n"));
console.error({ mismatch });
