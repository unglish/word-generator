"""Describe right nuclei by word position on the surface-weighted fitting population."""
from collections import Counter, defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import subprocess
import sys
source=gzip.decompress(subprocess.check_output(['git','show','archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz']))
assert hashlib.sha256(source).hexdigest()=='11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308'
counts=defaultdict(Counter)
for line in source.splitlines():
    root=json.loads(line)
    vowels=[]
    for p in root['phones']:
        if p['kind']!='vowel':
            continue
        if p['fit']['status']=='permitted':
            vowels.append(p['fit']['sound'])
        else:
            assert p['fit']['status']=='ambiguous' and p['raw'].startswith('ER')
            vowels.append('ɚ')
    for i in range(1,len(vowels)):
        length='2' if len(vowels)==2 else '3+'
        pos='final' if i==len(vowels)-1 else 'internal'
        counts[length+'/'+pos][vowels[i]]+=len(root['surfaces'])
assert sum(sum(c.values()) for c in counts.values())==54911
Path(sys.argv[1]).write_text(json.dumps(counts,ensure_ascii=False,indent=2,sort_keys=True)+'\n')
