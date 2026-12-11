# Usage: python3 became.py <before.jsonl> <after.jsonl>
# What a word-initial /ʊ/ and a /ʊ/ before coda n/m became, same seed.
import json, sys
from collections import Counter

initial, nasal = Counter(), Counter()
for b, a in zip(map(json.loads, open(sys.argv[1])), map(json.loads, open(sys.argv[2]))):
    s0, t0 = b['full'][0], a['full'][0]
    if not s0['o'] and s0['n'][0] == 'ʊ':
        initial[t0['n'][0] if not t0['o'] else 'onset ' + t0['o'][0]] += 1
    for i, s in enumerate(b['root']):
        if s['n'][-1] == 'ʊ' and any(p in ('n', 'm') for p in s['c']):
            t = a['root'][i] if i < len(a['root']) else None
            nasal['/'.join(t['n']) + ' + ' + ''.join(t['c']) if t and t['c'] == s['c'] else 'other root shape'] += 1
            break
print('initial ʊ became:', initial.most_common())
print('ʊ + n/m became:', nasal.most_common(12))
