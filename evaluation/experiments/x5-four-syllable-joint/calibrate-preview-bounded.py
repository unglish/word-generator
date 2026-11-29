"""Fit within fixed reference bands when exact joint marginals conflict with the preview mask."""
from collections import Counter
from math import exp
from pathlib import Path
import json

ROOT=Path(__file__).resolve().parent
read=lambda p:json.loads((ROOT/p).read_text())
model=read("preview-bounded-fit.json")
ref=read("development-vowels/summary.json")["target"]
contours=sorted(model["target"])
index={c:i for i,c in enumerate(contours)}
adjacent=lambda c:any(c[i] in "12" and c[i+1] in "12" for i in range(3))
events={}
for i in range(4):
    events[f"primary/{i+1}"]=(lambda c,i=i:c[i]=="1",lambda c:True)
    events[f"secondarySlot/{i+1}"]=(lambda c,i=i:c[i]=="2",lambda c:"2" in c)
events["adjacency"]=(adjacent,lambda c:"2" in c)
events["secondary/4"]=(lambda c:"2" in c,lambda c:True)
for c in contours:
    events[f"contour/{c}"]=(lambda other,c=c:other==c,lambda c:True)
base_tables={k:[dict(v)[c] for c in contours] for k,v in model["tables"].items()}

def shape_options(rows):
    return [(shape,[index[c] for c in options],n) for shape,options,n in rows if options]

def marginals(tables, rows):
    count=[0.]*len(contours)
    total=0
    for shape,options,n in rows:
        row=tables[shape]
        factor=n/sum(row[i] for i in options)
        for i in options:count[i]+=row[i]*factor
        total+=n
    return [x/total for x in count]

def rate_table(dist):
    return {name:100*sum(p for c,p in zip(contours,dist,strict=True) if yes(c))
            /sum(p for c,p in zip(contours,dist,strict=True) if denominator(c))
            for name,(yes,denominator) in events.items()}

# Marginal rates become linear inequalities after multiplying by their denominators.
# Half a point of extra margin handles the small observed stable-fallback share.
clearance=4.5
constraints=[]
for name,(yes,denom) in events.items():
    truth=ref[name]["pct"]
    lo=max(0,truth-clearance)/100
    hi=min(100,truth+clearance)/100
    for cutoff,direction in [(lo,1),(hi,-1)]:
        constraints.append([direction*(int(yes(c))-cutoff*int(denom(c))) for c in contours])
dual=[0.]*len(constraints)
train=shape_options(model["trainingMasks"])
for iteration in range(15000):
    multipliers=[exp(sum(w*line[i] for w,line in zip(dual,constraints,strict=True)))
                 for i in range(len(contours))]
    table={s:[w*v for w,v in zip(weights,multipliers,strict=True)] for s,weights in base_tables.items()}
    dist=marginals(table,train)
    deficits=[sum(p*v for p,v in zip(dist,condition,strict=True)) for condition in constraints]
    if min(deficits)>-0.0001: break
    dual=[max(0.,w-4*e) for w,e in zip(dual,deficits,strict=True)]
print("iterations",iteration, "largest deficit",round(-min(deficits),6))
assert min(deficits)>-0.0015, "Training preview masks cannot attain the guarded fit"
model["bandFit"]={"widthInPercentagePoints":clearance,"iterations":iteration,"dual":dual,
    "posterior":{phase:rate_table(marginals(table,shape_options(model[phase])))
      for phase in ("trainingMasks","heldoutMasks","defaultMasks")}}
model["tables"]={k:list(zip(contours,row,strict=True)) for k,row in table.items()}
for phase,values in model["bandFit"]["posterior"].items():
    print(phase,sorted([(k,round(v-ref[k]["pct"],2)) for k,v in values.items()],key=lambda p:-abs(p[1]))[:7])
with (ROOT/"preview-final-fit.json").open("x") as f:
    json.dump(model,f,indent=2)
    f.write("\n")
