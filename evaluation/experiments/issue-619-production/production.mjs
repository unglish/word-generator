import * as current from '../../src/index.ts';
import * as baseline from './src/index.ts';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual as same} from 'node:util';
import assert from 'node:assert/strict';
import {verifyBaseSpellingEvidence} from '../../src/core/spelling-evidence.ts';
const records=JSON.parse(readFileSync('fresh-cases.json'));
const a=baseline.createGenerator(baseline.englishConfig),b=current.createGenerator(current.englishConfig);
const profiles=JSON.parse(readFileSync('../../evaluation/quality/protocol.json')).profiles;
const seed=Number(process.argv[2]);
const equal=(l,r,what)=>{if(!same(l,r))throw Error(what)};
const root=w=>w.trace.graphemeSelections.map(g=>g.selected).join('');
function check(r,u){
 assert.equal(u.trace.random.key,r.key);
 assert.equal(u.trace.selection.selectedAttempt,r.i);
 assert.equal(u.trace.selection.acceptedBy,r.after);
 assert.equal(u.trace.selection.selected.score.letterPenalty,r.newPenalty);
 assert.equal(u.trace.selection.selected.letters,r.root.length);
 assert.equal(root(u),r.root);assert.equal(u.written.clean,r.new);
 assert.equal(u.pronunciation,r.ipa);
 equal(u.trace.graphemeSelections[0].weights,r.weights,'weights');
 verifyBaseSpellingEvidence(u.trace.baseSpelling,current.englishConfig);
}
if(!seed){
 for(const r of records){
  const opts=trace=>{const rand=current.createSeededRng(r.seed);for(let i=0;i<2*r.index;i++)rand();return {rand,trace,morphology:r.pop==='default'}};
  check(r,b.generateWord(opts(true)));
  assert.equal(b.generateWord(opts(false)).written.clean,r.new);
 }
 console.log('Confirmed 52 outputs, selected scores, weights, IPA, trace on and off.');
}else{
 const profile=profiles.find(p=>p.seeds.validation.includes(seed));
 const expected=new Map(records.filter(r=>r.seed===seed).map(r=>[r.index,r]));
 const x=baseline.createSeededRng(seed),y=current.createSeededRng(seed);
 let changed=0;
 for(let i=0;i<40000;i++){
  const w=a.generateWord({rand:x,trace:true,...profile.options});
  const u=b.generateWord({rand:y,trace:true,...profile.options});
  const label=seed+' '+i;
  assert.equal(w.trace.random.key,u.trace.random.key,label);
  assert.equal(w.trace.selection.selectedAttempt,u.trace.selection.selectedAttempt,label);
  assert.equal(w.trace.selection.attemptsExecuted,u.trace.selection.attemptsExecuted,label);
  assert.equal(w.pronunciation,u.pronunciation,label);
  const r=expected.get(i);
  if(r){
   assert.equal(w.written.clean,r.s);
   check(r,u);changed++;
   equal(w.lexical,u.lexical,label+' lexical');
   equal(w.syllables,u.syllables,label+' surface');
  }else{
   equal(w.written,u.written,label+' written');
   if(i<100||['kh','ph','pf'].includes(w.trace.graphemeSelections[0].selected))equal(w.trace,u.trace,label+' trace');
  }
 }
 assert.equal(changed,expected.size);
 console.log(seed,40000,changed);
}
