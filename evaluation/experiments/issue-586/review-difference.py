"""Compare changes over main at each reviewed revision using archived draw identities."""
from collections import Counter
import gzip, json, sys
from pathlib import Path

def pairs(path):
    rows=json.loads(gzip.decompress(path.read_bytes()))
    result={(r['profile'],r['seed'],r['draw']):r for r in rows}
    assert len(result)==len(rows)
    return result

old,new=(pairs(Path(p)) for p in sys.argv[1:3])
before_only=old.keys()-new.keys()
after_only=new.keys()-old.keys()
both=old.keys()&new.keys()
for key in both:
    a,b=old[key],new[key]
    assert [a['before'],a['beforeHyphenated'],a['key'],a['pronunciation']]==[b['before'],b['beforeHyphenated'],b['key'],b['pronunciation']]
same={k for k in both if old[k]['after']==new[k]['after'] and old[k]['afterHyphenated']==new[k]['afterHyphenated']}
def stat(keys,lookup):
    forms=Counter(r['after'] for key in keys for r in lookup[key]['edits'])
    return {'words':len(keys),'forms':dict(sorted(forms.items()))}
summary={'comparison':'Both packets use main as before and the same profile/seed/draw indices.',
         'originalChanges':len(old),'revisedChanges':len(new),
         'sameChangedSpelling':stat(same,new),'changedInBothDifferentSpellings':stat(both-same,new),
         'returnedToBaseline':stat(before_only,old),'newCorrections':stat(after_only,new)}
Path(sys.argv[3]).write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary))
