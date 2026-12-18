import {createGenerator,createSeededRng,englishConfig} from '../../../src/index.ts'
import {readInflectionReference} from '../../../evaluation/corpus/inflection-reference.ts'
import fittedInflections from '../../../evaluation/corpus/english-inflections-v1.json' with {type:'json'}
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'

const words=new Set(readFileSync('data/cmu/ordinary/spellings.txt','utf8').trim().split('\n'))
const control=createGenerator(englishConfig)
const candidate=createGenerator({...englishConfig,morphology:{...englishConfig.morphology,fittedInflections}})
const sounds=phones=>phones.map(p=>p.sound).join(' ')
function observe(word) {
  const {repairs,selection,morphology}=word.trace
  const root=word.lexical.root, last=root.at(-1)
  const w=word.written.clean
  return [w,morphology.suffix??'',root.length,last.stress||'',sounds(last.onset),sounds(last.nucleus),sounds(last.coda),
    word.syllables.length,+words.has(w),0,+!!repairs.length,+repairs.some(x=>x.rule==='repairAffixBoundaryNucleus'),
    selection.selectedAttempt,selection.attemptsExecuted,+(selection.status==='fallback')]
}
function* stream(seed,n) {
  const a=createSeededRng(seed),b=createSeededRng(seed)
  for(let i=0;i<n;i++){
    const x=control.generateWord({rand:a,trace:true,morphology:true}),y=candidate.generateWord({rand:b,trace:true,morphology:true})
    assert.equal(x.trace.random.key,y.trace.random.key)
    assert.equal(x.trace.morphology.prefix,y.trace.morphology.prefix)
    assert.equal(x.trace.morphology.template,y.trace.morphology.template)
    yield [observe(x),observe(y)]
  }
}
function add(groups,rime,syllable,ending,count=1){
  const [,level,...phones]=rime.split(' ')
  const last=phones.at(-1)
  const keys=['all',level,rime,syllable,'final '+level+' '+last]
  if(last==='t'||last==='d') keys.push('td','td '+last)
  if(rime==='rime U ə n' && syllable!=='syllable U ʃ ə n') keys.push('other en')
  if(level==='S' && ['n','k','l','r'].includes(last)) keys.push('S group')
  for(const key of keys){
    const row=groups[key]??=[0,0,0,0]
    if(ending) row[['ed','ing','s'].indexOf(ending)]++
    else row[3]+=count
  }
}
function reference(){
  const {rimes,observations}=readInflectionReference(),groups={}
  for (const [rime,{syllables}] of rimes) for(const [key,total] of syllables) add(groups,rime,key,null,total)
  for (const {contexts,ending} of observations) add(groups,contexts[3],contexts[4],ending)
  assert.deepEqual(groups.all,[4005,3690,9059,20778])
  return groups
}
function measure(start,draws){
  const arms=[0,1].map(()=>({groups:{},totals:{syllables:0,matches:0,repairs:0,boundary:0,attempts:0,fallback:0,inging:0,eded:0,inged:0}}))
  let changed=0,winner=0,n=0
  for(let seed=start;seed<start+5;seed++) for(const pair of stream(seed,draws)){
    n++
    if(pair[0][0]!==pair[1][0])changed++
    if(pair[0][12]!==pair[1][12])winner++
    for(const [i,x] of pair.entries()){
      const {groups,totals}=arms[i]
      const [w,suffix,k,stress,o,v,c]=x
      totals.syllables+=x[7];totals.matches+=x[8];totals.repairs+=x[10]
      totals.boundary+=x[11];totals.attempts+=x[13];totals.fallback+=x[14]
      if(!suffix) continue
      for(const tail of ['inging','eded','inged']) if(w.endsWith(tail)) totals[tail]++
      const level=k===1?'M':stress==='ˌ'?'S':stress?'P':'U'
      const r='rime '+level+' '+(v+' '+c).trim()
      const y='syllable '+level+' '+(o+' '+v+' '+c).trim()
      add(groups,r,y,null)
      if(['ed','ing','s'].includes(suffix)) add(groups,r,y,suffix)
    }
  }
  assert.equal(n,5*draws)
  return {start,draws,n,changed,winner,control:arms[0],candidate:arms[1]}
}
const sample=process.argv[2]
const n=Number(process.argv[3])
const result=sample==='reference'?reference():sample==='fresh'?measure(658060,n||20000):measure(658033,n||100000)
console.log(JSON.stringify(result))
