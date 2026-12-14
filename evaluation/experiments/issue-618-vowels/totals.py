import json,collections
from pathlib import Path
ds=[json.loads(p.read_text()) for p in sorted(Path('.').glob('sample-*.json'))]
for a,b in zip(ds,ds[1:]):assert a['start']+a['size']==b['start']
out=dict(start=ds[0]['start'],size=sum(d['size'] for d in ds))
for k in ('base','candidate','changes'):
 out[k]=sum((collections.Counter(d[k]) for d in ds),collections.Counter())
Path('summary.json').write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
print(out['changes'])
