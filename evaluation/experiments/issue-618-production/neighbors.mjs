import * as from from './baseline/src/index.ts';
import * as to from '../../src/index.ts';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const results={};
for(const filename of readdirSync('.').filter(n=>/^(default|bare)-620\d+.json$/.test(n))){
 const d=JSON.parse(readFileSync(filename));
 const r=results[d.profile]??={previous:0,next:0,either:0,both:0,triples:0,examples:[]};
 for(const item of d.rows){
  const opts={seed:item.seed,trace:true,morphology:d.profile!=='bare'};
  const a=from.generateWord(opts),b=to.generateWord(opts);
  const pos=b.lexical.rootSyllableStart+b.lexical.root.length-1;
  const vals=w=>w.syllables.map(s=>s.nucleus[0].sound);
  const x=vals(a),y=vals(b);
  x[pos]='ɪ';assert.deepEqual(x,y);
  assert.notEqual(b.lexical.root.at(-2).nucleus[0].sound,'ɪ');
  const prev=y[pos-1]==='ɪ',next=y[pos+1]==='ɪ';
  if(prev)r.previous++;
  if(next)r.next++;
  if(prev&&next)r.both++;
  const triple=(prev&&next)||(prev&&y[pos-2]==='ɪ')||(next&&y[pos+2]==='ɪ');
  if(triple)r.triples++;
  if(prev||next){
   r.either++;
   if(triple||r.examples.length<3)r.examples.push({...item,prev,next,triple});
  }
 }
}
writeFileSync('neighbors.json',JSON.stringify(results,null,2));
for(const k of Object.keys(results)){const {examples,...summary}=results[k];console.log(k,summary,examples.filter(e=>e.triple).slice(0,1));}
