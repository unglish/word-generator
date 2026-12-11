// Pairs before/after dumps by seed. Usage: node pair.mjs <before.jsonl> <after.jsonl> [examples]
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
const BANNED = new Set(["s", "z", "ʒ", "t", "p", "g", "k", "θ", "tʃ"]);
const hasBanned = (root) => root.some((s, j) => j > 0 && s.o[0] === "h" && BANNED.has(root[j - 1].c.at(-1)));
const [beforePath, afterPath, nEx = "24"] = process.argv.slice(2);
const a = createInterface({ input: createReadStream(beforePath) })[Symbol.asyncIterator]();
const b = createInterface({ input: createReadStream(afterPath) })[Symbol.asyncIterator]();
let words = 0, changed = 0, changedWithJoin = 0, changedWithoutJoin = 0, joinWords = 0, joinUnchanged = 0;
const hFate = { hKept: 0, hLost: 0 };
const examples = [], other = [];
for (;;) {
  const [x, y] = [await a.next(), await b.next()];
  if (x.done || y.done) break;
  const p = JSON.parse(x.value), q = JSON.parse(y.value);
  if (p.seed !== q.seed) throw new Error("seed mismatch");
  words++;
  const join = hasBanned(p.root);
  if (join) joinWords++;
  const diff = p.w !== q.w || p.ipa !== q.ipa;
  if (diff) { changed++; join ? changedWithJoin++ : changedWithoutJoin++; }
  if (join && !diff) joinUnchanged++;
  if (join && diff) {
    q.root.some((s, j) => j > 0 && s.o[0] === "h") || q.root[0].o[0] === "h" ? hFate.hKept++ : hFate.hLost++;
    if (examples.length < Number(nEx) && p.seed % 7 === 0) examples.push(`${p.seed}\t${p.w} /${p.ipa}/ -> ${q.w} /${q.ipa}/`);
  }
  if (!join && diff && other.length < 6) other.push(`${p.seed}\t${p.w} /${p.ipa}/ -> ${q.w} /${q.ipa}/`);
}
console.log(JSON.stringify({ words, changed, changedWithJoin, changedWithoutJoin, joinWords, joinUnchanged, ...hFate }));
console.log(examples.join("\n"));
if (other.length) console.log("changed without a final banned join:\n" + other.join("\n"));
