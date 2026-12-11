# Usage: python3 -I cmu_suffix_by_distance.py <cmudict.dict> <ordinary-spellings.txt>
# For -ary, -ory and -ery words ending in rhotic + IY: the vowel before the final IY by distance from primary stress.
import sys, collections
cmu_path, spell_path = sys.argv[1], sys.argv[2]
ordinary = set(l.strip() for l in open(spell_path) if l.strip())
pron = {}
for line in open(cmu_path):
    line = line.split('#')[0].strip()
    if not line:
        continue
    w, *ph = line.split()
    if '(' not in w:
        pron[w] = ph
for suf in ("ary", "ory", "ery"):
    t = collections.Counter()
    full = collections.defaultdict(list)
    for w in sorted(ordinary):
        ph = pron.get(w)
        if not w.endswith(suf) or not ph or ph[-1] != "IY0" or len(w) < 5:
            continue
        if ph[-2] == "R" and ph[-3][-1] in "012":
            kind = "full"
        elif ph[-2].startswith("ER"):
            kind = "ER"
        else:
            continue
        vowels = [p for p in ph if p[-1] in "012"]
        prim = [i for i, p in enumerate(vowels) if p.endswith("1")]
        d = len(vowels) - 2 - prim[0] if prim else None
        t[(d, kind)] += 1
        if kind == "full" and d == 1:
            full[d].append(w)
    total = sum(t.values())
    d1, far = collections.Counter(), collections.Counter()
    for (d, k), n in t.items():
        if d == 1:
            d1[k] += n
        elif d is not None and d >= 2:
            far[k] += n
    d1, far = dict(d1), dict(far)
    print(f"-{suf}: {total} rhotic words; primary right before: {sum(d1.values())} ({d1}, full: {full[1]}); two or more back: {sum(far.values())} ({far})")
