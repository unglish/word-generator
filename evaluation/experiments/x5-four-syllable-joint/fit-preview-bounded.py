"""Calibrate ending-conditioned contours over exact native-phone preservation masks."""
from collections import Counter
from math import exp
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parent
read=lambda p:json.loads((ROOT/p).read_text())
reference=read("contour-fit.json")
prototype=read("vowel-fit.json")
target=prototype["target"]
contours=sorted(target)
capacity=read("preview-capacity-bounded.json")
bases={shape:dict(weights) for shape,weights in reference["tables"].items()}

def rows_for(predicate):
    result=Counter()
    for file,counts in capacity.items():
        profile,block=file.removesuffix(".pairs.gz").rsplit("-",1)
        if predicate(profile,int(block)): result.update(counts)
    rows=[]
    for mask,n in result.items():
        shape,options=mask.split("/")
        rows.append((shape,tuple(options.split(",")) if options else (),n))
    return rows

def expected(tables,rows):
    counts=Counter()
    for shape,options,n in rows:
        if not options:
            counts["unavailable"]+=n
            continue
        weights=tables[shape]
        factor=n/sum(weights[c] for c in options)
        for c in options: counts[c]+=factor*weights[c]
    return counts

train=rows_for(lambda p,b:p=="production-lexicon-bare" and b<10)
held=rows_for(lambda p,b:p=="production-lexicon-bare" and b>=10)
default=rows_for(lambda p,b:p=="production-lexicon-default")
support=sum(n for _,options,n in train if options)
penalty=1/support
offset={c:0. for c in contours}
for iteration in range(12000):
    tables={shape:{c:w*exp(offset[c]) for c,w in ws.items()} for shape,ws in bases.items()}
    forecast=expected(tables,train)
    gradient={c:target[c]-forecast[c]/support-penalty*offset[c] for c in contours}
    if max(map(abs,gradient.values()))<0.00001: break
    for c in contours: offset[c]+=2*gradient[c]
    center=sum(offset.values())/len(offset)
    offset={c:w-center for c,w in offset.items()}
assert max(map(abs,gradient.values()))<0.00001
record={k:reference[k] for k in ("revision","referenceSHA256","excludedDictionaryFold")}
record.update(target=target, offsets=offset, ridge=penalty, iterations=iteration,
    trainingMasks=train, heldoutMasks=held, defaultMasks=default,
    expected={"train":forecast,"held":expected(tables,held),"default":expected(tables,default)},
    tables={shape:list(row.items()) for shape,row in tables.items()})
with (ROOT/"preview-bounded-fit.json").open("x") as f:
    json.dump(record,f,indent=2)
    f.write("\n")
