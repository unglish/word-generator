// Counts of spellings pooled brings back that read badly: root-start `gne` for n, `ge` for zh before a consonant, inside `wo` for oo, `is` for ee.
import { readFileSync } from "node:fs";
const S = new URL("../", import.meta.url).pathname;
const load = (fs: string[]) => fs.flatMap((f) => readFileSync(S + f, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l).x));
const arms = { main: load([0, 1, 2, 3].map((i) => `verify/parts/main-${i}.jsonl`)), perKey: load([0, 1, 2, 3].map((i) => `verify/parts/branch-${i}.jsonl`)), pooled: load([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `pooled/parts/branch-${i}.jsonl`)) };
const sole = (x: any, g: any) => (g[1].length === 1 ? x.snd[g[1][0]] : undefined);
const tests: Record<string, (x: any) => boolean> = {
  "root-start gne for n": (x) => x.grp[0]?.[0] === "gne" && sole(x, x.grp[0])?.[0] === "n",
  "ge for zh before a consonant": (x) => x.grp.some((g: any) => g[0] === "ge" && sole(x, g)?.[0] === "ʒ" && x.snd[g[1][0] + 1] && x.snd[g[1][0] + 1][2] !== "n"),
  "wo for oo, not at root end": (x) => x.grp.some((g: any) => g[0] === "wo" && sole(x, g)?.[0] === "u" && !g[1].includes(x.snd.length - 1)),
  "is for ee": (x) => x.grp.some((g: any) => g[0] === "is" && sole(x, g)?.[0] === "i:"),
};
for (const [name, t] of Object.entries(tests)) console.log(name, Object.entries(arms).map(([a, xs]) => `${a} ${xs.filter(t).length}`).join(", "));
