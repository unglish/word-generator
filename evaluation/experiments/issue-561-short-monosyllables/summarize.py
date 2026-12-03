"""Summarize the traced blocks against the pinned, aligned ordinary spelling rows."""
from collections import Counter
import gzip
from hashlib import sha256
import json
from math import sqrt
from pathlib import Path
from statistics import stdev
import sys

out = Path(sys.argv[1])
corpus = Path("evaluation/quality/uci/data")
descriptor = json.loads((corpus / "reference.json").read_text())["descriptor"]
spellings = Path("data/cmu/ordinary/spellings.txt").read_bytes()
phones = gzip.decompress((corpus / "ordinary-surface-phones.txt.gz").read_bytes())
for content, field in [(spellings, "ordinarySpellingsSha256"), (phones, "rowsSha256")]:
    assert sha256(content).hexdigest() == descriptor["provenance"][field]
rows = zip(spellings.decode().splitlines(), phones.decode().splitlines(), strict=True)
vowels = set("AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW".split())
cmu = Counter(str(len(w)) for w, row in rows if sum(p in vowels for p in row.split()) == 1)

def stats(c):
    metrics = [c["2"], c["3"], sum(v for k, v in c.items() if int(k) <= 3)]
    return {"monosyllables": c.total(), "counts": metrics, "percent": [v*100/c.total() for v in metrics]}

def sum_rows(rows, key):
    return sum((Counter(row[key]) for row in rows), Counter())

results = {"cmu": stats(cmu)}
for variant, blocks_per_seed in [("fitted", 10), ("unscheduled", 1), ("raisedPeak", 1)]:
    files = sorted(out.glob(variant + "-*.json"))
    assert len(files) == 5
    data = [json.loads(f.read_text()) for f in files]
    assert all(len(r["blocks"]) == blocks_per_seed and r["drawsPerBlock"] == 10_000 for r in data)
    blocks = [sum_rows(rows, "counts") for rows in zip(*(s["blocks"] for s in data), strict=True)]
    results[variant] = {
        "bySeed": {s["seed"]: stats(sum_rows(s["blocks"], "counts")) for s in data},
        "byBlock": [stats(b) for b in blocks],
        "pooled": stats(sum(blocks, Counter())),
        "firstBlockOutcomes": sum_rows([s["blocks"][0] for s in data], "outcomes"),
    }
results["blockSDpp"] = list(map(stdev, zip(*(b["percent"] for b in results["fitted"]["byBlock"]))))
bounds = []
for fitted, targetPercent in zip((0.0081, 0.0510, 0.0591), results["cmu"]["percent"]):
    target = targetPercent / 100
    bounds.append([100 * (fitted-3*sqrt(fitted*(1-fitted)/10_000)),100 * (target+3*sqrt(target*(1-target)/10_000))])
results["gateBoundsPercent"] = bounds
print(json.dumps(results, indent=2))
