// Project a pinned development capture. Run with node --import tsx from the generator checkout.
import { createHash } from 'node:crypto';
import { createWriteStream } from 'node:fs';
import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pathToFileURL } from 'node:url';
import { createGzip } from 'node:zlib';
const [capture, output] = process.argv.slice(2);
const fromRepo = (path) => import(pathToFileURL(resolve(path)).href);
const {readRun, readCapturedDraws} = await fromRepo('evaluation/quality/capture.ts');
const {loadSurfaceScorer, loadReference, projectSurface} = await fromRepo('evaluation/quality/uci/reference.ts');
const {wordStrata} = await fromRepo('evaluation/quality/metrics.ts');
const {manifest} = await readRun(capture);
if (manifest.cohort !== 'development') throw new Error('Development captures only');
const [guide, reference] = await Promise.all([loadSurfaceScorer(), loadReference()]);
const readings = new Map(reference.spellings.map((word, i) => [word, reference.rows[i].join(' ')]));
const fingerprint = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex').slice(0, 24);
async function* project() {
  for (const profile of manifest.protocol.profiles) for (const seed of profile.seeds.development) {
    for await (const {drawIndex,word} of readCapturedDraws(capture, manifest, profile.id, seed)) {
      const {trace:t, written, pronunciation:ipa} = word;
      const s=t.selection, m=t.morphology, p=projectSurface(word), metrics={};
      if (p.kind === 'projected') {
        const uci=guide.scorer.score(p.phones), tri=guide.trigram.score(p.phones);
        Object.assign(metrics,{unigram:uci.unigram.percentile, bigram:uci.bigram.percentile, trigram:tri.percentile,
          rare:guide.membership.rarePairs(p.phones).length>0, realPhone:guide.membership.isReferencePronunciation(p.phones),
          dictionaryReading:readings.has(written.clean) ? readings.get(written.clean)===p.phones.join(' ') : null});
      }
      const raw=t.stages.find(s=>s.name==='engineDraws')?.after;
      if (!raw) throw new Error('Missing engine draw snapshot');
      const repaired=t.stages.filter(s=>s.name.startsWith('repair') && JSON.stringify(s.before)!==JSON.stringify(s.after)).map(s=>s.name);
      const budget=t.spellingBudgets ?? [];
      const shape=raw.map(s=>[s.onset.length,s.coda.length]);
      yield JSON.stringify({profile:profile.id,seed,drawIndex,key:t.random.key,word:written.clean,ipa,
        rootSyl:word.lexical.root.length, affix:wordStrata(word).affixedWords, morphPlan:m ? [m.template,m.prefix??null,m.suffix??null,m.syllableReduction] : null,
        targetSyllables:t.syllableCount,targetPhones:t.targetPhonemeCount, winner:s.selectedAttempt,attempts:s.attemptsExecuted,
        fallback:s.status==='fallback',exact:s.acceptedBy==='exact',raw:fingerprint(raw),shape,
        stress:word.lexical.root.map(s=>s.stress??'-').join(''),stageRepairs:repaired,budgetInfeasible:budget.some(b=>b.status==='infeasible'),
        boundaryTrace:!!(t.interludePlan && t.derivedBoundaries),realSpelling:readings.has(written.clean),...metrics})+'\n';
    }
    console.error(profile.id, seed);
  }
}
await pipeline(Readable.from(project()),createGzip({level:4}),createWriteStream(output,{flags:'wx'}));
