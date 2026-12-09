# usage: score.py gold.tsv run.tsv [base.tsv]  -> accuracy by class, misses
import sys
from collections import defaultdict
def parse(a): return [(p.split('=')[0], p.split('=')[1]) for p in a.split('·')]
def load_run(path):
    d={}
    for line in open(path):
        w,a=line.rstrip('\n').split('\t'); d[w]=[(p.split('=')[0],p.split('=')[1]) for p in a.split('|')]
    return d
gold=[l.rstrip('\n').split('\t') for l in open(sys.argv[1])]
run=load_run(sys.argv[2])
base=load_run(sys.argv[3]) if len(sys.argv)>3 else run
tot=defaultdict(int); ok=defaultdict(int); misses=[]
for cls,w,alts in gold:
    alts=[parse(a.strip()) for a in alts.split(' | ')]
    b=base[w]
    for a in alts:  # validate gold against letters and sounds
        assert ''.join(l for l,_ in a)==w, (w,a)
        assert ' '.join(s for _,s in a)==' '.join(s for _,s in b), (w,a,b)
    tot[cls]+=1
    if run.get(w) in alts: ok[cls]+=1
    else: misses.append((cls,w,'·'.join(f'{l}={s}' for l,s in run.get(w,[]))))
order=['c1','c2','c3','ti','swap','small','pair','ordinary']
print('\t'.join(f'{c} {ok[c]}/{tot[c]}' for c in order), f"\tALL {sum(ok.values())}/{sum(tot.values())}")
if '-v' in sys.argv or len(sys.argv)>4:
    for m in misses: print('  miss',*m)
