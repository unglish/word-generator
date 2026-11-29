"""Calibrate presence against C's realized primary mixture and stress eligibility."""
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
from baseline import OLD, dictionary

reference = dictionary()
folds = defaultdict(Counter)
for path in (OLD / "results/development").glob("production-lexicon-bare-*.jsonl.gz"):
    fold = json.loads(path.with_name(path.name.removesuffix(".jsonl.gz") + ".json").read_text())["fold"]
    with gzip.open(path, "rt") as f:
        for line in f:
            root = json.loads(line)["arms"]["C"]["root"]
            size = len(root)
            if size not in (2, 3, 4):
                continue
            primary = next(i for i, s in enumerate(root) if s.get("stress") == "ˈ")
            folds[fold][size, primary, "n"] += 1
            if any(i != primary and all(v not in ("ə", "ɚ") for v in s["nucleus"]) for i, s in enumerate(root)):
                folds[fold][size, primary, "eligible"] += 1

fits = {}
for omit in range(6):
    tally = sum((row for fold, row in folds.items() if fold != omit), Counter())
    table = {}
    for size in (2, 3, 4):
        d = reference[str(size)]
        total = sum(tally[size, p, "n"] for p in range(size))
        q = d["secondary"] / d["n"]
        rates = {}
        for p in range(size):
            hits = sum(v for k, v in d.items() if k.startswith("template/") and k[9:].find("1") == p and "2" in k[9:])
            rates[p] = hits / d[f"primary/{p}"]
        def expected(extra):
            return sum(min(tally[size,p,"eligible"], tally[size,p,"n"] * min(1,max(0,r+extra)))
                       for p,r in rates.items())/total
        low, high = -1, 1
        for _ in range(40):
            mid = (low + high) / 2
            if expected(mid) < q:
                low = mid
            else:
                high = mid
        for p, rate in rates.items():
            present = tally[size,p,"eligible"]
            probability = min(1, max(0, rate+high)*tally[size,p,"n"]/present) if present else 0
            weights = [[d.get(f"secondary/{i}/primary/{p}/{c}", 0) for c in ("open","closed")] for i in range(size)]
            table[f"{size}/{p}"] = {"probability":probability,"weights":weights}
    fits[str(omit)] = table
Path("rhythm-fit.json").write_text(json.dumps(fits, indent=2)+"\n")
