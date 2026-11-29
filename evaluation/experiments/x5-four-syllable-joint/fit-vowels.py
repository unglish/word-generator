"""Match dictionary contour marginals under the generator's fixed ending mix and legal masks."""
from collections import Counter
from math import exp
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parent
source=json.loads((ROOT/"contour-fit.json").read_text())
observed=json.loads((ROOT/"development-late/vowel-compatibility.json").read_text())
ordinary=sorted(source["distributions"]["pooled"])
adjacent=lambda c:any(c[i] in "12" and c[i+1] in "12" for i in range(3))

def mask_counts(predicate):
    counts=Counter()
    for filename, stats in observed.items():
        family,block=filename.removesuffix(".pairs.gz").rsplit("-",1)
        if predicate(family,int(block)):
            counts.update({k.removeprefix("compat/"):n for k,n in stats.items() if k.startswith("compat/")})
    return counts

def allowed(contour, primary, secondary):
    return all(mark=="0" or mark=="1" and primary[i]=="1" or mark=="2" and secondary[i]=="1"
               for i,mark in enumerate(contour))

def cohort(counts):
    for k,n in counts.items():
        shape,primary,secondary,risk,previous=k.split("/")
        options=tuple((c, 0.25**sum(risk[i]=="1" and (previous[i]!="0")!=(c[i]!="0") for i in range(4)))
                      for c in ordinary if allowed(c,primary,secondary))
        yield shape,options,n

def expected(tables,rows):
    draws=Counter()
    for shape,options,n in rows:
        if not options:
            draws["unavailable"]+=n
            continue
        cell=tables[shape]
        weights=[(c,cell[c]*compatibility) for c,compatibility in options]
        factor=n/sum(w for c,w in weights)
        for c,w in weights: draws[c]+=factor*w
    return draws

train=mask_counts(lambda family,block: family=="production-lexicon-bare" and block<10)
hold=mask_counts(lambda family,block: family=="production-lexicon-bare" and block>=10)
other=mask_counts(lambda family,block: family=="production-lexicon-default")
reference=Counter()
for k,n in source["counts"].items():
    fold,length,kind,*contour=k.split("/")
    if fold in {"fold1","fold2","fold3","fold4"} and length=="4" and kind=="contour":
        reference[contour[0]]+=n
p_adj=sum(n for c,n in reference.items() if "2" in c and adjacent(c))/sum(n for c,n in reference.items() if "2" in c)
pooled=source["distributions"]["pooled"]
assert all(reference[c]==n for c,n in pooled.items())
categories={c:"single" if "2" not in c else "adjacent" if adjacent(c) else "separated" for c in ordinary}
groups=Counter()
for c,n in pooled.items(): groups[categories[c]]+=n
target_group={"single":groups["single"],"adjacent":(groups["adjacent"]+groups["separated"])*p_adj,
              "separated":(groups["adjacent"]+groups["separated"])*(1-p_adj)}
n_pooled=sum(pooled.values())
target={c:pooled[c]/groups[categories[c]]*target_group[categories[c]]/n_pooled for c in ordinary}
sec_counts=[sum(n for c,n in reference.items() if c[i]=="2") for i in range(4)]
secondary_mass=(groups["adjacent"]+groups["separated"])/n_pooled
slot_marginal=[secondary_mass*n/sum(sec_counts) for n in sec_counts]
for _ in range(1000):
    for i,desired in enumerate(slot_marginal):
        marks=[c for c in ordinary if c[i]=="2"]
        ratio=desired/sum(target[c] for c in marks)
        for c in marks: target[c]*=ratio
    for group in ("adjacent","separated"):
        marks=[c for c in ordinary if categories[c]==group]
        ratio=(target_group[group]/n_pooled)/sum(target[c] for c in marks)
        for c in marks: target[c]*=ratio
assert max(abs(sum(target[c] for c in ordinary if c[i]=="2")-slot_marginal[i])
           for i in range(4))<0.00001
bases={shape:dict(weights) for shape,weights in source["tables"].items()}
offset={c:0. for c in ordinary}
train_rows=list(cohort(train))
available=sum(n for _,options,n in train_rows if options)
penalty=1/available
support=0
max_gradient=1
for iteration in range(12000):
    tables={shape:{c:w*exp(offset[c]) for c,w in row.items()} for shape,row in bases.items()}
    distribution=expected(tables,train_rows)
    support=sum(distribution[c] for c in ordinary)
    actual={c:distribution[c]/support for c in ordinary}
    gradient={c:target[c]-actual[c]-penalty*offset[c] for c in ordinary}
    max_gradient=max(map(abs,gradient.values()))
    if max_gradient<0.00001: break
    for c in ordinary: offset[c]+=2*gradient[c]
    center=sum(offset.values())/len(offset)
    offset={c:w-center for c,w in offset.items()}
assert max_gradient<0.00001, max_gradient
record=dict(revision=source["revision"], referenceSHA256=source["referenceSHA256"], excludedDictionaryFold=0,
    dictionaryAdjacency=p_adj, dictionarySecondarySlots=slot_marginal, target=target, calibration=dict(iteration=iteration,maxGradient=max_gradient,regularization=penalty,offsets=offset),
    trainingMasks=train, heldoutMasks=hold, defaultMasks=other,
    expected=dict(train=expected(tables,train_rows),holdout=expected(tables,list(cohort(hold))),default=expected(tables,list(cohort(other)))),
    tables={shape:list(row.items()) for shape,row in tables.items()})
with (ROOT/"vowel-fit.json").open("x") as f:
    json.dump(record,f,indent=2)
    f.write("\n")
