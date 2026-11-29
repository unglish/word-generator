"""Count archived audited-min3 dictionary roots and saved development outcomes."""
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path

OLD = Path(__file__).resolve().parent.parent / "x5-local"

def dictionary():
    roots = set()
    groups = defaultdict(Counter)
    with gzip.open(OLD / "inputs/mapped-roots.jsonl.gz", "rt") as f:
        for line in f:
            word = json.loads(line)
            spelling = word["source"]["spelling"]
            assert spelling not in roots
            roots.add(spelling)
            split = word["splits"]["audited-min3"]
            groups["coverage"][split["status"]] += 1
            if split["status"] != "inferred":
                continue
            phones = word["phones"]
            syllables = split["syllables"]
            marks = [max(phones[i]["stress"] for i in s["nucleus"]) for s in syllables]
            primary = next((i for i, s in enumerate(marks) if s == 1), -1)
            counts = groups[str(len(syllables))]
            counts["n"] += 1
            counts["secondary"] += 2 in marks
            counts[f"primary/{primary}"] += 1
            counts[f"template/{''.join(map(str, marks))}"] += 1
            for i, mark in enumerate(marks):
                if mark == 2:
                    counts[f"secondary/{i}/primary/{primary}/{'closed' if syllables[i]['coda'] else 'open'}"] += 1
    return groups

def production_bare(directory):
    groups = defaultdict(Counter)
    paths = sorted(directory.glob("production-lexicon-bare-*.jsonl.gz"))
    assert len(paths) == 5
    for path in paths:
        meta = json.loads(path.with_name(path.name.removesuffix(".jsonl.gz") + ".json").read_text())
        with gzip.open(path, "rt") as f:
            for line in f:
                for label, row in json.loads(line)["arms"].items():
                    root = row["root"]
                    for fold in [meta["fold"], "all"]:
                        counts = groups[f"{label}/{fold}/{len(root)}"]
                        counts["n"] += 1
                        template = row["template"]
                        primary = template.find("ˈ")
                        planned = "ˌ" in template
                        counts["planned"] += planned
                        counts["secondary"] += row["retainedSecondary"]
                        counts[f"primary/{primary}"] += 1
                        counts[f"template/{template}"] += 1
                        for i, s in enumerate(root):
                            vowel = '+'.join(s["nucleus"])
                            close = "closed" if s["coda"] else "open"
                            if i < len(template) and template[i] == "ˌ":
                                counts[f"planned/{i}/primary/{primary}/{close}"] += 1
                                if s.get("stress") != "ˌ":
                                    counts[f"lost/{i}/{vowel}"] += 1
                            if s.get("stress") == "ˌ":
                                counts[f"secondary/{i}/primary/{primary}/{close}"] += 1
    return groups

if __name__ == "__main__":
    import sys
    cohorts = Path(sys.argv[1]) if len(sys.argv) > 1 else OLD / "results/development"
    print(json.dumps({"dictionary": dictionary(), "generator": production_bare(cohorts)}, indent=2, sort_keys=True))
