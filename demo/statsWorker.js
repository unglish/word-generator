importScripts('./unglish-worker.js');

onmessage = function(e) {
  if (e.data.action === 'generateStats') {
    const { count, seedStart, morphology, diagnostics: { enabled: diagnosticsEnabled, traceSamplePercent } } = e.data;
    const traceStride = traceSamplePercent > 0 ? Math.max(1, Math.round(100 / traceSamplePercent)) : Infinity;
    const PROGRESS_EVERY = 10000;
    const words = [];
    const phonemes = [];
    const structuralEventCounts = {};
    const repairRuleCounts = {};
    const morphologyTemplateCounts = {};
    let tracedWords = 0;
    for (let i = 0; i < count; i++) {
      const shouldTrace = diagnosticsEnabled && (i % traceStride === 0);
      const options = { morphology };
      if (seedStart !== null) options.seed = seedStart + i;
      if (shouldTrace) options.trace = true;
      const w = self.unglish.generateWord(options);
      words.push(w.written.clean);
      const sounds = w.syllables.flatMap(function(s) {
        return [].concat(s.onset, s.nucleus, s.coda).map(function(p) {
          return p.sound;
        });
      });
      phonemes.push(sounds);

      if (shouldTrace && w.trace) {
        tracedWords++;

        for (const evt of w.trace.structural || []) {
          structuralEventCounts[evt.event] = (structuralEventCounts[evt.event] || 0) + 1;
        }

        for (const rep of w.trace.repairs || []) {
          repairRuleCounts[rep.rule] = (repairRuleCounts[rep.rule] || 0) + 1;
        }

        if (w.trace.morphology && w.trace.morphology.template) {
          const tpl = w.trace.morphology.template;
          morphologyTemplateCounts[tpl] = (morphologyTemplateCounts[tpl] || 0) + 1;
        }
      }

      if ((i + 1) % PROGRESS_EVERY === 0 && (i + 1) < count) {
        postMessage({ type: 'progress', done: i + 1, total: count });
      }
    }
    postMessage({
      type: 'stats',
      words: words,
      phonemes: phonemes,
      diagnostics: diagnosticsEnabled ? {
        traceSamplePercent,
        tracedWords,
        totalWords: count,
        structuralEventCounts,
        repairRuleCounts,
        morphologyTemplateCounts,
      } : null,
    });
  }
};
