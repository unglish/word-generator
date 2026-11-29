"""Verify the hybrid matched externally executed branch outcomes on every tuning key."""
import gzip
import json
from itertools import zip_longest
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
hybrid = Path(sys.argv[1])
n = 0
for stream in sorted((hybrid/"cohorts").glob("*.jsonl.gz")):
    paths = [ROOT/f"tuning-{name}"/"cohorts"/stream.name for name in ("stable", "returned")]
    with gzip.open(stream, "rt") as trial, gzip.open(paths[0], "rt") as stable, gzip.open(paths[1], "rt") as returned:
        for lines in zip_longest(trial, stable, returned):
            a, b, c = map(json.loads, lines)
            assert a["key"] == b["key"] == c["key"] and a["draw"] == b["draw"] == c["draw"]
            # Intermediate observation stages differ on unsupported lengths
            # because a hook can emit an inert audit stage. All observed output
            # and selection fields, including the active branch slot, must match.
            quality = lambda row: {k: v for k, v in row.items() if k != "stressStages"}
            for label in ("A", "B", "P"):
                assert a["arms"][label] == b["arms"][label] == c["arms"][label]
            actual = a["arms"]["C"]
            expected = (c if actual["syllables"] == 4 else b)["arms"]["C"]
            assert quality(actual) == quality(expected), (stream.name, a["key"])
            n += 1
    print("branch parity", stream.name, flush=True)
assert n == 600000
print(f"Matched all {n} independently executed paired keys")
