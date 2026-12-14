import json,collections,glob,sys
C=collections.Counter
counts=C()
for f in glob.glob(sys.argv[1]+'*.json'):counts.update(json.load(open(f))['counts'])
print({k:v for k,v in counts.items() if k.startswith('changed') or k=='field changed'})
def tv(x,y):return round(sum(abs(x[k]/sum(x.values())-y[k]/sum(y.values())) for k in (x.keys()|y.keys()))*50,3)
ref=C(json.load(open('reference.json')))
for key in ['weak','weak0','weak1','weak2','strong','strong0','strong1','strong2']:
 for group in ['rime','vowel']:
  def project(rows,pre):
   out=C()
   for k,v in rows.items():
    if k.startswith(pre+key) and k[len(pre):].count(' ')>=2:
     p=k[len(pre):].split(' ',2)
     out[tuple(p[:2] if group=='vowel' else p)]+=v
   return out
  a,b,t=project(counts,'a '),project(counts,'b '),project(ref,'')
  print(key,group,tv(a,t),tv(b,t),sum(a.values()),sum(b.values()))
