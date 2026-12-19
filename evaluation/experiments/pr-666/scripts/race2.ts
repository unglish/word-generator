import { generateWord } from "../../../../src/index.ts";
const [start, end] = [Number(process.argv[2]), Number(process.argv[3])];
const strip = (p: string) => p.replace(/[ˈˌ.ʰ]/g, "");
const want = new Map([["only", "əʊnli:"], ["also", "ɔlsəʊ"]]);
for (let seed = start; seed < end && want.size; seed++) {
  const w = generateWord({ seed, morphology: true });
  const r = want.get(w.written.clean);
  if (r && strip(w.pronunciation) === r) { console.log(JSON.stringify({ seed, clean: w.written.clean, pron: w.pronunciation })); want.delete(w.written.clean); }
}
console.log("done", start, end, [...want.keys()].join(","));
