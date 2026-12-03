"""Rank novel same-length long roots by actual matched KenLM percentile change from pooled to revised."""
import gzip,json,sys
from pathlib import Path
from itertools import groupby
old1,old2,new,kenlm,out=map(Path,sys.argv[1:])
with gzip.open(kenlm,'rt') as f:scores=json.load(f)
files=[gzip.open(p,'rt') for p in (old1,old2,new)]
def describe(row):
 return {k:row.get(k) for k in ('word','ipa','winner','attempts','rootSyl','stress','bigram','trigram')}|{'kenlm':scores[row['word']]}
results=[]
try:
 for profile,group in groupby(((json.loads(a),json.loads(b),json.loads(c)) for a,b,c in zip(*files,strict=True)),lambda rows:rows[0]['profile']):
  best={'higher':None,'lower':None};first=None;eligible=0
  for a,b,c in group:
   assert a['key']==b['key']==c['key']
   if b['rootSyl']<3 or b['word']==c['word'] or b['realSpelling'] or c['realSpelling'] or len(b['word'])!=len(c['word']):continue
   if min(scores[b['word']][1],scores[c['word']][1])<30:continue
   eligible+=1; delta=scores[c['word']][0]-scores[b['word']][0]
   if first is None or delta>(best['higher'] or {'delta':-101})['delta'] or delta<(best['lower'] or {'delta':101})['delta']:
    row=dict(profile=profile,seed=a['seed'],draw=a['drawIndex'],key=a['key'],delta=delta,fitted=describe(a),pooled=describe(b),revised=describe(c))
    if first is None:first=row
    if best['higher'] is None or delta>best['higher']['delta']:best['higher']=row
    if best['lower'] is None or delta<best['lower']['delta']:best['lower']=row
  results.append(dict(profile=profile,eligible=eligible,first=first,**best))
finally:
 for f in files:f.close()
out.write_text(json.dumps(results,indent=2)+'\n')
