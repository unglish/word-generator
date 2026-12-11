import sys, collections
cmu_path, spell_path = sys.argv[1], sys.argv[2]
ordinary = set(l.strip() for l in open(spell_path) if l.strip())
pron = {}
for line in open(cmu_path):
    line = line.split('#')[0].strip()
    if not line: continue
    w, *ph = line.split()
    if '(' in w: continue
    pron[w] = ph
for suf, v in (("ary","EH2"),("ory","AO2"),("ery","EH2")):
    dist = collections.Counter(); ex = collections.defaultdict(list)
    for w in sorted(ordinary):
        ph = pron.get(w)
        if not w.endswith(suf) or not ph or len(ph) < 3 or ph[-3] != v or ph[-2] != "R": continue
        vowels = [p for p in ph if p[-1] in "012"]
        sec = len(vowels) - 2
        prim = [i for i, p in enumerate(vowels) if p.endswith("1")]
        d = sec - prim[0] if prim else None
        dist[d] += 1
        if len(ex[d]) < 6: ex[d].append(w)
    print(f"-{suf} with {v}: syllables between primary and the secondary suffix vowel")
    for d, n in sorted(dist.items(), key=lambda x: (x[0] is None, x[0])):
        print(f"  distance {d}: {n}  {', '.join(ex[d])}")
