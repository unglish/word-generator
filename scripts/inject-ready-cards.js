#!/usr/bin/env node

import fs from 'fs';
import { fileURLToPath } from 'url';

import { haikuCard, paragraphCard, sentenceCard, singleCard, sloganCard, wordListOptions } from '../demo/cards.js';
import { english, lexiconInSteps, write } from '../demo/wordList.js';
import { canGreet, injectJson, looksRude } from './lib/first-words.js';

// The page with these cards still fits in the first 14 KB a server sends without waiting for an answer.
const COUNTS = { singles: 100, slogans: 100, sets: 16 };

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

/** The haiku, sentence and paragraph of one word list, and its seed, so that the page can make the same list. */
function makeSet(generator, seed) {
  const steps = lexiconInSteps(wordListOptions(generator, true, seed));
  let step;
  do step = steps.next(); while (!step.done);
  const [haiku, sentence, paragraph] = [haikuCard, sentenceCard, paragraphCard]
    .map(makeCard => makeCard({ english, write }, step.value));
  return { seed, haiku, sentence, paragraph };
}

/**
 * The first cards for the home page, made with the seeds 0, 1, 2 and so on. Every visitor gets one of these,
 * so cards with a real or a rude word are left out. The words of the sentences are never real.
 */
export function makeReadyCards(generator, counts = COUNTS) {
  let fine;
  const watched = {
    ...generator,
    generateWord(options) {
      const word = generator.generateWord(options);
      fine &&= canGreet(word);
      return word;
    },
  };
  const make = (count, makeCard) => {
    const cards = [];
    for (let seed = 0; cards.length < count; seed++) {
      fine = true;
      const card = withSeed(generator, seed, () => makeCard(seed));
      if (fine) cards.push(card);
    }
    return cards;
  };
  return {
    singles: make(counts.singles, () => singleCard(watched, true)),
    slogans: make(counts.slogans, () => sloganCard(watched, true)),
    sets: make(counts.sets, seed => {
      const set = makeSet(generator, seed);
      fine = !looksRude([set.haiku.written, set.sentence, ...set.paragraph.texts].join(' '));
      return set;
    }),
  };
}

/** Puts the cards into the page, as one list for each button and one with the seeds of the sets. */
export function injectReadyCards(html, { singles, slogans, sets }) {
  const fromSets = ['seed', 'haiku', 'sentence', 'paragraph'].map(name => [name, sets.map(set => set[name])]);
  return injectJson(html, 'ready-cards', { single: singles, slogan: slogans, ...Object.fromEntries(fromSets) });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = new URL('../dist-demo/index.html', import.meta.url);
  const readyCards = makeReadyCards(await import('../dist/index.js'));
  fs.writeFileSync(page, injectReadyCards(fs.readFileSync(page, 'utf-8'), readyCards));
  const { singles, slogans, sets } = readyCards;
  console.log(`✓ Injected ${sets.length} sets of ready-made sentences and these words and slogans:`);
  console.log(`${singles.map(({ written }) => written).join(', ')}\n${slogans.join(', ')}`);
}
