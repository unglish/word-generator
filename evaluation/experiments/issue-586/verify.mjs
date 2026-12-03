import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [oldRoot,newRoot,resultDir,output]=process.argv.slice(2);
const file=(root,suffix)=>pathToFileURL(path.resolve(root,suffix));
const [oldApi,newApi,{measureSpellingBudgets},{scoreLetterLength},{isVowelChar}]=await Promise.all([
 import(file(oldRoot,'src/index.ts')),import(file(newRoot,'src/index.ts')),
 import(file(newRoot,'src/core/spelling-budget.ts')),import(file(newRoot,'src/core/length-semantics.ts')),
 import(file(newRoot,'src/utils/letters.ts')),
]);
const protocol=JSON.parse(fs.readFileSync(new URL('evaluation/quality/protocol.json',file(newRoot,'./index.html'))));
const changes=JSON.parse(fs.readFileSync(path.resolve(resultDir,'changes.json')));
const counts={}, violations={};
function bump(obj,key) {obj[key]=(obj[key]??0)+1;}
function replay(api,options,key,trace) {
 const values=[key.slice(0,8),key.slice(8)].map(h=>parseInt(h,16)/2**32);
 return api.generateWord({...options,trace,rand:()=>{assert.ok(values.length);return values.shift();}});
}
function budgets(before,after) {
 const old=measureSpellingBudgets(before,newApi.englishConfig.writtenFormConstraints);
 const updated=measureSpellingBudgets(after,newApi.englishConfig.writtenFormConstraints);
 return updated.exceeded.every(k=>updated.values[k]<=old.values[k]);
}
for(const c of changes) {
 const options=protocol.profiles.find(p=>p.id===c.profile).options;
 const old=replay(oldApi,options,c.key,true), word=replay(newApi,options,c.key,true);
 const bare=replay(newApi,options,c.key,false);
 try{
  assert.deepEqual({...word,trace:undefined},{...bare,trace:undefined});
  assert.deepEqual(old.written.clean,c.before);assert.deepEqual(word.written.clean,c.after);
  assert.deepEqual(old.lexical,word.lexical);assert.deepEqual(old.syllables,word.syllables);
  assert.equal(old.pronunciation,word.pronunciation);
  assert.deepEqual(old.trace.selection,word.trace.selection);
  const baseBudgets=word=>word.trace.spellingBudgets?.filter(item=>item.scope!=='final-morphology');
  assert.deepEqual(baseBudgets(word),baseBudgets(old));
  const beforeMorph=old.trace.morphology, afterMorph=word.trace.morphology;
  if(beforeMorph?.realization && afterMorph?.realization) {
    const {emittedParts:oldParts,assembledParts:oldAssembled,...oldDetail}=beforeMorph.realization;
    const {emittedParts:newParts,assembledParts:newAssembled,...newDetail}=afterMorph.realization;
    assert.deepEqual(newDetail,oldDetail);
    assert.deepEqual(newAssembled.filter(p=>p.role!=='root'),oldAssembled.filter(p=>p.role!=='root'));
    assert.deepEqual(newParts.filter(p=>p.role!=='root'),oldParts.filter(p=>p.role!=='root'));
    assert.deepEqual({...afterMorph,realization:undefined},{...beforeMorph,realization:undefined});
  }
  const root=word.lexical.root, score=len=>scoreLetterLength(len,root.length,newApi.englishConfig.syllableStructure.letterLengthTargets);
  assert.equal(score(old.trace.baseSpelling.surface.length),score(word.trace.baseSpelling.surface.length));
  assert.ok(budgets(old.trace.baseSpelling.surface,word.trace.baseSpelling.surface),'base budget');
  assert.ok(budgets(c.before,c.after),'final budget');
  const b=word.trace.baseSpelling, orth=word.trace.orthography;
  assert.equal(b.cells.map(cell=>cell.text).join(''),b.surface);
  assert.equal(word.written.hyphenated.replaceAll('&shy;',''),word.written.clean);
  const parts=word.trace.morphology?.realization?.emittedParts;
  if(parts) {
   assert.deepEqual(parts.filter(p=>p.role!=='root'),old.trace.morphology.realization.emittedParts.filter(p=>p.role!=='root'));
   assert.equal(parts.map(p=>p.text).join(''),word.written.clean);
  }
  const edits=b.edits.filter(e=>e.rule==='medialClosureSpelling');
  assert.ok(edits.length);
  const edited = original => edits.reduce((text,e)=>{
   assert.equal(text.slice(e.start,e.start+e.before.length),e.before,'original input at changed offset');
   return text.slice(0,e.start)+e.after+text.slice(e.start+e.before.length);
  },original);
  assert.equal(b.surface,edited(old.trace.baseSpelling.surface));
  const oldRootPart=old.trace.morphology?.realization?.emittedParts?.find(p=>p.role==='root');
  const newRootPart=parts?.find(p=>p.role==='root');
  if(oldRootPart) assert.equal(newRootPart.text,edited(oldRootPart.text),'suffix projection preserves the exact root edit');
  assert.equal(c.after.length-c.before.length,edits.reduce((sum,e)=>sum+e.after.length-e.before.length,0));
  assert.equal(old.written.hyphenated.split('&shy;').length,word.written.hyphenated.split('&shy;').length);

  for(const e of edits){
   const originalUnits=new Set(e.input.flatMap(cell=>cell.origin.kind==='selection'?[cell.origin.unitId]:cell.origin.sourceUnitIds));
   assert.equal(originalUnits.size,1);
   const [unitId]=originalUnits, target=b.units[unitId];
   assert.equal(target.phoneIds.length,1);
   const id=target.phoneIds[0],phone=b.phones[id];
   const expected={ck:'k',tch:'tʃ',dg:'dʒ'}[e.after];
   assert.ok(expected);assert.equal(phone.soundAtSpelling,expected);
   assert.equal(word.trace.graphemeSelections[target.choiceId].doubling?.attempted,false);
   assert.equal(phone.segment,'onset');
   assert.ok(root[phone.syllableIndex-1].stress);assert.equal(root[phone.syllableIndex].onset.length,1);
   assert.equal(root[phone.syllableIndex-1].coda.length,0);
   for(const cell of e.output){
    assert.deepEqual(cell.origin.sourceUnitIds,[unitId]);assert.equal(cell.origin.editId,e.id);
    assert.equal(cell.origin.spellingUnitId, unitId);
   }
   assert.equal(e.output.map(cell=>cell.text).join(''),e.after);
   const index=b.cells.findIndex(cell=>cell.id===e.output[0].id);
   assert.ok(index>=0);
   assert.equal(b.surface.slice(index,index+e.after.length),e.after);
   if(e.after==='dg'){
    const following=b.cells[index+2],owner=following.origin;
    assert.equal(following.text,'e','dg following written e');
    let followingEnd=index+2;
    while (followingEnd<b.surface.length && isVowelChar(b.surface[followingEnd],followingEnd,b.surface)) followingEnd++;
    assert.ok(['e','eo'].includes(b.surface.slice(index+2,followingEnd)) && followingEnd<b.surface.length,'dg follower letters and consonant');
    const ownerIds=owner.kind==='selection'||owner.kind==='licensed'?[owner.unitId]:owner.sourceUnitIds;
    assert.equal(ownerIds.length,1);
    assert.deepEqual(b.units[ownerIds[0]].phoneIds,[id+1]);
    assert.equal(b.phones[id+1].segment,'nucleus','dge vowel is separately owned');
   }
   assert.deepEqual(word.trace.graphemeSelections[target.choiceId].letterRespelled,{form:e.after,rule:e.rule});
   assert.equal(orth.surface,b.surface);
   const chars=orth.chars.slice(index,index+e.after.length);
   assert.equal(chars.map(k=>k.char).join(''),e.after);
   assert.ok(chars.every(k=>k.graphemeSelectionIndex===target.choiceId),'orthography owner');
   const prev=old.trace.orthography.chars, ownerAt=chars=>chars.map(({char,graphemeSelectionIndex})=>[char,graphemeSelectionIndex]);
   assert.deepEqual(ownerAt(prev.slice(0,e.start)),ownerAt(orth.chars.slice(0,index)));
   assert.deepEqual(ownerAt(prev.slice(e.start+e.before.length)),ownerAt(orth.chars.slice(index+e.after.length)));
   assert.deepEqual(orth.graphemeUnits.find(unit=>unit.graphemeSelectionIndex===target.choiceId)?.end,index+e.after.length-1);
   assert.deepEqual(orth.graphemeUnits.find(unit=>unit.graphemeSelectionIndex===target.choiceId)?.start,index);
   bump(counts,expected+'/'+e.before+'>'+e.after);
  }
  if (parts) bump(counts,'affixed');
  bump(counts,'allPassed');
 }catch(error){
  console.error(c.key,c.before,c.after,error.message);
  bump(violations,error.message);
 }
}
const result = JSON.stringify({total:changes.length,counts,violations},null,2)+'\n';
fs.writeFileSync(output,result);
console.log(result);
if(Object.keys(violations).length) process.exitCode=1;
