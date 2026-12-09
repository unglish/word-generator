# usage: known.py run.tsv -> measurements for the doc's known-errors list
import sys,re
sys.path.insert(0,'tools')
from classes import load, CLASSES, V
d=load(sys.argv[1])
def roots(pred): return [w for w,p in d.items() if pred(w,p)]
def has(pair): return lambda w,p: any(l+'='+' '.join(s)==pair for l,s in p)
for n,f in CLASSES.items():
    h=[w for w,p in d.items() if f(p)]; print(n,len(h),' '.join(h[:8]))
# word-final -ey for /i:/
fin=[w for w,p in d.items() if w.endswith('ey') and p[-1][1]==['i:'] ]
print('final -ey for /i:/',len(fin),'as ey:',sum(1 for w in fin if d[w][-1][0]=='ey'))
# ll as one group vs split
one=sum(1 for w,p in d.items() if any(l=='ll' or (l.endswith('ll') ) for l,s in p))
split=sum(1 for w,p in d.items() if any(a[0].endswith('l') and b[0].startswith('l') for a,b in zip(p,p[1:])))
print('ll one group',one,'split',split)
# -ically
ic=[w for w in d if w.endswith('ically')]; 
from collections import Counter
print('-ically',len(ic),Counter('·'.join(l for l,_ in d[w][-3:]) for w in ic).most_common(4))
for pat in ['ew=w','ce=ə','ce=ɛ','t=eɪ','g=g j','c=k j','n=n j','l=l j','t=ə','u=g w','ci=aɪ','er=r','qu=w','as=ʒ','us=ɪ','xh=z','cq=k','ie=ɪ','ue=u','u=j','e=u']:
    h=roots(has(pat)); print(f'{pat}\t{len(h)}\t{" ".join(h[:8])}')
