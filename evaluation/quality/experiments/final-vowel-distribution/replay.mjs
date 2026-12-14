import {generateWord as old} from './base/src/index.ts'
import {generateWord,createSeededRng} from '../../src/index.ts'
import {generateWord as built,createSeededRng as rng} from '../../dist/index.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const counts={},inc=k=>counts[k]=(counts[k]||0)+1
for(let start=998000000;start<998100000;start+=25000){
 const {diff}=JSON.parse(readFileSync('tmp/618-sound/'+start+'.json'))
 for(const [seed,from,to,ipa,next,,,c,,a,b] of diff){
  const o={seed,trace:true},x=old(o),y=generateWord(o)
  assert.equal(x.written.clean,from);assert.equal(y.written.clean,to)
  let n=0;const rand=rng(seed),z=built({rand:()=>{n++;return rand()}})
  assert.equal(n,2);assert.equal(z.pronunciation,next);assert.equal(z.written.clean,to)
  const before=x.lexical.root.at(-1),after=y.lexical.root.at(-1)
  if(before.stress&&a===b)inc('stressed same')
  if(ipa===next)inc('same ipa')
  if(from===to)inc('same spelling')
  if(a===b){
   assert.deepEqual(before.coda,after.coda)
   if(before.onset.map(p=>p.sound).join()!==after.onset.map(p=>p.sound).join()){inc('onset');if(counts.onset<4)console.log(seed,from,to,ipa,next,y.trace.repairs.map(p=>p.rule))}
   assert.equal(before.stress,after.stress)
   assert.deepEqual(x.trace.stages.find(s=>s.name==='engineDraws'),y.trace.stages.find(s=>s.name==='engineDraws'))
   const at=x.lexical.rootSyllableStart+x.lexical.root.length-1
   const aa=x.syllables[at]?.nucleus[0]?.sound,bb=y.syllables[at]?.nucleus[0]?.sound
   inc((c.length?'closed ':'open ')+aa+' → '+bb)
  }else inc('winner')
 }
}
console.log(counts)
