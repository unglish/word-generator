import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { createGenerator, createSeededRng, englishConfig } = await import(pathToFileURL(resolve('src/index.ts')).href);
for (const rootEngine of ['legacy-weighted', 'joint-rime-onset']) {
  const { generateWord } = createGenerator({ ...englishConfig, rootEngine });
  const digest = createHash('sha256');
  let count = 0;
  for (const mode of ['lexicon', 'text']) {
    for (const morphology of [false, true]) {
      for (const syllableCount of [undefined, 1, 2, 3, 4, 5, 6, 7]) {
        const rand = createSeededRng(588100);
        for (let i = 0; i < 64; i++) {
          const word = generateWord({ mode, morphology, syllableCount, rand, trace: true });
          digest.update(JSON.stringify(word) + '\n');
          count++;
        }
      }
    }
  }
  console.log(rootEngine, count, digest.digest('hex'));
}
