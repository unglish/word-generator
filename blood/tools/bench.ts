/**
 * The TypeScript side of the Blood port's `bench` command, with the same seeds and warm-up:
 * `node blood/tools/bench.ts <dist/index.js> <count>` prints the milliseconds to load and the nanoseconds per word.
 */
import { pathToFileURL } from "node:url";

const [path, count] = process.argv.slice(2);
const started = process.hrtime.bigint();
const { createGenerator, englishConfig } = await import(pathToFileURL(path).href);
const generator = createGenerator(englishConfig);
const loaded = (process.hrtime.bigint() - started) / 1_000_000n;
const WARM_UP = 20_000;
let letters = 0;
for (let seed = 0; seed < WARM_UP; seed++) letters += generator.generateWord({ seed }).written.clean.length;
const start = process.hrtime.bigint();
for (let seed = WARM_UP; seed < WARM_UP + Number(count); seed++) letters += generator.generateWord({ seed }).written.clean.length;
const taken = process.hrtime.bigint() - start;
if (letters === 0) throw new Error("no words");
console.log(`${loaded} ${taken / BigInt(count)}`);
