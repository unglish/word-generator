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
const PROGRESS_INTERVAL_MS = 200;

onmessage = function(e) {
  if (e.data.action === 'findCommonWords') {
    findCommonWords(e.data.morphology);
  }
};

// One of the race's workers: the page runs several and merges what they find,
// so each reports its own count and every target it finds, and runs until the
// page stops it.
function findCommonWords(morphology) {
  const targets = new Set(commonWords.filter(word => morphology || word !== AFFIXED_ONLY));
  postMessage({ type: 'wordList', words: [...targets] });

  const foundWords = new Set();
  let iterations = 0;
  let nextProgress = performance.now() + PROGRESS_INTERVAL_MS;

  while (foundWords.size < targets.size) {
    iterations++;
    const generatedWord = self.unglish.generateWord({ morphology }).written.clean.toLowerCase();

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
