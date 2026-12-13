import * as main from './baseline/src/index.ts';
import * as pilot from '../../src/index.ts';
import {verifyBaseSpellingEvidence} from '../../src/core/spelling-evidence.ts';
import {isDeepStrictEqual as same} from 'node:util';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const [profile,st,n]=process.argv.slice(2);
const start=+st,size=+n;
const rows=[],failures=[];
const counts={};const count=k=>counts[k]=(counts[k]??0)+1;
const keys=new Set();
const before=main.createGenerator(main.englishConfig),after=pilot.createGenerator(pilot.englishConfig);
const groups=w=>w.trace.graphemeSelections.map(g=>g.selected);
const root=w=>w.lexical.root;
const stem=w=>groups(w).join('');
const qual=w=>{const r=root(w),s=r.at(-1);return r.length>1&&!s.stress&&s.nucleus[0].sound==='i:'&&s.coda.length===1&&s.coda[0].sound==='k'};
function compare(seed){
 const opts=profile==='bare'?{seed,morphology:false}:{seed};
 const draw=g=>{let calls=0;const next=pilot.createSeededRng(seed);const word=g.generateWord({...opts,rand:()=>{calls++;return next()},trace:true});assert.equal(calls,2);return word};
 const a=draw(before), b=draw(after);
 const x=a.trace,y=b.trace;
 assert.equal(x.random.key,y.random.key);keys.add(x.random.key);
 assert(same(a.written,b.written),'written');assert(same(x.selection,y.selection),'selection');
 assert.equal(x.attempts,y.attempts);
 const candidate=qual(a)&&stem(a).endsWith('ic');
 if(qual(a)) count('long');
 if(qual(b)) count('afterLong');
 if(candidate) count('ic');
 if(qual(b)&&stem(b).endsWith('ic'))count('afterIc');
 const changed=a.pronunciation!==b.pronunciation;
 if(!changed){
  assert(same(a.lexical,b.lexical),'unchanged lexical');assert(same(a.syllables,b.syllables),'unchanged surface');
  if(candidate||seed%100===0)assert(same(x,y),'trace');
  if(candidate){
   if(!x.selection.acceptedBy)count('fallback');
   else if(root(a).at(-2).nucleus[0].sound==='ɪ')count('neighbor');
   else count('other kept');
  }
  return;
 }
 count('changed');count(x.morphology?.template??'bare');
 assert(candidate&&x.selection.acceptedBy);
 assert(same(groups(a),groups(b)),'groups');assert(same(x.morphology,y.morphology),'morphology');
 assert(same(x.structural,y.structural),'structural');
 assert(same(x.syllablePlans,y.syllablePlans),'plans');
 assert.deepEqual(x.repairs,y.repairs.filter(r=>r.rule!=='readUnstressedEnding'));
 assert.equal(y.repairs.filter(r=>r.rule==='readUnstressedEnding').length,1);
 assert.equal(y.stages.filter(s=>s.name==='readUnstressedEnding').length,1);
 assert.equal(y.graphemeSelections.at(-2).phoneme,'ɪ');
 assert.equal(verifyBaseSpellingEvidence(y.baseSpelling,pilot.englishConfig).version,1);
 assert.equal(verifyBaseSpellingEvidence(x.baseSpelling,main.englishConfig).version,1);
 assert.equal(a.lexical.rootSyllableStart,b.lexical.rootSyllableStart);
 const last=root(a).length-1,index=last+a.lexical.rootSyllableStart;
 for(const [s,t,i] of [[root(a),root(b),last],[a.lexical.syllables,b.lexical.syllables,index],[a.syllables,b.syllables,index]]){
  assert(!s[i].stress);assert.equal(s[i].nucleus[0].sound,'i:');assert.equal(t[i].nucleus[0].sound,'ɪ');
  const old=s[i].nucleus;s[i].nucleus=t[i].nucleus;assert.deepEqual(s,t);s[i].nucleus=old;
 }
 assert.notEqual(b.syllables[index-1]?.nucleus[0]?.sound,'ɪ');
 assert.notEqual(b.syllables[index+1]?.nucleus[0]?.sound,'ɪ');
 const ipa=a.pronunciation;
 assert(ipa.split('i:').some((_,i,parts)=>i!==parts.length-1&&parts.slice(0,i+1).join('i:')+'ɪ'+parts.slice(i+1).join('i:')===b.pronunciation));
 for(const [g,w] of [[main,a],[pilot,b]]){
  const {trace,...value}=w;assert.deepEqual(g.generateWord(opts),value);
  assert.deepEqual(g.generateWord({...opts,trace:true}),w);
 }
 rows.push({seed,key:x.random.key,word:a.written.clean,stem:stem(a),current:ipa,trial:b.pronunciation,template:x.morphology?.template??'bare',attempt:x.selection.selectedAttempt,via:x.selection.acceptedBy});
}
const seeds=Array.from({length:size},(_,i)=>start+i);
for(const seed of seeds){
 try{compare(seed)}catch(e){failures.push([seed,e.message.slice(0,250)]);if(failures.length>4)break}
}
console.log(profile,start,seeds.length,counts,failures);if(failures.length)process.exit(1);
assert.equal(keys.size,seeds.length);
const out=profile+'-'+start;writeFileSync(out+'.json',JSON.stringify({profile,start,size:seeds.length,counts,rows},null,2));
writeFileSync(out+'.keys',[...keys].join('\n')+'\n');
