importScripts('./unglish-worker.js');

const commonWords = [
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
  'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other',
  'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
  'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
  'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us'
];

// Needs the "-s" ending. A bare word with these sounds is always spelled "itz".
const AFFIXED_ONLY = 'its';
// How long to draw words before reporting progress and reading the page's messages.
const SLICE_MS = 200;

// One of the race's workers: the page runs several and merges what they find,
// so each reports its own count and every target it finds, and runs until the
// page stops it. The page passes on each find, so every worker can give up
// early on words that cannot be one of those still missing.
let options;
let missing;
let drawWord;
let iterations = 0;

onmessage = function(e) {
  if (e.data.action === 'findCommonWords') {
    options = { morphology: e.data.morphology };
    missing = new Set(commonWords.filter(word => options.morphology || word !== AFFIXED_ONLY));
    postMessage({ type: 'wordList', words: [...missing] });
    drawWord = self.createWordSearch(missing, options);
    findCommonWords();
  } else if (e.data.action === 'found') {
    strikeOff(e.data.word);
  }
};

function strikeOff(word) {
  if (missing.delete(word)) drawWord = self.createWordSearch(missing, options);
}

function findCommonWords() {
  const sliceEnd = performance.now() + SLICE_MS;
  while (missing.size && ((iterations & 63) || performance.now() < sliceEnd)) {
    iterations++;
    const word = drawWord();
    if (!word) continue;
    strikeOff(word);
    postMessage({ type: 'wordFound', word: word, iterations: iterations });
  }
  postMessage({ type: 'progress', iterations: iterations });
  if (missing.size) setTimeout(findCommonWords);
}
