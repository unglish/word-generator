import json, sys, collections
before, after = sys.argv[1], sys.argv[2]
def rows(p):
    with open(p) as f:
        for line in f:
            yield json.loads(line)
changed = collections.Counter(); spelled = outside = 0; examples = collections.defaultdict(list); trans = collections.Counter()
other_suffix = 0
for b, a in zip(rows(before), rows(after)):
    assert b["seed"] == a["seed"]
    if b["w"] != a["w"]:
        spelled += 1
    if b["ipa"] == a["ipa"]:
        continue
    suf = b.get("suf")
    changed[suf] += 1
    if suf not in ("ary", "ory", "ery"):
        other_suffix += 1
        continue
    # sounds before the suffix's two syllables must not move
    if b["full"][:-2] != a["full"][:-2]:
        outside += 1
    old = "".join(b["full"][-2]["n"] + b["full"][-2]["c"]); new = "".join(a["full"][-2]["n"] + a["full"][-2]["c"])
    trans[(suf, old, new)] += 1
    if len(examples[suf]) < 8:
        examples[suf].append((b["seed"], b["w"], b["ipa"], a["ipa"]))
print("changed pronunciation:", dict(changed), "total", sum(changed.values()))
print("changed spelling:", spelled, "| changed outside suffix syllables:", outside, "| changed without these suffixes:", other_suffix)
print("transitions:", {f"{k[0]} {k[1]}->{k[2]}": v for k, v in sorted(trans.items())})
for suf, ex in examples.items():
    for e in ex:
        print(suf, *e)
