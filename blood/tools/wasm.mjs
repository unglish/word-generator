/**
 * Runs the WebAssembly build: `node blood/tools/wasm.mjs <unglish.wasm> <config.json> <first seed> <count> [time]`
 * prints words in the command line's format, or with `time` the milliseconds to load and the nanoseconds per word.
 */
import { readFileSync } from "node:fs";
const [wasm, config, first, count, time] = process.argv.slice(2);
const { instance } = await WebAssembly.instantiate(readFileSync(wasm), {});
const lib = instance.exports;
lib.__wasm_call_ctors?.();

const copyIn = (bytes) => {
  const at = lib.blood_alloc(bytes.length, 16) >>> 0;
  new Uint8Array(lib.memory.buffer).set(bytes, at);
  return at;
};
const json = readFileSync(config);
const jsonAt = copyIn(json);
const room = 200 * Number(count) + 1;
const outAt = lib.blood_alloc(room, 16) >>> 0;
const words = (from, n) => {
  const used = lib.unglish_words(jsonAt, json.length, from, n, outAt, room) >>> 0;
  if (n > 0 && used === 0) throw new Error("no words: bad config or not enough room");
  return new Uint8Array(lib.memory.buffer, outAt, used);
};

if (time) {
  words(0, 20_000);
  const lap = (n) => { const start = performance.now(); words(20_000, n); return performance.now() - start; };
  const load = lap(0);
  console.log(`${load.toFixed(0)} ${(((lap(Number(count)) - load) * 1e6) / Number(count)).toFixed(0)}`);
} else process.stdout.write(words(Number(first), Number(count)));
