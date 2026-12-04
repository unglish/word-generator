import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load = path => import(pathToFileURL(resolve(path)).href);
const {createGenerator,createSeededRng,englishConfig} = await load('src/index.ts');
await load('src/core/engines/sound-first.ts');
const rows=JSON.parse(fs.readFileSync('src/core/engines/data/sound-first-v1.json')).transitions;
const gen=createGenerator({...englishConfig,rootEngine:process.argv[3]??'sound-first'});
const proto=JSON.parse(fs.readFileSync('evaluation/quality/protocol.json'));
const results=[];
for(const seed of proto.profiles.find(x=>x.id==='lexicon-bare').seeds.development){
 const rand=createSeededRng(seed), counts={}, examples={}, controls=[];
 for(let i=0;i<10000;i++){
  const w=gen.generateWord({rand,trace:true,morphology:false,mode:'lexicon'}),raw=w.trace.stages.find(s=>s.name==='engineDraws').after;
  if(raw.length<3){controls.push(w.written.clean+' '+w.pronunciation);continue;}
  const views={draw:raw,lex:w.lexical.root,surface:w.syllables};
  for(const [stage,syll] of Object.entries(views)){
   const sounds=a=>a.map(x=>typeof x==='string'?x:x.sound);
   for(let j=1;j<syll.length;j++){
    const l=syll[j-1],r=syll[j],window=[...sounds(l.nucleus),...sounds(l.coda),...sounds(r.onset),...sounds(r.nucleus)].join(' '),len=l.coda.length+r.onset.length;
    const dest=j===syll.length-1?'final':'internal',k=stage+' '+dest;
    const c=counts[k]??={n:0,lengths:{},unseen:0,echo:0,frequency:{}};
    c.n++;c.lengths[len]=(c.lengths[len]??0)+1;c.frequency[window]=(c.frequency[window]??0)+1;
    if(!rows[window])c.unseen++;
    if(sounds(l.nucleus)[0]===sounds(r.nucleus)[0])c.echo++;
    if(stage==='draw' && len>=3 && !examples[dest])examples[dest]={seed,i,window,lengths:w.trace.interludePlan,word:w.written.clean};
   }
  }
 }
 const {createHash}=await import('node:crypto');
 results.push({seed,counts,examples,controls: createHash('sha256').update(controls.join('\n')).digest('hex')});
}
fs.writeFileSync(process.argv[2],JSON.stringify(results));
