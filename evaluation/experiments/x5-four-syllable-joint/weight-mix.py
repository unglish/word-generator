"""Reference and generator weight/ending denominators, from aligned trace inputs."""
from collections import Counter
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent
read=lambda p:json.loads(p.read_text())
ref=read(ROOT/"contour-fit.json")
sources={"dictionary": (ref["counts"],"all/4/")}
arms=(("development","A"),("development","B"),("development","C"),("development","J"),("development","E"),
      ("development-late","L"),("development-vowels","M"),("development-preview","N"),("development-wider","O"),("replication","A"),("replication","B"),("replication","C"),("replication","O"))
for dirname,arm in arms:
    for target in ("production","control"):
        for profile in ("lexicon-bare","lexicon-default"):
            counts=Counter()
            rows=sorted((ROOT/dirname).glob(f"{target}-{profile}-*.json"))
            if len(rows)!=15:
                continue
            for p in rows: counts.update(read(p)["arms"][arm]["counts"])
            prefix="replication/" if dirname=="replication" else ""
            sources[f"{prefix}{target}/{profile}/{arm}"]=(counts,"inferred/4/")
def table(counts, prefix):
    secondary=Counter()
    weight_by_position=Counter()
    coda_mix=Counter()
    ending=Counter()
    for path,count in counts.items():
        if not path.startswith(prefix): continue
        name,*rest=path.removeprefix(prefix).split("/")
        if name=="secondaryWeight":
            i,weight=rest
            secondary[weight]+=count
            weight_by_position[f"{i}/{weight}"]+=count
        elif name=="ending":
            label,contour=rest
            ending[label]+=count
            if contour=="2010": ending[label+"/2010"]+=count
        elif name=="shape":
            shape,contour=rest
            coda_mix[shape]+=count
    return dict(secondaryWeights=secondary, secondaryBySlot=weight_by_position,
                weightDenominator=sum(secondary.values()), alignedEnding=ending,
                inferredCodaPair=coda_mix, rootDenominator=sum(coda_mix.values()))
results={k:table(counts,prefix) for k,(counts,prefix) in sources.items()}
out=ROOT/"weight-and-ending-mix.json"
out.write_text(json.dumps(results,indent=2)+"\n")
