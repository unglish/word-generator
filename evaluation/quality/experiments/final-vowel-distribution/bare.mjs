import {generateWord as old} from './base/src/index.ts'
import {generateWord,englishConfig} from '../../src/index.ts'
import {verifyBaseSpellingEvidence} from '../../src/core/spelling-evidence.ts'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [start,n]=process.argv.slice(2).map(Number),counts={},ex=[],diff=[]
const inc=k=>counts[k]=(counts[k]||0)+1
function read(w,p){
 const r=w.lexical.root,l=r.at(-1),v=l.nucleus[0].sound,c=l.coda.map(p=>p.sound).join(' '),t=w.trace,b=t.baseSpelling.surface
 inc(p+' '+(t.selection.acceptedBy||'fallback'))
 inc(p+' suffix '+t.morphology?.suffix)
 if(r.length<2)return
 const k=p+' '+(l.stress?'strong':'weak')+l.coda.length
 inc(k);inc(k+' '+v);inc(k+' '+v+' '+c)
 if(b.endsWith('field'))inc(p+' field')
 if(t.repairs.some(x=>x.rule==='alternateUnstressedRootNucleus'))inc(p+' repair')
}
for(let seed=start;seed<start+n;seed++){
 const o={seed,trace:true,morphology:false},x=old(o),y=generateWord(o)
 read(x,'a');read(y,'b')
 if(x.pronunciation===y.pronunciation&&x.written.clean===y.written.clean)continue
 inc('changed')
 const stage=y.trace.stages.find(s=>s.name==='alternateUnstressedRootNuclei')
 if(stage){
 const l=stage.before.at(-1),r=stage.after.at(-1)
 if(l.nucleus[0]!==r.nucleus[0]){
 assert(!l.stress);assert.deepEqual(l.coda,r.coda);assert.deepEqual(l.onset,r.onset)
 inc('changed final '+l.nucleus[0]+' to '+r.nucleus[0])
 }}
 if(x.trace.baseSpelling.surface.endsWith('field'))inc('field changed')
 const a=x.trace.selection,b=y.trace.selection
 const l=x.lexical.root.at(-1),r=y.lexical.root.at(-1)
 if(l.stress)inc('stressed')
 if(a.selectedAttempt!==b.selectedAttempt)inc('winner')
 if(x.trace.morphology?.suffix!==y.trace.morphology?.suffix)inc('affix')
 verifyBaseSpellingEvidence(y.trace.baseSpelling,englishConfig)
 const z={...y};delete z.trace;assert.deepEqual(z,generateWord({seed,morphology:false}))
 diff.push([seed,x.written.clean,y.written.clean,x.pronunciation,y.pronunciation,l.nucleus[0].sound,r.nucleus[0].sound,l.coda.map(p=>p.sound).join(' '),x.trace.morphology?.suffix,a.selectedAttempt,b.selectedAttempt])
}
writeFileSync('tmp/618-sound/'+start+'.json',JSON.stringify({counts,diff}))
