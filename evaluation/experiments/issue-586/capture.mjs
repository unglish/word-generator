import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';
import { createGzip } from 'node:zlib';
const [root,out,profileId,drawArg] = process.argv.slice(2);
const {generateWord, createSeededRng} = await import(pathToFileURL(path.resolve(root,'src/index.ts')));
const protocol = JSON.parse(fs.readFileSync(path.resolve(root,'evaluation/quality/protocol.json')));
const profile = protocol.profiles.find(p=>p.id===profileId);
const digest = v => createHash('sha256').update(JSON.stringify(v)).digest('base64url');
const targets=new Map([['k','ck'],['tʃ','tch'],['dʒ','dge']]);
const vowels=new Map([['æ','a'],['ɛ','e'],['ɪ','i'],['ʌ','u'],['ɑ','o'],['ʊ','u']]);
const count = Number(drawArg || protocol.wordsPerReplicate);
fs.mkdirSync(out,{recursive:true});
function owner(cell,base) {
 if (!cell) return;
 const o=cell.origin; const ids = o.kind==='selection' || o.kind==='licensed' ? [o.unitId] : o.sourceUnitIds;
 if (ids.length!==1) return;
 const u=base.units[ids[0]]; if(u.phoneIds.length===1) return u.phoneIds[0];
}
function getPositions(w) {
 const base=w.trace.baseSpelling, root=w.lexical.root;
 const cells=base.cells, owners=cells.map(c=>owner(c,base));
 const result=[];
 for(const p of base.phones) {
   if (!targets.has(p.soundAtSpelling) || !p.syllableIndex || p.segment!=='onset') continue;
   const left=root[p.syllableIndex-1],right=root[p.syllableIndex];
   if(!left.stress || left.nucleus.length!==1 || left.coda.length || right.onset.length!==1 || !vowels.has(left.nucleus[0].sound)) continue;
   const from=owners.indexOf(p.id), last=owners.lastIndexOf(p.id);
   const vId=p.id-1, vFrom=owners.indexOf(vId), vLast=owners.lastIndexOf(vId);
   const letters = (a,b)=>a<0?'':cells.slice(a,b+1).map(c=>c.text).join('');
   const form=letters(from,last), vowel=letters(vFrom,vLast);
   result.push({t:targets.get(p.soundAtSpelling),p:p.id,i:p.syllableIndex,form,at:from,vowel,prev:left.nucleus[0].sound,
    cue:vowel===vowels.get(left.nucleus[0].sound)&&vLast+1===from&&from>=1&&owners[last+1]===p.id+1&&/^[aeiouy]$/.test(cells[last+1]?.text??''),
    unit:base.units.find(u=>u.phoneIds.includes(p.id))?.selected, next:cells[last+1]?.text});
 }
 return result;
}
function row(w) {
 const t=w.trace,b=t.baseSpelling;
 const parts=t.morphology?.realization?.emittedParts;
 const edits=b.edits.filter(e=>['ck','tch','dge','dg'].includes(e.after)&&/medial|closure/i.test(e.rule)).map(e=>({
   rule:e.rule,before:e.before,after:e.after,start:e.start,inputs:e.input.map(c=>owner(c,b)),outputs:e.output.map(c=>owner(c,b)),
   cells:e.output.map(c=>c.text).join(''), owners:e.output.map(c=>c.origin.kind),
 }));
 const resps=t.graphemeSelections.filter(g=>g.letterRespelled&&/medial|closure/i.test(g.letterRespelled.rule)).map(g=>[g.index,g.letterRespelled]);
 return [digest(w.lexical),digest(w.syllables),w.pronunciation,digest(t.selection),w.written.clean,w.written.hyphenated,
  parts?.map(p=>[p.role,p.text])??null,b.surface,getPositions(w),edits,resps,t.selection.selectedAttempt,t.random.key,
  t.morphology?.template??'bare',
  Number(b.surface!==b.cells.map(c=>c.text).join('')),parts?Number(w.written.clean!==parts.map(p=>p.text).join('')):0,
  digest([t.structural,t.syllablePlans]),digest(t.graphemeSelections.map(g=>[g.phoneme,g.position,g.selected,g.emitted,g.doubled]))];
}
for (const seed of profile.seeds.development) {
 const rand=createSeededRng(seed), filename=path.join(out,profile.id+'-'+seed+'.jsonl.gz');
 const z=createGzip({level:1});const dest=fs.createWriteStream(filename);z.pipe(dest);
 for(let drawIndex=0;drawIndex<count;drawIndex++){
   const w=generateWord({...profile.options,rand,trace:true});
   if(!z.write(JSON.stringify(row(w))+'\n')) await once(z,'drain');
 }
 z.end();await once(dest,'finish');console.log(profile.id,seed,count);
}
