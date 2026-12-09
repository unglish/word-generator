# usage: diff.py base.tsv run.tsv [sample_n]  -> changed count + fixed-stride sample of changed roots
import sys
def load(p): return dict(l.rstrip('\n').split('\t') for l in open(p))
b=load(sys.argv[1]); r=load(sys.argv[2])
order=[l.split('\t')[0] for l in open(sys.argv[1])]
changed=[w for w in order if b[w]!=r.get(w)]
print('changed',len(changed))
n=int(sys.argv[3]) if len(sys.argv)>3 else 40
if n:
    step=max(1,len(changed)//n)
    for k,w in enumerate(changed[::step][:n]):
        print(f"{k+1:2d}. {w}\n     before {b[w].replace('|',' · ')}\n     after  {r[w].replace('|',' · ')}")
