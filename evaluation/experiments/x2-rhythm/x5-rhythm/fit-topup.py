"""Fit added stress probabilities using C's completed, fold-excluded roots."""
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path

from baseline import OLD, dictionary

BLOCKED = {"ə", "ɚ"}
REDUCTION_SOURCES = {"ʌ", "ɛ", "ɑ", "ɔ", "æ", "ɜ", "ɪ"}

ref = dictionary()
folds = defaultdict(Counter)
cells = {}
for n in (2, 3, 4):
    for p in range(n):
        d = ref[str(n)]
        weights = [[d.get(f"secondary/{i}/primary/{p}/{c}", 0)
                    for c in ("open", "closed")] for i in range(n)]
        marked = sum(v for k,v in d.items() if k.startswith("template/") and k[9:].find("1") == p and "2" in k[9:])
        cells[n,p] = dict(weights=weights, rate=marked/d[f"primary/{p}"])

for path in sorted((OLD/"results/development").glob("production-lexicon-bare-*.jsonl.gz")):
    meta = json.loads(path.with_name(path.name.removesuffix(".jsonl.gz")+".json").read_text())
    with gzip.open(path,"rt") as f:
        for line in f:
            root = json.loads(line)["arms"]["C"]["root"]
            n = len(root)
            if n not in (2,3,4):
                continue
            p = next(i for i,s in enumerate(root) if s.get("stress") == "ˈ")
            row = folds[meta["fold"]]
            row[n,p,"total"] += 1
            if any(s.get("stress") == "ˌ" for s in root):
                row[n,p,"retained"] += 1
                continue
            weights = cells[n,p]["weights"]
            if any(i != p and weights[i][bool(s["coda"])]
                   and not set(s["nucleus"]) & (BLOCKED | REDUCTION_SOURCES) for i,s in enumerate(root)):
                row[n,p,"addable"] += 1

fits = {}
capacity = {}
for omit in range(6):
    pooled = sum((row for fold,row in folds.items() if omit != fold), Counter())
    table = {}
    for n in (2,3,4):
        total = sum(pooled[n,p,"total"] for p in range(n))
        target = ref[str(n)]["secondary"]/ref[str(n)]["n"]
        retained = sum(pooled[n,p,"retained"] for p in range(n))
        def additions(p, shift):
            remaining = (cells[n,p]["rate"]+shift) * pooled[n,p,"total"] - pooled[n,p,"retained"]
            return max(0, min(remaining, pooled[n,p,"addable"]))
        low, high = -1, 1
        for _ in range(40):
            mid = (low+high)/2
            if retained+sum(additions(p,mid) for p in range(n)) < target*total:
                low=mid
            else:
                high=mid
        for p in range(n):
            addable=pooled[n,p,"addable"]
            table[f"{n}/{p}"] = dict(weights=cells[n,p]["weights"],probability=additions(p,high)/addable if addable else 0)
        capacity[f"{omit}/{n}"] = dict(total=total, retained=retained,
            addable=sum(pooled[n,p,"addable"] for p in range(n)),target=target,
            predicted=(retained+sum(additions(p,high) for p in range(n)))/total)
    fits[str(omit)] = table

Path("topup-fit.json").write_text(json.dumps(fits,indent=2)+"\n")
Path("topup-capacity.json").write_text(json.dumps(capacity,indent=2)+"\n")
