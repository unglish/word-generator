"""Compare original and revised full public Word+trace JSON on every sampled mono/disyllable key."""
import gzip,json,sys
from pathlib import Path
from itertools import groupby
pooled,rev,projection,out=map(Path,sys.argv[1:])
def manifest(root):
    m=json.loads((root/'manifest.json').read_text())['manifest']; assert m['cohort']=='development';return m
p,r=manifest(pooled),manifest(rev)
assert p['protocolDigest']==r['protocolDigest']
report={}
with gzip.open(projection,'rt') as pf:
 for (profile,seed),rows in groupby(map(json.loads,pf),key=lambda x:(x['profile'],x['seed'])):
    shard=f'words/{profile}-{seed}.jsonl.gz'
    record=report.setdefault(profile,{});groups=record.setdefault(seed,{'1':{'count':0,'different':0},'2':{'count':0,'different':0}})
    with gzip.open(pooled/shard,'rb') as af,gzip.open(rev/shard,'rb') as bf:
        for a,b,row in zip(af,bf,rows,strict=True):
            if row['rootSyl'] in (1,2):
                g=groups[str(row['rootSyl'])];g['count']+=1;g['different']+=a!=b
                if a!=b and 'first' not in g:g['first']=row['drawIndex']
Path(out).write_text(json.dumps(report,indent=2)+'\n')
