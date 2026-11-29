"""Whole-shard pairing and phase attribution for the four-syllable decisions."""
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean, median
import gzip
import json
import sys

ROOT=Path(__file__).resolve().parent
directory=ROOT/sys.argv[1]
summary=json.loads((directory/"summary.json").read_text())
labels=tuple(next(iter(summary["cells"].values()))["arms"])
pairs=defaultdict(lambda: defaultdict(list))
cases={}
severity={}
for path in sorted(directory.glob("*.pairs.gz")):
    cell=path.name.rsplit("-",1)[0].replace("-lexicon-", "/lexicon-", 1)
    with gzip.open(path,"rt") as source:
        for line in source:
            key,*words=json.loads(line)
            row=dict(zip(labels,words,strict=True))
            for label in labels[3:]:
                stable,candidate=row["C"],row[label]
                if len(stable["r"]) != 4:
                    assert stable == candidate
                    if stable.get("t") and (stable.get("x") in ("tion","sion")) and len(stable["s"]) == 4:
                        cases.setdefault((cell,label,"suffixReturned4FromShorterRoot"),(key,row))
                    continue
                score=stable["i"]
                if score is None or candidate["i"] is None:
                    continue
                delta=candidate["i"]-score
                w="sameWinner" if stable["w"] == candidate["w"] else "differentWinner"
                scope="affixed" if stable["t"] else "bare"
                before,after=stable["r"],candidate["r"]
                labels_for_pair=["all",w, scope, "before/"+before, "after/"+after,
                                 "plan/"+candidate["p"],"ending/"+candidate["f"],
                                 "transferred-primary" if before.index("1") != after.index("1") else "same-primary"]
                for group in labels_for_pair:
                    pairs[cell,label][group].append(delta)
                for case, holds in {
                    "lossSameWinner": delta < -0.5 and w=="sameWinner" and after=="2010",
                    "gainSameWinner": delta > 0.5 and w=="sameWinner" and after=="2010",
                    "noSecondary": "2" in before and "2" not in after,
                    "firstSecondaryThirdPrimary": before!="2010" and after=="2010",
                    "penultimateShapeShift": "J" in row and "E" in row and row["J"]["r"] != row["E"]["r"] and len(row["E"]["p"])==2,
                    "affricateEnding": candidate["f"]=="affricate-an",
                    "fricativeEnding": candidate["f"]=="fricative-an",
                    "differentWinner": w=="differentWinner",
                }.items():
                    if holds:
                        cases.setdefault((cell,label,case),(key,row))

def stat(values):
    return dict(n=len(values), mean=mean(values), median=median(values),
                wins=sum(d>0 for d in values), ties=sum(d==0 for d in values), losses=sum(d<0 for d in values))
results = {"/".join(group):{stratum:stat(v) for stratum,v in sorted(data.items())}
           for group,data in sorted(pairs.items())}
witnesses={"/".join(group):{"key":key,"outputs":row} for group,(key,row) in sorted(cases.items())}
assert all(row["n"]==summary["cells"][group.rsplit("/",1)[0]]["pairs"][group[-1]+"-C/root4"]["n"]
           for group,category in results.items() for kind,row in category.items() if kind=="all")
(directory/"diagnostics.json").write_text(json.dumps(dict(quality=results,witnesses=witnesses),indent=2)+"\n")
