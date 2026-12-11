"""Count g-family spellings of /dʒ/ and /ʒ/ by the letter that follows them.

Usage: python3 -I count.py <dump.jsonl> [examples_out.tsv]

A unit is a grapheme selection whose emitted letters spell /dʒ/ or /ʒ/ and end
in g (g, gg, dg). Its next letter is read from the finished word when the root
sits in it unchanged, otherwise from the root (or the suffix's first letter
when the unit ends the root). "end" means nothing follows.
"""
import json
import sys
from collections import Counter

SOFT = set("eiy")
path = sys.argv[1]
examples = open(sys.argv[2], "w") if len(sys.argv) > 2 else None

units = Counter()          # (sound, form, where) -> count, where = soft|hard|end
hard_next = Counter()      # (sound, form, next letter) for hard
words_with_hard = 0
total = 0
for line in open(path):
    d = json.loads(line)
    if "error" in d:
        continue
    total += 1
    w, root_w = d["w"], d.get("rootW") or d["w"]
    pre = d.get("pre") or ""
    suf = d.get("suf") or ""
    in_word = w.startswith(pre) and w[len(pre):].startswith(root_w)
    offset = 0
    hit = False
    for sel in d["gs"]:
        sound, _, emitted = sel.partition(">")
        end = offset + len(emitted)
        if sound in ("dʒ", "ʒ") and emitted in ("g", "gg", "dg"):
            if in_word:
                rest = w[len(pre) + end:]
            else:
                rest = root_w[end:] or suf
            nxt = rest[:1]
            where = "end" if not nxt else ("soft" if nxt in SOFT else "hard")
            units[(sound, emitted, where)] += 1
            if where != "soft":
                hard_next[(sound, emitted, nxt or "$")] += 1
                hit = True
                if examples:
                    examples.write(f"{d['seed']}\t{w}\t{d['ipa']}\t{sound}\t{emitted}\t{nxt or '$'}\n")
        offset = end
    words_with_hard += hit

print(f"{path}: {total} words, {words_with_hard} with a hard-read g unit")
for key in sorted(units):
    print("  ", *key, units[key])
print("  hard next letters:")
for key, n in hard_next.most_common(40):
    print("    ", *key, n)
