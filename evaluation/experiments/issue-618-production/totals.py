from pathlib import Path
import json
from collections import Counter
aggregate={}
keys=set()
for mode,n in [('default',200000),('bare',200000)]:
 counts=Counter()
 samples=[]
 for f in sorted(Path('.').glob(mode+'-620*.json')):
  data=json.loads(f.read_text())
  seen=f.with_suffix('.keys').read_text().splitlines()
  assert len(seen)==len(set(seen))==data['size']
  assert keys.isdisjoint(seen)
  keys.update(seen)
  assert len(data['rows'])==data['counts']['changed']
  assert all(seen[r['seed']-data['start']]==r['key'] for r in data['rows'])
  counts.update(data['counts']);counts['size']+=len(seen)
  samples+=data['rows']
 assert counts['size']==n
 assert counts['changed']==counts['ic']-counts['afterIc']==counts['long']-counts['afterLong']
 assert counts['afterIc']==counts['fallback']+counts['neighbor']+counts['other kept']
 assert counts['changed']==sum(counts[template] for template in ['bare','prefixed','suffixed','both'])
 assert all(r['via'] and r['stem'].endswith('ic') for r in samples)
 counts['distinct']=len(set(r['word'] for r in samples))
 counts['withAffix']=counts['changed']-counts['bare']
 counts['afterRetry']=sum(r['attempt']>0 for r in samples)
 counts['relaxed']=sum(r['via']=='relaxed' for r in samples)
 print(mode,dict(counts))
 aggregate[mode]=dict(counts=counts,examples=[next(r for r in samples if r['template']==t) for t in ['bare','prefixed','suffixed','both'] if counts[t]])
assert len(keys)==400000
print('distinct stream keys',len(keys))
Path('totals.json').write_text(json.dumps(aggregate,ensure_ascii=False,indent=2))
ordinary = set(Path('../../data/cmu/ordinary/spellings.txt').read_text().splitlines())
spellings = {row['word'] for f in Path('.').glob('*-620*.json') for row in json.loads(f.read_text())['rows']}
print('distinct changed spellings', len(spellings), 'matches in ordinary list', sorted(ordinary & spellings))
