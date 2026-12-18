import { createGenerator,createSeededRng,englishConfig } from "../../../src/index.ts"
import fittedInflections from "../../../evaluation/corpus/english-inflections-v1.json" with {type:"json"}
import {strict as assert} from 'node:assert'
const generators=[createGenerator(englishConfig),createGenerator({...englishConfig,morphology:{...englishConfig.morphology,fittedInflections}})]
const witnesses=[[69212153,30],[658033,41097],[658033,50218],[658033,69380],[658035,24671],
  [658040,971],[658040,9249],...[86,84,179,1714,2946,1008,3698893527,2354780394,8701,1743,4758,10217,3741,218,652].map(seed=>[seed,null])]
const results=witnesses.map(([seed,index])=>{
  const [x,y]=generators.map(g=>{
    const rand=createSeededRng(seed)
    for(let k=0;k<2*index;k++)rand()
    return g.generateWord({...(index===null?{seed}:{rand}),morphology:true,trace:true})
  })
  assert.equal(x.trace.random.key,y.trace.random.key)
  const show=w=>({spelling:w.written.clean,pronunciation:w.pronunciation,
    lexicalRoot:w.lexical.root.map(s=>[s.stress??'',...[...s.onset,...s.nucleus,...s.coda].map(p=>p.sound)]),trace:w.trace})
  return {seed,index,control:show(x),candidate:show(y)}
})
console.log(JSON.stringify(results,null,2))
