"""Compare before/after dumps for #477. Usage: python3 -I compare.py before.jsonl after.jsonl"""
import sys, json, collections, random

before = [json.loads(l) for l in open(sys.argv[1])]
after = [json.loads(l) for l in open(sys.argv[2])]
assert len(before) == len(after)
TARGET = ("ary", "ory", "ery")


def tail(r):
    """Last two syllables of the surface IPA, the suffix's rime, with stress marks."""
    full = r["full"]
    return r["ipa"], full


def suffix_rime(ipa, suf):
    # the pronunciation's suffix: last 'r.i:' / 'ɚ.i:' etc. Take text after the final syllable boundary before i:
    idx = ipa.rfind("i:")
    start = max(ipa.rfind(c, 0, idx - 2) for c in ".ˈˌ") if idx > 2 else 0
    # include the boundary mark before the suffix's first vowel
    return ipa[start:]


counts = {s: (collections.Counter(), collections.Counter()) for s in TARGET}
changed_w = changed_ipa = changed_any = 0
changed_by_suffix = collections.Counter()
changed_other = []
pairs = collections.defaultdict(list)
dist = {s: collections.Counter() for s in TARGET}
for b, a in zip(before, after):
    assert b["seed"] == a["seed"]
    wc, ic = b.get("w") != a.get("w"), b.get("ipa") != a.get("ipa")
    changed_w += wc
    changed_ipa += ic
    if wc or ic:
        changed_any += 1
        changed_by_suffix[b.get("suf")] += 1
        if b.get("suf") not in TARGET:
            changed_other.append(b["seed"])
    for side, r in ((0, b), (1, a)):
        s = r.get("suf")
        if s in TARGET:
            counts[s][side][suffix_rime(r["ipa"], s)] += 1
    s = a.get("suf")
    if s in TARGET:
        full = a["full"]
        sx = len(full) - 2
        prim = [i for i, x in enumerate(full) if x.get("s") == "ˈ"]
        dist[s][sx - prim[0] if prim else None] += 1
        pairs[s].append((b["seed"], b["w"], b["ipa"], a["w"], a["ipa"]))

print(f"seeds: {len(before)}")
print(f"words whose spelling changed: {changed_w}")
print(f"words whose pronunciation changed: {changed_ipa}")
print(f"words changed at all: {changed_any}; by suffix: {dict(changed_by_suffix)}")
print(f"changed words without -ary/-ory/-ery: {len(changed_other)} {changed_other[:10]}")
for s in TARGET:
    bc, ac = counts[s]
    print(f"\n-{s}: {sum(bc.values())} words before, {sum(ac.values())} after")
    keys = sorted(set(bc) | set(ac), key=lambda k: -(bc[k] + ac[k]))
    for k in keys:
        print(f"  {k:12s} before {bc[k]:4d}  after {ac[k]:4d}")
    print(f"  distance from primary to suffix syllable (after): {dict(dist[s])}")

rng = random.Random(477)
print("\nExamples (seed, before -> after):")
for s, n in (("ary", 9), ("ory", 6), ("ery", 5)):
    for seed, bw, bi, aw, ai in sorted(rng.sample(pairs[s], min(n, len(pairs[s])))):
        print(f"  {seed:6d}  {bw:18s} /{bi}/  ->  {aw:18s} /{ai}/")
