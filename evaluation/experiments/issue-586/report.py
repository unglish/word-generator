from collections import Counter, defaultdict
import gzip, json, pathlib, sys
before, after, result = map(pathlib.Path, sys.argv[1:])
changes=json.loads((result/'changes.json').read_text())
evidence=defaultdict(lambda: defaultdict(Counter))
controls=defaultdict(list)
edited=Counter((r['profile'],e['after']) for r in changes for e in r['edits'])
changed_keys={r['key'] for r in changes}
for side, folder in [('before',before),('after',after)]:
 for f in sorted(folder.glob('*.gz')):
  profile,seed = f.name[:-9].rsplit('-',1)
  for idx,line in enumerate(gzip.open(f,'rt')):
   d=json.loads(line)
   for p in d[8]:
    if not p['cue'] or (p['t']=='dge' and p['next']!='e'):continue
    t=p['t']; form=p['form']
    for key in ['all',profile]:
     evidence[(t,key)][side][form]+=1
    if side=='after' and profile=='lexicon-default' and d[12] not in changed_keys and len(controls[(t,form)])<5:
     controls[(t,form)].append(dict(profile=profile,seed=int(seed),draw=idx,word=d[4],ipa=d[2],template=d[13]))
def helpers(t,data):
 target='dg' if t=='dge' else t
 return {'positions':sum(data.values()),'carryingCue':data[target],'forms':dict(data)}
coverage=[dict(target=t,profile=p,before=helpers(t,d['before']),after=helpers(t,d['after'])) for (t,p),d in sorted(evidence.items())]
details={
 'screen':'Root lexical stress (primary or secondary); open left syllable whose one vowel owns its configured single written letter; one consonant in the next onset; next nucleus owns its immediately following vowel letter. A cell with one source unit is attributed to that unit. For dge, require a nucleus-owned e immediately following the onset. Both existing and alternative forms count. Quotas, random choice, candidate length/attachment/spelling-budget checks come after this exposure screen.',
 'coverage':coverage,'unchangedControls':[dict(target=t,form=f,examples=e) for (t,f),e in sorted(controls.items())],
 'visibleEdits':[dict(profile=p,output=form,edits=n) for (p,form),n in sorted(edited.items())],
 'editedWordTemplates':dict(Counter(r['template'] for r in changes))}
(result/'coverage.json').write_text(json.dumps(details,indent=2,ensure_ascii=False)+'\n')
for key in coverage:
 if key['profile']=='all':
  print(key)
print('templates',details['editedWordTemplates'],'total changes',len(changes))
print('by profile/form',edited)
print('short examples')
for t in ['ck','tch','dg']:
 for r in sorted((r for r in changes if len(r['edits'])==1 and r['edits'][0]['after']==t and r['profile']=='lexicon-default'),key=lambda r:(len(r['after']),r['after']))[:6]:
  print(t,r['before'],r['after'],r['pronunciation'],r['template'],r['seed'],r['draw'])
