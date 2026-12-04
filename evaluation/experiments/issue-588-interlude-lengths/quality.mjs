import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load = path => import(pathToFileURL(resolve(path)).href);
const {createGenerator,createSeededRng,englishConfig} = await load('src/index.ts');
await load('src/core/engines/sound-first.ts');
const {loadSurfaceScorer,projectSurface} = await load('evaluation/quality/uci/reference.ts');
const {scorer,trigram}=await loadSurfaceScorer();
const gen=createGenerator({...englishConfig,rootEngine:'sound-first'});
const proto=JSON.parse(fs.readFileSync('evaluation/quality/protocol.json'));
for(const profile of proto.profiles) for(const seed of profile.seeds.development){
 const rand=createSeededRng(seed);
 for(let i=0;i<10000;i++){
  const w=gen.generateWord({...profile.options,rand,trace:true}),surface=projectSurface(w),phones=surface.phones;
  const long=w.lexical.root.length>=3 && surface.kind==='projected';
  console.log(JSON.stringify([profile.id,seed,i,w.trace.random.key,w.lexical.root.length,w.written.clean,w.pronunciation,w.trace.selection.status==='fallback', long?scorer.score(phones).bigram.percentile:null,long?trigram.score(phones).percentile:null]));
 }
}
