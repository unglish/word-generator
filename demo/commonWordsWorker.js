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

const targets = new Set(commonWords);
const PROGRESS_INTERVAL_MS = 200;

onmessage = function(e) {
  if (e.data.action === 'findCommonWords') {
    findCommonWords();
  }
};

// One of the race's workers: the page runs several and merges what they find,
// so each reports its own count and every target it finds, and runs until the
// page stops it.
function findCommonWords() {
  if (typeof self.unglish === 'undefined' || typeof self.unglish.generateWord !== 'function') {
    postMessage({
      type: 'error',
      message: 'Unglish object or generateWord function is not available'
    });
    return;
  }

  const foundWords = new Set();
  let iterations = 0;
  let nextProgress = performance.now() + PROGRESS_INTERVAL_MS;

  while (foundWords.size < commonWords.length) {
    iterations++;
    const generatedWord = self.unglish.generateWord({
      morphology: true,
    }).written.clean.toLowerCase();

    if (targets.has(generatedWord) && !foundWords.has(generatedWord)) {
      foundWords.add(generatedWord);
      postMessage({ type: 'wordFound', word: generatedWord, iterations: iterations });
    }

    if ((iterations & 63) === 0 && performance.now() >= nextProgress) {
      nextProgress = performance.now() + PROGRESS_INTERVAL_MS;
      postMessage({ type: 'progress', iterations: iterations });
    }
  }

  postMessage({ type: 'progress', iterations: iterations });
}

// Send the list of common words to the main thread
postMessage({
  type: 'wordList',
  words: commonWords
});
