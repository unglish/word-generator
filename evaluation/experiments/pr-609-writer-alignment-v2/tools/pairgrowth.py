# usage: pairgrowth.py base.tsv run.tsv [k] -> pair types whose root count grew most (new-error detector)
import sys
from collections import Counter
def roots(p):
    c=Counter(); ex={}
    for l in open(p):
        w,a=l.rstrip('\n').split('\t')
        for pr in set(a.split('|')):
            c[pr]+=1; ex.setdefault(pr,[]).append(w)
    return c,ex
b,_=roots(sys.argv[1]); r,ex=roots(sys.argv[2])
k=int(sys.argv[3]) if len(sys.argv)>3 else 25
grow=sorted(((r[p]-b[p],p) for p in r if r[p]>b[p]), reverse=True)[:k]
for d,p in grow: print(f"+{d}\t{p}\t(base {b[p]}, now {r[p]})\t{', '.join(ex[p][:6])}")
