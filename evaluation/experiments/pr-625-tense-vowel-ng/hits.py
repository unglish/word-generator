# List seeds whose final lexical root has a banned vowel + /ŋ/ rime.
# Usage: python3 -I hits.py <dump.jsonl>
import sys, json

B = {"i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"}
hits = []
for line in open(sys.argv[1], encoding="utf-8"):
    r = json.loads(line)
    if any("ŋ" in s["c"] and any(n in B for n in s["n"]) for s in r.get("root") or []):
        hits.append((r["seed"], r["w"], r["ipa"], r["repairs"]))
print(len(hits))
for h in hits:
    print(*h, sep="\t")
