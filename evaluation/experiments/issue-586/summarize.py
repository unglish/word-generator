"""Combine the public development-profile replays and publish the compressed changed pairs."""
from collections import Counter, defaultdict
import gzip
import json
from pathlib import Path
import sys

raw, packet = map(Path, sys.argv[1:])
profiles = ['lexicon-default','lexicon-bare','monosyllables-bare','text-default']
results, changes = [], []
totals = {field: Counter() for field in ['spellings','templates','countsByVowel','fieldsDifferingOnChangedWords']}
coverage = defaultdict(lambda: defaultdict(Counter))
for profile in profiles:
    data = json.loads((raw / (profile+'.json')).read_text())
    pairs = json.loads((raw / (profile+'-changes.json')).read_text())
    assert data['draws'] == 50000 and len(data['seeds']) == 5 and all(item['draws']==10000 for item in data['seeds'])
    assert len(pairs) == data['changes'] == data['draws'] - data['identicalCompletePayloads']
    if profile=='monosyllables-bare': assert not pairs
    for pair in pairs:
        assert pair['after']!=pair['before'] and pair['afterBase']!=pair['beforeBase']
    results.append(data)
    changes.extend(pairs)
    for field in totals: totals[field].update(data[field])
    for target,sides in data['coverage'].items():
        for side, forms in sides.items(): coverage[target][side].update(forms)
total = len(changes)
assert len({(p['profile'],p['seed'],p['draw']) for p in changes}) == total
summary = {'draws':sum(p['draws'] for p in results), 'identicalCompletePayloads':sum(p['identicalCompletePayloads'] for p in results),
           'changedWords':total,'coverage':coverage,**totals,'profiles':results}
(raw/'changes.json').write_text(json.dumps(changes,ensure_ascii=False)+'\n')
(packet/'changed-pairs.json.gz').write_bytes(gzip.compress(json.dumps(changes,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
(packet/'paired-results.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2)+'\n')
print('pairs',total,'identical',summary['identicalCompletePayloads'], 'forms',dict(totals['spellings']),'templates',dict(totals['templates']))
print(json.dumps(coverage,ensure_ascii=False))
for form in ('ck','tch','dg'):
    choices=[r for r in changes if r['edits'][0]['after']==form and r['profile']=='lexicon-default']
    for r in sorted(choices,key=lambda c:(len(c['after']),c['after']))[:3]:
        print(form,r['before'],r['after'],r['pronunciation'],r['template'],r['seed'],r['draw'])
