"""Prepare a small blind sheet after a qualifying terminal decision."""
import gzip
from hashlib import sha256
import json
from pathlib import Path
import random
import sys


directory = Path(sys.argv[1])
assert json.loads((directory/"decision.json").read_text())["qualifies"]
buckets = {}
for path in sorted((directory/"cohorts").glob("production-*.jsonl.gz")):
    profile = "Bare" if "lexicon-bare" in path.name else "Affix-enabled"
    with gzip.open(path, "rt") as words:
        for line in words:
            row = json.loads(line)
            arms = row["arms"]
            n = arms["C"]["syllables"]
            if n not in (2, 3, 4) or arms["C"]["ipa"] == arms["P"]["ipa"]:
                continue
            morphology = arms["C"]["morphology"]
            category = "bare" if morphology in ("bare", "disabled") else "affixed"
            group = (profile, n, category)
            rank = sha256(("listening/v1/" + row["key"]).encode()).hexdigest()
            queue = buckets.setdefault(group, [])
            row["source"] = path.name
            queue.append((rank, row))
            queue.sort(key=lambda item: item[0])
            del queue[2:]

rng = random.Random(0x58325353)
samples = [r for bucket in buckets.values() for _, r in bucket]
rng.shuffle(samples)
lines = [
    "# Blind pronunciation prompts", "",
    "Each row contains three outputs generated from one input. Read the IPA aloud, "
    "then record which sounds most natural, or a tie. Note any change in rhythm "
    "or word shape. Read the answer key after you finish.", "",
    "| Row | Option A | Option B | Option C |",
    "| --- | --- | --- | --- |",
]
answers = {}
for index, row in enumerate(samples, 1):
    order = ["A", "P", "C"]
    rng.shuffle(order)
    options = [f"{row['arms'][label]['spelling']} /{row['arms'][label]['ipa']}/" for label in order]
    lines.append(f"| {index} | " + " | ".join(options) + " |")
    answers[index] = {"source": row["source"], "key": row["key"], "draw": row["draw"],
                      "options": dict(zip("ABC", order))}
(directory/"blind.md").write_text("\n".join(lines) + "\n")
(directory/"blind.key.json").write_text(json.dumps(answers, indent=2) + "\n")
