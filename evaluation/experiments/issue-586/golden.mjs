import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';

const [baseline, candidate, output] = process.argv.slice(2);
async function captures(root) {
  const { GOLDEN_ENGINES, captureGoldenOutput, serializeGoldenOutput } =
    await import(pathToFileURL(resolve(root,'src/test-support/golden-output.ts')));
  const map = new Map();
  for (const {id,fixture} of GOLDEN_ENGINES) {
    const data=captureGoldenOutput(id), bytes=readFileSync(fixture);
    assert.equal(serializeGoldenOutput(data),bytes.toString(),id+' fixture bytes must match this revision');
    map.set(id,{data,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
  return map;
}
const old=await captures(baseline), revised=await captures(candidate), engines=[];
for(const [engineId,before] of old) {
  const after=revised.get(engineId);
  const changes=[], stageChanges=[];
  let draws=0;
  for(const [i,b] of before.data.cases.entries()) {
    const a=after.data.cases[i];
    assert.deepEqual([b.name,b.mode,b.seed,b.morphology],[a.name,a.mode,a.seed,a.morphology]);
    assert.equal(a.words.length,b.words.length);
    if(!isDeepStrictEqual(b.stageDraws,a.stageDraws)) stageChanges.push({case:b.name,before:b.stageDraws,after:a.stageDraws});
    for(const [draw,word] of b.words.entries()) {
      assert.equal(a.words[draw].pronunciation,word.pronunciation);
      if(!isDeepStrictEqual(word,a.words[draw])) changes.push({case:b.name,seed:b.seed,draw,before:word,after:a.words[draw]});
      draws++;
    }
  }
  engines.push({engineId,draws,baselineFixture:before.sha256,candidateFixture:after.sha256,changes,stageChanges});
}
writeFileSync(output,JSON.stringify({engines},null,2)+'\n');
console.log(engines.map(e=>[e.engineId,e.draws,e.changes.length,e.stageChanges.length]));
