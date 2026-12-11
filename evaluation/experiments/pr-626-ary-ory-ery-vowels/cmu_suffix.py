import sys, collections, re
cmu_path, spell_path = sys.argv[1], sys.argv[2]
ordinary = set(l.strip() for l in open(spell_path) if l.strip())
pron = {}
for line in open(cmu_path):
    line = line.split('#')[0].strip()
    if not line: continue
    w, *ph = line.split()
    if '(' in w: continue  # first pronunciation only
    pron[w] = ph
for suf in ("ary", "ery", "ory"):
    c = collections.Counter(); ex = collections.defaultdict(list)
    for w in sorted(ordinary):
        if not w.endswith(suf) or len(w) <= len(suf) + 1 or w not in pron: continue
        ph = pron[w]
        if ph[-1] != "IY0": c["other-final"] += 1; continue
        if len(ph) >= 3 and ph[-2] == "R" and ph[-3][:-1] in ("EH","AO","ER","AH","IH","AA","EY","OW"):
            key = ph[-3] + " R IY0"
        elif ph[-2] in ("ER0","ER1","ER2"):
            key = ph[-2] + " IY0"
        else:
            key = "other:" + " ".join(ph[-3:])
        c[key] += 1
        if len(ex[key]) < 6: ex[key].append(w)
    tot = sum(c.values())
    print(f"-{suf}: {tot} words")
    for k, v in c.most_common(8):
        print(f"  {k:16s} {v:4d} {100*v/tot:5.1f}%  {', '.join(ex[k])}")
