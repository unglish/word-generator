import {generateWord as main} from './base/src/index.ts'
import {generateWord as trial,englishConfig} from './candidate/src/index.ts'
import {verifyBaseSpellingEvidence} from './candidate/src/core/spelling-evidence.ts'
import {writeFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import assert from 'node:assert/strict'
const [mode,start,n]=process.argv.slice(2)
assert(['default','bare'].includes(mode))
const seeds=Array.from({length:+n},(_,i)=>+start+i)
const stats={},rows=[],inc=k=>stats[k]=(stats[k]??0)+1
const end=w=>{const r=w.lexical.root.at(-1);return [...r.nucleus,...r.coda].map(p=>p.sound).join(' ')}
for(const seed of seeds){
 try{
 const options=mode==='bare'?{seed,morphology:false}:{seed}
 const x=main({...options,trace:true}),y=trial({...options,trace:true}),a=x.trace,b=y.trace
 const old=end(x),now=end(y),suffix=a.morphology?.suffix
 inc('total')
 if(old==='ɚ k s')inc('erks')
 if(a.baseSpelling.surface.endsWith('works')){inc('works');assert.deepEqual(x,y)}
 if(now==='ɚ k s')inc('kept')
 if(old==='ɛ k s')inc('eksBefore')
 if(now==='ɛ k s')inc('eksAfter')
 if(old==='ɚ k'&&suffix==='s'){inc('plural');assert.deepEqual(x,y)}
 if(!a.selection.acceptedBy)inc('fallback')
 if(x.written.clean===y.written.clean){
  assert(same(x.lexical,y.lexical)&&same(x.syllables,y.syllables)&&same(x.written,y.written)&&x.pronunciation===y.pronunciation)
  assert(same(a.selection,b.selection))
  if(old==='ɚ k s'||seed%500===0)assert.deepEqual(x,y)
  continue
 }
 inc('changed');inc('suffix '+(suffix??'-'));inc(a.selection.acceptedBy)
 assert.equal(old,'ɚ k s');assert.equal(now,'ɛ k s');assert(a.selection.acceptedBy)
 assert.equal(b.random.key,a.random.key)
 const expected=structuredClone(a.selection);expected.selected.letters-=2
 const bins=expected.proposedLengths
 const match=(bin,len)=>bin.syllables===expected.selected.syllables&&bin.phonemes===expected.selected.phonemes&&bin.letters===len
 const from=bins.findIndex(bin=>match(bin,a.selection.selected.letters));assert(from>=0)
 if(!--bins[from].count)bins.splice(from,1)
 const into=bins.find(bin=>match(bin,expected.selected.letters))
 if(into)into.count++;else bins.push({syllables:expected.selected.syllables,phonemes:expected.selected.phonemes,letters:expected.selected.letters,count:1})
 assert.deepEqual(b.selection,expected)
 assert.equal(b.attempts,a.attempts)
 assert.equal(a.morphology?.prefix,b.morphology?.prefix)
 assert.equal(a.morphology?.suffix,b.morphology?.suffix)
 assert.equal(a.morphology?.template,b.morphology?.template)
 assert.equal(a.baseSpelling.surface.slice(0,-4)+'ex',b.baseSpelling.surface)
 assert.match(a.baseSpelling.surface,/[aeiou]r[ck]s$/)
 assert.equal(x.written.clean.length-y.written.clean.length,2)
 const at=x.lexical.rootSyllableStart+x.lexical.root.length-1
 const v=y.syllables[at].nucleus[0].sound
 assert(['ɛ','ɪ'].includes(v));inc('surface '+v)
 for(const [u,z,i] of [[x.lexical.root,y.lexical.root,x.lexical.root.length-1],[x.lexical.syllables,y.lexical.syllables,at],[x.syllables,y.syllables,at]]){
  assert(!u[i].stress);assert.equal(u[i].nucleus[0].sound,'ɚ')
  const copy=structuredClone(z);copy[i].nucleus=u[i].nucleus;assert.deepEqual(copy,u)
 }
 assert(b.repairs.some(r=>r.rule==='respellUnstressedEnding'))
 verifyBaseSpellingEvidence(b.baseSpelling,englishConfig)
 const plain={...y};delete plain.trace;assert.deepEqual(plain,trial(options))
 rows.push({seed,before:x.written.clean,after:y.written.clean,old:x.pronunciation,new:y.pronunciation,attempt:b.selection.selectedAttempt})
 }catch(e){console.error(seed);throw e}
}
writeFileSync('results-'+start+'.json',JSON.stringify({stats,rows},null,2));console.log(stats)
