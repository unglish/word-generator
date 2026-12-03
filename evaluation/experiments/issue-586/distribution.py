"""Spellings and written trigram JS against the filtered ordinary CMU reference."""
import collections
import gzip
import json
import math
import pathlib
import sys

ref = json.loads(pathlib.Path(sys.argv[1]).read_text())
def grams(w):
    return [w[i:i+3] for i in range(len(w)-2) if all('a' <= c <= 'z' for c in w[i:i+3])]
def jsd(obs):
    den=sum(obs.values()); refden=sum(ref.values()); total=0
    for g in sorted(set(obs)|set(ref)):
        a=obs.get(g,0)/den; b=ref.get(g,0)/refden; mixture=(a+b)/2
        if a: total+=a*math.log2(a/mixture)/2
        if b: total+=b*math.log2(b/mixture)/2
    return total
out={}
for label,root in zip(('before','after'),map(pathlib.Path,sys.argv[2:4])):
    counts=collections.defaultdict(collections.Counter); words=collections.defaultdict(set); letter=collections.Counter()
    for shard in root.glob('*.gz'):
        profile=shard.name[:-9].rsplit('-',1)[0]
        for line in gzip.open(shard,'rt'):
            token=json.loads(line)[4];words[profile].add(token);letter[profile]+=len(token)
            counts[profile].update(grams(token.lower()))
    for p,c in counts.items():
        out.setdefault(p,{})[label]={'uniqueSpellings':len(words[p]),'letters':letter[p],'trigramJSDbits':jsd(c)}
pathlib.Path(sys.argv[4]).write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(out,indent=2))
