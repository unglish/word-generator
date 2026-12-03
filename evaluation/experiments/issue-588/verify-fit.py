"""Check every fitted weight and licensed onset directly against X5's mapped phones."""
import argparse
from collections import Counter
import gzip
import hashlib
import json
from pathlib import Path
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('bundle', type=Path, nargs='?', default=Path('src/core/engines/data/sound-first-v1.json'))
args = parser.parse_args()
source_ref = 'archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz'
source = gzip.decompress(subprocess.check_output(['git', 'show', source_ref]))
assert hashlib.sha256(source).hexdigest() == '11370761540835f9f9deccb7bc0d6c27903d2c1ff28e36bea2a899a8da7d0308'
windows = Counter()
onsets = Counter()
lengths = Counter()
stems = set()
surfaces = 0
for line in source.splitlines():
    root = json.loads(line)
    phones = root['phones']
    weight = len(root['surfaces'])
    stem = root['source']['spelling']
    assert weight > 0 and stem not in stems
    stems.add(stem)
    surfaces += weight

    sounds = []
    for phone in phones:
        if phone['fit']['status'] == 'permitted':
            sound = phone['fit']['sound']
        else:
            assert phone['fit']['status'] == 'ambiguous' and phone['raw'].startswith('ER')
            sound = 'ɚ'
        sounds.append(sound)
    nuclei = [i for i, phone in enumerate(phones) if phone['kind'] == 'vowel']
    assert nuclei
    onsets[' '.join(sounds[:nuclei[0]])] += 1
    for left, right in zip(nuclei, nuclei[1:]):
        windows[' '.join(sounds[left:right + 1])] += weight
        lengths[right - left - 1] += weight

bundle = args.bundle.read_bytes()
data = json.loads(bundle)
licensed = {onset for onset, count in onsets.items() if count >= 3} | {''}
assert data['transitions'] == windows
assert set(data['auditedOnsets']) == licensed and len(data['auditedOnsets']) == len(licensed)
print(json.dumps(dict(distinct_stems=len(stems), surface_observations=surfaces, windows=sum(windows.values()),
                      distinct_windows=len(windows), audited_min3_onsets=len(licensed),
                      run_length_histogram=dict(sorted(lengths.items())),
                      bundle_bytes=len(bundle), bundle_sha256=hashlib.sha256(bundle).hexdigest()), indent=2))
