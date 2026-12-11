import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
const rl = createInterface({ input: createReadStream(process.argv[2]) });
let n = 0, mismatch = 0; const ex = [];
for await (const line of rl) {
  const r = JSON.parse(line); if (r.error) continue; n++;
  const phon = r.root.flatMap(s => [...s.o, ...s.n, ...s.c]);
  const gsP = r.gs.map(g => g.slice(0, g.indexOf(">")));
  if (phon.join(" ") !== gsP.join(" ")) { mismatch++; if (ex.length < 5) ex.push([phon.join(" "), gsP.join(" "), r.w]); }
}
console.log({ n, mismatch, ex });
