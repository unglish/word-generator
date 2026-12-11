// Counts #514 joins in a dump made by scratchpad/tools/dump.mts.
// Usage: node analyze.mjs <dump.jsonl> [label]
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const BANNED = new Set(["s", "z", "ʒ", "t", "p", "g", "k", "θ", "tʃ"]);
const DIGRAPH_LETTERS = new Set(["s", "c", "t", "p", "g"]);

export async function analyze(path) {
  const rl = createInterface({ input: createReadStream(path) });
  const out = {
    words: 0, errors: 0,
    rootJoinsH: {}, // coda sound -> count of root-internal C.h joins
    bannedJoinWords: 0,
    falseDigraphs: {}, // letters -> count (coda letter + h adjacent in root spelling)
    falseDigraphWords: 0,
    mergedWords: 0, // θ/tʃ + h
    rootOnsets: 0, rootHOnsets: 0, rootMedialOnsets: 0, rootMedialH: 0,
    prefixH: {}, // prefix -> words whose root starts with /h/
    prefixWords: {},
  };
  for await (const line of rl) {
    const r = JSON.parse(line);
    if (r.error) { out.errors++; continue; }
    out.words++;
    const root = r.root;
    // gs aligns one entry per root phoneme (checked by probe-gs.mjs).
    const emitted = r.gs.map(g => g.slice(g.indexOf(">") + 1));
    let k = 0;
    const lastCodaIdx = [], onsetIdx = [];
    for (const s of root) {
      onsetIdx.push(k);
      k += s.o.length + s.n.length + s.c.length;
      lastCodaIdx.push(s.c.length ? k - 1 : -1);
    }
    let banned = false, digraph = false, merged = false;
    root.forEach((s, j) => {
      if (s.o.length) {
        out.rootOnsets++;
        if (s.o[0] === "h") out.rootHOnsets++;
        if (j > 0) { out.rootMedialOnsets++; if (s.o[0] === "h") out.rootMedialH++; }
      }
      if (j === 0 || s.o[0] !== "h") return;
      const coda = root[j - 1].c.at(-1);
      if (!coda) return;
      out.rootJoinsH[coda] = (out.rootJoinsH[coda] ?? 0) + 1;
      if (BANNED.has(coda)) banned = true;
      if (coda === "θ" || coda === "tʃ") merged = true;
      const letters = emitted[lastCodaIdx[j - 1]];
      const last = letters.at(-1);
      if (DIGRAPH_LETTERS.has(last) && emitted[onsetIdx[j]].startsWith("h")) {
        const key = `${last}h`;
        out.falseDigraphs[key] = (out.falseDigraphs[key] ?? 0) + 1;
        digraph = true;
      }
    });
    if (banned) out.bannedJoinWords++;
    if (digraph) out.falseDigraphWords++;
    if (merged) out.mergedWords++;
    if (r.pre) {
      out.prefixWords[r.pre] = (out.prefixWords[r.pre] ?? 0) + 1;
      if (root[0].o[0] === "h") out.prefixH[r.pre] = (out.prefixH[r.pre] ?? 0) + 1;
    }
  }
  return out;
}

if (process.argv[2]) {
  const res = await analyze(process.argv[2]);
  console.log(JSON.stringify({ label: process.argv[3] ?? process.argv[2], ...res }));
}
