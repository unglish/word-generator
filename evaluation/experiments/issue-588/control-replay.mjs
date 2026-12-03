import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const protocol = JSON.parse(readFileSync("evaluation/quality/protocol.json", "utf8"));
await import(pathToFileURL(resolve("src/core/engines/sound-first.ts")));
const { createGenerator, createSeededRng, englishConfig } =
  await import(pathToFileURL(resolve("src/index.ts")));

for (const rootEngine of ["sound-first", "joint-rime-onset", "legacy-weighted"]) {
  const { generateWord } = createGenerator({ ...englishConfig, rootEngine });
  const lengths = rootEngine === "sound-first" ? [1, 2] : [undefined, 1, 2, 3, 4, 5, 6, 7];
  for (const syllableCount of lengths) {
    const digest = createHash("sha256");
    let count = 0;
    for (const profile of protocol.profiles) {
      for (const seed of profile.seeds.development) {
        const rand = createSeededRng(seed);
        for (let i = 0; i < 64; i++) {
          const word = generateWord({ ...profile.options, syllableCount, rand, trace: true });
          digest.update(JSON.stringify(word) + "\n");
          count++;
        }
      }
    }
    console.log(rootEngine, syllableCount ?? "auto", count, digest.digest("hex"));
  }
}
