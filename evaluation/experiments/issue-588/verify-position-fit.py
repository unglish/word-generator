"""Recount pooled and positioned windows independently, scanning flat phones from the right."""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--bundle-dir', type=Path, default=Path('src/core/engines/data'))
args = parser.parse_args()
ref='archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz'
mapped=gzip.decompress(subprocess.check_output(['git','show',ref]))
assert hashlib.sha256(mapped).hexdigest()=='11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308'
onsets=Counter()
pooled,internal,final,disyllable=Counter(),Counter(),Counter(),Counter()
distinct=set()
surfaces=0
for line in mapped.splitlines():
    row=json.loads(line)
    stem=row['source']['spelling']
    assert stem not in distinct
    distinct.add(stem)
    weight=len(row['surfaces'])
    assert weight > 0
    surfaces+=weight
    # The first complete window encountered in reverse contains the word's last
    # vowel. Keep it aside until we know whether the root has a third nucleus.
    next_vowel=None
    trailing=[]
    windows=[]
    for p in reversed(row['phones']):
        fit=p['fit']
        if fit['status']=='permitted':
            sound=fit['sound']
        else:
            assert fit['status']=='ambiguous' and p['raw'] in ('ER0','ER1','ER2')
            sound='ɚ'
        if p['kind']=='vowel':
            if next_vowel is not None:
                window=' '.join([sound,*reversed(trailing),next_vowel])
                windows.append(window)
                pooled[window]+=weight
            trailing=[]
            next_vowel=sound
        else:
            assert p['kind']=='consonant'
            trailing.append(sound)
    assert next_vowel is not None
    onsets[' '.join(reversed(trailing))]+=1
    if len(windows)==1:
        disyllable[windows[0]]+=weight
    elif windows:
        final[windows[0]]+=weight
        for window in windows[1:]:
            internal[window]+=weight

base_path=args.bundle_dir/'sound-first-v1.json'
position_path=args.bundle_dir/'sound-first-positions-v1.json'
base,positions=(json.loads(p.read_bytes()) for p in [base_path,position_path])
assert base['transitions']==pooled==disyllable+internal+final
assert set(base['auditedOnsets'])=={o for o,n in onsets.items() if n>=3}|{''}
assert hashlib.sha256(base_path.read_bytes()).hexdigest()=='688ceb2653287f7d8bbef453670d0121bb2de8356e298eeaa018ae1ee80b37a6'
assert positions['internal']==internal and positions['final']==final
stats={}
for name,table in [('disyllable',disyllable),('internal',internal),('final',final),('pooled',pooled)]:
    cells=Counter()
    for seq,weight in table.items():
        phones=seq.split()
        cells[phones[0],len(phones)-2]+=weight
    stats[name]={'weighted_windows':table.total(),'observed_windows':len(table),'left_vowel_and_run_length_contexts':len(cells)}
print(json.dumps({'distinct_stems':len(distinct),'surface_observations':surfaces,'onsets':len(base['auditedOnsets']),
                  'counts':stats,'bundle_bytes':position_path.stat().st_size,
                  'new_bundle_sha256':hashlib.sha256(position_path.read_bytes()).hexdigest()},indent=2))
