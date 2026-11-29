"""Summarize recorded work and the largest gap between real units."""
from collections import defaultdict
import json
from pathlib import Path
import sys

for target in map(Path, sys.argv[1:]):
    rows = defaultdict(lambda: {"completed": 0, "largest": 0, "stalls": 0})
    started = {}
    for line in (target/"progress.jsonl").read_text().splitlines():
        e = json.loads(line)
        key = e["phase"], e["task"]
        row = rows[e["phase"]]
        event = e["event"]
        if event == "start":
            started[key] = e["seconds"]
        if event == "unit":
            row["largest"] = max(row["largest"], e["seconds"] - started[key])
            row["completed"] += 1
            started[key] = e["seconds"]
        if event == "exit":
            row["largest"] = max(row["largest"], e["seconds"] - started.pop(key))
        if event == "stall":
            row["stalls"] += 1
    assert not started, target
    print(target, json.dumps(rows, sort_keys=True))
