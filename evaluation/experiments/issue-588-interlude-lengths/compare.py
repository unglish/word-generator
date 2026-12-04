"""Compare fitted and pre-tuning projections from the v2 packet with quality.mjs output."""
import collections
import gzip
import json
import statistics
import sys

def rows(path):
    with gzip.open(path, 'rt') as stream:
        yield from map(json.loads, stream)

groups = collections.defaultdict(list)
short = changed = 0
for fitted, before, after in zip(*(rows(arg) for arg in sys.argv[1:]), strict=True):
    profile, seed, index, key, length, text, ipa, fallback, pair, triple = after
    for prior in (fitted, before):
        assert (profile, seed, index, key, length) == tuple(prior[k] for k in ('profile','seed','drawIndex','key','rootSyl'))
    if length < 3:
        assert (text, ipa) == (before['word'],before['ipa'])
        short += 1
        continue
    changed += (text,ipa) != (before['word'],before['ipa'])
    for label, row in [('fitted', fitted), ('before', before), ('after', dict(bigram=pair,trigram=triple,fallback=fallback))]:
        for size in ('all', str(min(length,5))):
            groups[profile,size,label].append([row.get('bigram'),row.get('trigram'),row['fallback']])
print('Short controls:',short,'changed longer outputs:',changed)
for k, group in groups.items():
    p,t,f = zip(*group)
    valid = [s for s in p if s is not None]
    tri = [s for s in t if s is not None]
    print(*k,len(group), 'median pair, below10 %, median trigram, fallback %:',*[round(x,2) for x in (statistics.median(valid),100*sum(s<10 for s in valid)/len(valid),statistics.median(tri),100*sum(f)/len(f))])
