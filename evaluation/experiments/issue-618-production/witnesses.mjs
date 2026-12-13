import {generateWord as current} from './baseline/src/index.ts';
import {generateWord as trial} from '../../src/index.ts';
import {writeFileSync,readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const results=JSON.parse(readFileSync('totals.json'));
const seeds=[2605229,3031502,3017785,3002117,2614591,2616318,2607805,618289582,618126162,...results.default.examples.map(w=>w.seed),results.bare.examples[0].seed];
const reports=[];
for(const seed of seeds){
 const opts={seed,trace:true,morphology:seed<620500000};
 const a=current(opts),b=trial(opts);
 const stage=b.trace.stages.find(s=>s.name==='readUnstressedEnding');
 assert.deepEqual(a.trace.selection,b.trace.selection);
 assert.deepEqual(a.written,b.written);
 if(stage){
  assert.equal(stage.before.at(-1).nucleus[0],'i:');
  assert.equal(stage.after.at(-1).nucleus[0],'ɪ');
 }else assert.deepEqual(a,b);
 const r={seed,word:b.written.clean,old:a.pronunciation,now:b.pronunciation,key:b.trace.random.key,attempt:b.trace.selection.selectedAttempt,attempts:b.trace.selection.attemptsExecuted,template:b.trace.morphology?.template??'bare'};
 console.log(JSON.stringify(r));
 reports.push({...r,trace:b.trace,originalTrace:a.trace});
}
writeFileSync('witnesses.json',JSON.stringify(reports));
