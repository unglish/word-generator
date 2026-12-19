import { generateWord } from "../../../../src/index.ts";
const [start, end] = [Number(process.argv[2]), Number(process.argv[3])];
const want = new Set(["a", "i", "ferry", "into", "even", "only", "also", "any"]);
for (let seed = start; seed < end && want.size; seed++) {
  const w = generateWord({ seed, morphology: true });
  const c = w.written.clean;
  if (want.has(c)) { console.log(JSON.stringify({ seed, clean: c, pron: w.pronunciation })); if (c !== "a" && c !== "i") want.delete(c); }
}
console.log("done", start, end, [...want].join(","));
