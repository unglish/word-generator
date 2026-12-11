# Usage: python3 sources.py <dump.jsonl>  -> repair rules seen on offending words
import json, sys
from collections import Counter

ini_u, ini_eth, u_nm = Counter(), Counter(), Counter()
for line in open(sys.argv[1]):
    r = json.loads(line)
    if 'error' in r:
        continue
    s0 = r['full'][0]
    key = ','.join(sorted(x for x in r['repairs'] if not x.startswith('spellingRule'))) or '(none)'
    if not s0['o'] and s0['n'][0] == 'ʊ':
        ini_u[key] += 1
    if s0['o'][:1] == ['ð']:
        ini_eth[key] += 1
    if any(s['n'][-1] == 'ʊ' and s['c'] and s['c'][0] in ('n', 'm') for s in r['root']):
        u_nm['stressRepair' if 'repairStressedNuclei' in r['repairs'] else 'other:' + key] += 1
for name, c in (('initial ʊ', ini_u), ('initial ð', ini_eth), ('ʊ+n/m', u_nm)):
    print('==', name)
    for k, v in c.most_common(12):
        print(f'  {v:5d} {k}')
