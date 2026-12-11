"""For seeds whose word changed but kept its pronunciation, what replaced each
hard-read g for /dʒ/ or /ʒ/, and a spread of paired examples.

Usage: python3 -I replacements.py <before.jsonl> <after.jsonl> <pairs.tsv>
"""
import json
import sys
from collections import Counter, defaultdict

before_path, after_path, pairs_path = sys.argv[1:4]
same = {}
for line in open(pairs_path):
    seed, bw, aw, bipa, aipa, kind = line.rstrip("\n").split("\t")
    if kind == "same-ipa":
        same[int(seed)] = (bw, aw, bipa)


def load(path):
    out = {}
    for line in open(path):
        d = json.loads(line)
        if d["seed"] in same:
            out[d["seed"]] = d
    return out


b, a = load(before_path), load(after_path)
swap = Counter()
by_kind = defaultdict(list)
for seed in sorted(same):
    bs = [s.split(">") for s in b[seed]["gs"]]
    as_ = [s.split(">") for s in a[seed]["gs"]]
    if len(bs) != len(as_):
        by_kind["other"].append(seed)
        continue
    for (bsound, bem), (asound, aem) in zip(bs, as_):
        if bsound in ("dʒ", "ʒ") and bem in ("g", "gg") and aem != bem:
            swap[(bsound, bem, aem)] += 1
            by_kind[(bsound, aem)].append(seed)
print("replacements (sound, before, after):")
for k, n in swap.most_common():
    print("  ", *k, n)
print("examples:")
for kind, seeds in sorted(by_kind.items(), key=lambda kv: -len(kv[1])):
    for seed in seeds[:3]:
        bw, aw, ipa = same[seed]
        print(f"  {kind}\t{seed}\t{bw} -> {aw}\t/{ipa}/")
