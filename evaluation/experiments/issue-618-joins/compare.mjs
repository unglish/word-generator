import * as base from './base/src/index.ts';
import * as candidate from './candidate/src/index.ts';
import { verifyBaseSpellingEvidence } from './candidate/src/core/spelling-evidence.ts';
import { writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [mode,startText,sizeText] = process.argv.slice(2);
assert(['joins','vowels'].includes(mode));
const start=Number(startText), size=Number(sizeText);
const results={start,size,base:{},candidate:{},changes:{},examples:[]};
const add=(obj,k,n=1)=>obj[k]=(obj[k]??0)+n;
const sounds=ps=>ps.map(p=>p.sound).join('');
function count(w,stats,api){
  const t=w.trace, root=w.lexical.root;
  add(stats,t.selection.acceptedBy??'fallback');
  add(stats,'attempts',t.selection.attemptsExecuted);
  const parts=t.morphology?.realization?.emittedParts;
  if(parts) assert.equal(parts.map(p=>p.text).join(''),w.written.clean);
  const join=parts?.at(-1)?.role==='suffix' && parts.at(-1).text.startsWith('e')
      && parts.at(-2)?.role==='root' && parts.at(-2).text.endsWith('a');
  if(join)add(stats,'aeAcrossSuffix');
  if(w.written.clean.includes('ae'))add(stats,'aeAnywhere');
  let inside=false;
  for(let j=1;j<root.length;j++){
    const c=root[j-1].coda,o=root[j].onset;
    if(sounds(c)==='ŋk'){
      add(stats,'medial ŋk');
      add(stats,'ŋk.'+sounds(o));
      if(['ʃ','t'].includes(sounds(o)))assert(api.validateJunction(c,o,api.englishConfig));
    }
    if(c.at(-1)?.sound==='k' && o[0]?.sound==='tʃ')add(stats,'k.tʃ');
  }
  const phones=root.flatMap(s=>[...s.onset,...s.nucleus,...s.coda].map(p=>p.sound));
  for(let i=0;i+3<phones.length;i++){
    if(['n','ŋ'].includes(phones[i]) && phones[i+1]==='k' && phones[i+2]==='s')inside=true;
  }
  if(inside)add(stats,'rootsWithInternalNks');
  return Boolean(join);
}
function describe(w){
  const t=w.trace;
  return {word:w.written.clean,ipa:w.pronunciation,parts:t.morphology?.realization?.emittedParts.map(p=>p.text),
    attempt:t.selection.selectedAttempt,tries:t.selection.attemptsExecuted,via:t.selection.acceptedBy,
    letters:t.selection.selected.letters,penalty:t.selection.selected.score.letterPenalty,
    repairs:t.repairs.filter(r=>r.rule==='alternateMedialOnset'||r.rule==='repairAffixBoundaryNucleus')
      .map(({rule,before,after,detail})=>({rule,before,after,detail}))};
}
for(let seed=start;seed<start+size;seed++){
  const options={seed,trace:true},a=base.generateWord(options),b=candidate.generateWord(options);
  assert.equal(a.trace.random.key,b.trace.random.key);
  const ae=count(a,results.base,base);
  count(b,results.candidate,candidate);
  const changes=results.changes;
  for(const key of ['prefix','suffix'])assert.equal(a.trace.morphology?.[key],b.trace.morphology?.[key]);
  if(a.trace.selection.selectedAttempt!==b.trace.selection.selectedAttempt)add(changes,'winner');
  if(a.trace.selection.attemptsExecuted!==b.trace.selection.attemptsExecuted)add(changes,'retries');
  if(a.pronunciation!==b.pronunciation)add(changes,'pronunciation');
  const changed=a.written.clean!==b.written.clean || a.written.hyphenated!==b.written.hyphenated || a.pronunciation!==b.pronunciation;
  if(mode==='vowels' && seed-start<500){
    assert.deepEqual(base.generateWord({seed,morphology:false}),candidate.generateWord({seed,morphology:false}));
    add(changes,'unchangedBareControls');
  }
  if(!changed)continue;
  add(changes,'outputs');
  if(!ae)add(changes,'withoutOriginalAeJoin');
  if(mode==='vowels')assert(['ed','er','est','ery'].includes(b.trace.morphology.suffix));
  const {trace,...plain}=b;
  assert.deepEqual(candidate.generateWord({seed}),plain);
  assert.deepEqual(candidate.generateWord(options),b);
  verifyBaseSpellingEvidence(trace.baseSpelling,candidate.englishConfig);
  results.examples.push({seed,base:describe(a),candidate:describe(b)});
}
writeFileSync('sample-'+start+'.json',JSON.stringify(results,null,2)+'\n');
console.log(start,results.changes);
