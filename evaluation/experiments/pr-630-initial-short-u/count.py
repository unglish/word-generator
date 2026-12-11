# Usage: python3 count.py <dump.jsonl>  -> counts for #500 and #511 patterns
import json, sys
from collections import Counter


def stats(path):
    c = Counter()
    first = {}
    for line in open(path):
        r = json.loads(line)
        if 'error' in r:
            c['error'] += 1
            continue
        full = r['full']
        root = r['root']
        c['words'] += 1
        s0 = full[0]

        def hit(k):
            c[k] += 1
            first.setdefault(k, []).append(r['seed'])

        if not s0['o'] and s0['n'][0] == 'ʊ': hit('initial ʊ')
        if not s0['o'] and s0['n'][0] == 'u': hit('initial u')
        if any(not s['o'] and s['n'][0] == 'ʊ' for s in root[:1]): hit('root-initial ʊ')
        if any('ʊ' in s['n'] for s in full): hit('any ʊ')
        if any('ʊ' in s['n'] for s in full[1:]) or (s0['o'] and 'ʊ' in s0['n']): hit('non-initial ʊ')
        if any(s['n'][-1] == 'ʊ' and s['c'] and s['c'][0] in ('n', 'm') for s in full): hit('ʊ + coda n/m (full)')
        if any(s['n'][-1] == 'ʊ' and s['c'] and s['c'][0] in ('n', 'm') for s in root): hit('ʊ + coda n/m (root)')
        if any(s['n'][-1] == 'ʊ' and s['c'] and s['c'][0] not in ('n', 'm') for s in full): hit('ʊ + other coda')
        if s0['o'][:1] == ['ð']: hit('initial ð')
        if any(s['o'][:1] == ['ð'] for s in root[:1]): hit('root-initial ð')
        rest = [p for s in full[1:] for p in s['o'] + s['c']] + s0['o'][1:] + s0['c']
        if 'ð' in rest: hit('non-initial ð')
    return c, first


c, first = stats(sys.argv[1])
for k in sorted(c):
    print(f"{k:28s} {c[k]:7d}  first seeds {first.get(k, [])[:8]}")
