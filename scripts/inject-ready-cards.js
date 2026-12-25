#!/usr/bin/env node

import fs from 'fs';
import { fileURLToPath } from 'url';

import { haikuCard, paragraphCard, sentenceCard, singleCard, sloganCard, wordListOptions } from '../demo/cards.js';
import { english, lexiconInSteps, write } from '../demo/wordList.js';

// The page with these cards still fits in the first 14 KB a server sends without waiting for an answer.
const COUNTS = { singles: 100, slogans: 100, sets: 20 };
const EMPTY = '<script type="application/json" id="ready-cards"></script>';

/** What the page's own code would show with Include affixes on, if its random numbers started from `seed`. */
function withSeed({ createSeededRng }, seed, makeCard) {
  const { random } = Math;
  Math.random = createSeededRng(seed);
  try {
    return makeCard();
  } finally {
    Math.random = random;
  }
}

function makeSet(generator) {
  const steps = lexiconInSteps(wordListOptions(generator, true));
  let step;
  do step = steps.next(); while (!step.done);
  const [haiku, sentence, paragraph] = [haikuCard, sentenceCard, paragraphCard]
    .map(makeCard => makeCard({ english, write }, step.value));
  return { haiku, sentence, paragraph };
}

/** The first cards for the home page. Card number n of each list is made with seed n. */
export function makeReadyCards(generator, counts = COUNTS) {
  const make = (count, makeCard) => Array.from({ length: count }, (_, seed) => withSeed(generator, seed, makeCard));
  return {
    singles: make(counts.singles, () => singleCard(generator, true)),
    slogans: make(counts.slogans, () => sloganCard(generator, true)),
    sets: make(counts.sets, () => makeSet(generator)),
  };
}

export function injectReadyCards(html, readyCards) {
  if (html.split(EMPTY).length !== 2) throw new Error(`The home page needs exactly one ${EMPTY}`);
  const json = JSON.stringify(readyCards).replaceAll('<', '\\u003c');
  return html.replace(EMPTY, () => EMPTY.replace('><', () => `>${json}<`));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = new URL('../dist-demo/index.html', import.meta.url);
  const readyCards = makeReadyCards(await import('../dist/index.js'));
  fs.writeFileSync(page, injectReadyCards(fs.readFileSync(page, 'utf-8'), readyCards));
  console.log(`✓ Injected ready-made cards: ${Object.entries(readyCards).map(([name, list]) => `${list.length} ${name}`).join(', ')}`);
}
