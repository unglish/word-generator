importScripts('./unglish-worker.js');

function add(counts, key) {
  counts[key] = (counts[key] || 0) + 1;
}

/** Counts every run of n letters a to z in a lower-case word. */
function addRuns(counts, word, n) {
  for (let i = 0; i <= word.length - n; i++) {
    const run = word.slice(i, i + n);
    if (/^[a-z]+$/.test(run)) add(counts, run);
  }
}

// Generates words `start` to `end - 1` and sends back only counts. The page adds them up.
onmessage = function(e) {
  const { start, end, seedStart, morphology, diagnostics } = e.data;
  const traceStride = Math.max(1, Math.round(100 / diagnostics.traceSamplePercent)); // Infinity for 0%
  const counts = {
    letters: {}, bigrams: {}, trigrams: {}, sounds: {}, letterLengths: {}, soundLengths: {},
    traced: { words: 0 }, structuralEvents: {}, repairRules: {}, morphologyTemplates: {},
  };

  for (let i = start; i < end; i++) {
    const shouldTrace = diagnostics.enabled && i % traceStride === 0;
    const seed = seedStart === null ? undefined : seedStart + i;
    const w = self.unglish.generateWord({ seed, morphology, trace: shouldTrace });

    const written = w.written.clean;
    const lower = written.toLowerCase();
    add(counts.letterLengths, written.length);
    addRuns(counts.letters, lower, 1);
    addRuns(counts.bigrams, lower, 2);
    addRuns(counts.trigrams, lower, 3);

    const sounds = w.syllables.flatMap(s => [...s.onset, ...s.nucleus, ...s.coda]);
    add(counts.soundLengths, sounds.length);
    for (const p of sounds) add(counts.sounds, p.sound);

    if (shouldTrace) {
      const { structural, repairs, morphology } = w.trace;
      counts.traced.words++;
      for (const { event } of structural) add(counts.structuralEvents, event);
      for (const { rule } of repairs) add(counts.repairRules, rule);
      if (morphology) add(counts.morphologyTemplates, morphology.template);
    }
  }

  postMessage({ start, end, counts });
};
