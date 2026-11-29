#!/usr/bin/env python3
import gzip
import itertools
import json
import subprocess
import sys
from pathlib import Path

directory = Path(sys.argv[1])
counts = {}
for local in sorted(directory.glob("production-lexicon-bare-*.jsonl.gz")):
    seed = local.name.removesuffix(".jsonl.gz").split("-")[-1]
    archive = ("archive/pr-568:evaluation/experiments/x5-syllabified-root-reference"
               f"/draws/gold-{seed}.jsonl.gz")
    pinned = subprocess.check_output(["git", "show", archive])
    gold = gzip.decompress(pinned).splitlines()
    n = 0
    with gzip.open(local, "rt") as file:
        for line, expected in itertools.zip_longest(file, gold):
            row = json.loads(line)
            a = row["arms"]["A"]
            earlier = json.loads(expected)
            assert row["draw"] == earlier["draw"] == n
            assert a["spelling"] == earlier["spelling"]
            root = [[slot.get("stress"), [slot[part] for part in ("onset", "nucleus", "coda")]]
                    for slot in a["root"]]
            gold_root = [[slot.get("stress"), [[p[0] for p in part] for part in slot["slots"]]]
                         for slot in earlier["root"]]
            assert root == gold_root, (local, n, root, gold_root)
            n += 1
    assert n == 10000, local
    counts[seed] = n
assert len(counts) == 5
print(json.dumps({"archive": "archive/pr-568", "matchedSpellingAndSuppliedRoot": counts,
                  "total": sum(counts.values())}, indent=2))
