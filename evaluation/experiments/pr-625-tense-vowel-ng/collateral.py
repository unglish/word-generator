# Classify words that changed without having a banned root rime before.
# Usage: python3 -I collateral.py <before.jsonl> <after.jsonl>
import sys, json, collections

B = {"i:", "u", "eɪ", "aɪ", "aʊ", "əʊ", "ɔɪ", "ɜ", "ʊ"}


def load(p):
    return {r["seed"]: r for r in map(json.loads, open(p, encoding="utf-8"))}


def banned(r):
    return any("ŋ" in s["c"] and any(n in B for n in s["n"]) for s in r.get("root") or [])


before, after = load(sys.argv[1]), load(sys.argv[2])
cats = collections.Counter()
examples = collections.defaultdict(list)
for s in before:
    b, a = before[s], after[s]
    if b["w"] == a["w"] and b["ipa"] == a["ipa"] or banned(b):
        continue
    br, ar = b.get("root") or [], a.get("root") or []
    same_len = len(br) == len(ar)
    diff = [i for i in range(min(len(br), len(ar))) if br[i] != ar[i]] if same_len else None
    if same_len and len(diff) == 1:
        i = diff[0]
        sb, sa = br[i], ar[i]
        if sb["n"] == sa["n"] and sb["o"] == sa["o"]:
            cat = f"coda redrawn after the same {'tense' if sb['n'][0] in B else 'lax'} vowel ({'final' if i == len(br) - 1 else 'non-final'} syllable)"
        elif sb["c"] == sa["c"] and sb["o"] == sa["o"] and "ŋ" in sb["c"]:
            cat = "nucleus repaired from a smaller pool before an /ŋ/ coda"
        elif sb["c"] == sa["c"] and sb["o"] == sa["o"]:
            cat = "nucleus changed, coda kept (no /ŋ/)"
        else:
            cat = "one root syllable changed in onset and rime"
    elif same_len and not diff:
        cat = "same root, different affix or spelling"
    else:
        cat = "different root returned (a root attempt changed)"
    cats[cat] += 1
    if len(examples[cat]) < 6:
        examples[cat].append(f"{s} {b['w']} /{b['ipa']}/ -> {a['w']} /{a['ipa']}/")
for cat, n in cats.most_common():
    print(f"{n:4}  {cat}")
    for e in examples[cat]:
        print("        " + e)
print("total", sum(cats.values()))
