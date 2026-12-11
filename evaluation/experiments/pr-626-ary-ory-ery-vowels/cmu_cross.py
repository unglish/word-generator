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
for suf in ("ary","ory","ery"):
    t = collections.Counter(); ex = collections.defaultdict(list)
    for w in sorted(ordinary):
        ph = pron.get(w)
        if not w.endswith(suf) or not ph or ph[-1] != "IY0" or len(w) < 5: continue
        if ph[-2] == "R" and ph[-3][-1] in "012": kind = ph[-3]
        elif ph[-2].startswith("ER"): kind = ph[-2]
        else: continue
        vowels = [p for p in ph if p[-1] in "012"]
        sfx = len(vowels) - 2
        prim = [i for i, p in enumerate(vowels) if p.endswith("1")]
        d = sfx - prim[0] if prim else None
        key = (kind, d, len(vowels)); t[key] += 1
        if len(ex[key]) < 4: ex[key].append(w)
    print(f"-{suf}: (suffix vowel, distance from primary, total syllables)")
    for k, n in sorted(t.items(), key=lambda x: -x[1]):
        if n >= 2: print(f"  {k}: {n}  {', '.join(ex[k])}")
