import * as main from './base/src/index.ts'
import * as trial from './candidate/src/index.ts'
import {verifyBaseSpellingEvidence} from './candidate/src/core/spelling-evidence.ts'
import {isDeepStrictEqual as same} from 'node:util'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const [mode,start,count]=process.argv.slice(2)
assert(['default','bare'].includes(mode))
const seeds=Array.from({length:+count},(_,i)=>i+Number(start))
const rows=[],totals={n:seeds.length,mode,start},add=k=>totals[k]=(totals[k]??0)+1
const groups=t=>t.graphemeSelections.map(g=>[g.selected,g.emitted])
const sounds=r=>r.flatMap(s=>[...s.onset,...s.nucleus,...s.coda].map(p=>p.sound)).join(' ')
for(const seed of seeds){
 try{
 const options=mode==='bare'?{seed,morphology:false}:{seed}
 const draw=api=>api.generateWord({...options,trace:true})
 const a=draw(main),b=draw(trial),x=a.trace,y=b.trace,r=a.lexical.root
 assert.equal(x.random.key,y.random.key)
 assert(same(a.written,b.written),'spelling');assert(same(x.selection,y.selection),'selection')
 if(!x.selection.acceptedBy)add('fallback')
 if(x.repairs.some(r=>r.rule==='readUnstressedEnding'))add('ending')
 const ik=sounds(r).startsWith('ɪ k')
 if(ik)add('ik')
 if(ik&&r[0].stress==='ˈ')add('primary')
 if(a.pronunciation===b.pronunciation){
  assert(same(a.lexical,b.lexical)&&same(a.syllables,b.syllables),'unchanged')
  if(ik||seed%200===0)assert(same(x,y),'unchanged trace')
  continue
 }
 assert(ik&&r.length===2&&r[0].stress==='ˈ'&&x.selection.acceptedBy)
 assert(!x.morphology?.prefix&&!x.morphology?.suffix)
 assert.equal(b.pronunciation,a.pronunciation.replace(/^ˈɪ/,'ˈɛ'))
 assert.equal(groups(x)[0][1],'e')
 assert.deepEqual(groups(x),groups(y))
 assert.deepEqual(x.morphology,y.morphology);assert.deepEqual(x.structural,y.structural)
 assert.deepEqual(x.repairs,y.repairs.filter(r=>r.rule!=='readStressedOpening'))
 assert.equal(y.repairs.filter(r=>r.rule==='readStressedOpening').length,1)
 for(const [old,rev] of [[r,b.lexical.root],[a.lexical.syllables,b.lexical.syllables],[a.syllables,b.syllables]]){
  assert.equal(old[0].nucleus[0].sound,'ɪ');assert.equal(rev[0].nucleus[0].sound,'ɛ')
  const copy=structuredClone(rev);copy[0].nucleus[0]=old[0].nucleus[0];assert.deepEqual(copy,old)
 }
 verifyBaseSpellingEvidence(y.baseSpelling,trial.englishConfig)
 const plain={...b};delete plain.trace;assert.deepEqual(plain,trial.generateWord(options))
 add('changed');add(r[0].coda.length?'coda':'onset')
 rows.push({seed,word:a.written.clean,old:a.pronunciation,new:b.pronunciation})
 }catch(e){console.error(seed);throw e}
}
console.log(totals);writeFileSync(mode+start+'.json',JSON.stringify({totals,rows},null,2))
