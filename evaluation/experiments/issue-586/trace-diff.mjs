import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [before,after,profileId,out,expectedFile]=process.argv.slice(2);
const api=async r=>import(pathToFileURL(path.resolve(r,'src/index.ts')));
const [oldApi,newApi]=await Promise.all([api(before),api(after)]);
const protocol=JSON.parse(fs.readFileSync(path.resolve(before,'evaluation/quality/protocol.json')));
const profile=protocol.profiles.find(p=>p.id===profileId);
const expected=expectedFile ? new Map(JSON.parse(fs.readFileSync(expectedFile)).filter(c=>c.profile===profileId).map(c=>[c.key,c])) : undefined;
const witnessed=new Set();
const result={draws:0,fullPayloadMatches:0,changedWords:0,fieldDifferences:{},equivalentSpellingsWithTraceDifferences:0,examples:{},changedFieldsOutOfScope:{}};
const add=(obj,key)=>obj[key]=(obj[key]??0)+1;
for (const seed of profile.seeds.development) {
 const a=oldApi.createSeededRng(seed),b=newApi.createSeededRng(seed);
 for(let draw=0;draw<protocol.wordsPerReplicate;draw++) {
  const old=oldApi.generateWord({...profile.options,rand:a,trace:true});
  const now=newApi.generateWord({...profile.options,rand:b,trace:true});
  result.draws++;
  if(isDeepStrictEqual(old,now)){result.fullPayloadMatches++;continue;}
  const changed=!isDeepStrictEqual(old.written,now.written);
  if(changed) result.changedWords++; else result.equivalentSpellingsWithTraceDifferences++;
  if (expected && changed) {
   const c=expected.get(now.trace.random.key);
   assert.ok(c,'unexpected changed key '+now.trace.random.key);
   assert.equal(c.seed,seed);assert.equal(c.draw,draw);
   assert.equal(c.before,old.written.clean);assert.equal(c.after,now.written.clean);
   assert.equal(c.beforeHyphenated,old.written.hyphenated);assert.equal(c.afterHyphenated,now.written.hyphenated);
   witnessed.add(c.key);
  }
  const changedFields=[];
  for(const key of Object.keys(old.trace)){
   if(!isDeepStrictEqual(old.trace[key],now.trace[key])) {
    changedFields.push(key);add(result.fieldDifferences,key);
    if(!['baseSpelling','graphemeSelections','morphology','orthography','repairs','spellingBudgets','summary'].includes(key)) add(result.changedFieldsOutOfScope,key);
   }
  }
  for(const key of Object.keys(now.trace)) if(!(key in old.trace)) add(result.changedFieldsOutOfScope,key);
  for(const key of Object.keys(old)) if(key!=='trace'&&key!=='written'&&!isDeepStrictEqual(old[key],now[key])) add(result.changedFieldsOutOfScope,'word.'+key);
  if(!changed){
   const group=changedFields.join('/');
   if(!(group in result.examples)) result.examples[group]={seed,draw,key:now.trace.random.key,word:now.written.clean,oldEdits:old.trace.baseSpelling.edits.map(e=>[e.rule,e.before,e.after]),newEdits:now.trace.baseSpelling.edits.map(e=>[e.rule,e.before,e.after])};
  }
 }
}
assert.equal(result.draws,50000);
if(expected) assert.equal(witnessed.size,expected.size);
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'trace-'+profile.id+'.json'),JSON.stringify(result,null,2)+'\n');
console.log(profile.id,result.fullPayloadMatches,result.changedWords,result.equivalentSpellingsWithTraceDifferences,JSON.stringify(result.changedFieldsOutOfScope));
if(Object.keys(result.changedFieldsOutOfScope).length) process.exitCode=1;
