/**
 * What the voice page needs to know about a word: its spelling, the pronunciation it shows (`ipa`)
 * and the one its voice speaks (`narrow`, see docs/narrow-ipa.md). The page makes its words with this
 * function, and so does the build when it makes the first ones (scripts/inject-ready-words.js).
 */
export function makeWord({ generateWord, toNarrowPronunciation }, options) {
  const word = generateWord(options);
  return { written: word.written.clean, ipa: word.pronunciation, narrow: toNarrowPronunciation(word) };
}
