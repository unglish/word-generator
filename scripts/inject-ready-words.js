#!/usr/bin/env node

import fs from 'fs';
import { fileURLToPath } from 'url';

import { makeWord } from '../demo/vocal/words.js';
import { canGreet, injectJson } from './lib/first-words.js';

// For each position of the Include affixes switch. A word costs about 20 bytes once the page is compressed.
const COUNT = 100;

/**
 * The first words of the voice page, all spelled differently. They use the seeds 0, 1, 2 and so on.
 * Every visitor gets one of these, so real words and rude ones are left out.
 */
export function makeReadyWords(generator, count = COUNT) {
  const spellings = new Set();
  let seed = 0;
  const makeList = morphology => {
    const list = [];
    while (list.length < count) {
      const word = generator.generateWord({ seed: seed++, morphology });
      if (spellings.has(word.written.clean) || !canGreet(word)) continue;
      spellings.add(word.written.clean);
      list.push(makeWord({ ...generator, generateWord: () => word }));
    }
    return list;
  };
  return { withAffixes: makeList(true), withoutAffixes: makeList(false) };
}

export const injectReadyWords = (html, readyWords) => injectJson(html, 'ready-words', readyWords);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = new URL('../dist-demo/vocal.html', import.meta.url);
  const readyWords = makeReadyWords(await import('../dist/index.js'));
  fs.writeFileSync(page, injectReadyWords(fs.readFileSync(page, 'utf-8'), readyWords));
  console.log(`✓ Injected ready-made words, ${COUNT} with affixes and ${COUNT} without:`);
  for (const list of Object.values(readyWords)) console.log(list.map(({ written }) => written).join(', '));
}
