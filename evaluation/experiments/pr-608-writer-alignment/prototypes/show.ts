import { readFileSync } from "node:fs";
const want = new Set(process.argv.slice(3));
for (const line of readFileSync(process.argv[2], "utf8").split("\n")) {
  if (!line) continue; const r = JSON.parse(line);
  if (want.has(r.spelling)) console.log(r.spelling.padEnd(16), r.pairs.map((p: any) => `${p.letters}=${p.sounds.join(" ")}`).join(" · "));
}
