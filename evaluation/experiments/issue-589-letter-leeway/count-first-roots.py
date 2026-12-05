"""Classify first sound-eligible spellings by their distance to the English peak."""
import argparse
from collections import Counter
import gzip
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archive_checkout", type=Path)
args = parser.parse_args()
folder = args.archive_checkout / "evaluation" / "experiments" / "issue-589" / "measure" / "projections"
bands = [(2, 4, 6, 8), (4, 6, 8, 10), (5, 7, 10, 13), (7, 8, 12, 15), (9, 10, 13, 16)]
profiles = {}
for path in sorted(folder.glob('*.jsonl.gz')):
    with gzip.open(path, 'rt') as stream:
        for line in stream:
            row = json.loads(line)
            counts = profiles.setdefault(row['profile'], Counter())
            counts['draws'] += 1
            first = row['firstSoundEligible']
            if first is None:
                counts['noSoundMatch'] += 1
                continue
            reference = row['arms']['noTarget']
            assert reference['selectedAttempt'] == first['index']
            syllables = len(reference['root']['syllables'])
            assert syllables > 0
            lo, ideal_lo, ideal_hi, hi = bands[min(syllables, len(bands)) - 1]
            n = reference['root']['scoreLetters']
            distance = max(ideal_lo - n, n - ideal_hi, 0)
            if n < lo or n > hi:
                group = 'outsideOuterRange'
            elif distance == 0:
                group = 'ideal'
            elif distance == 1:
                group = 'oneLetterOff'
            else:
                group = 'otherInsideOuterRange'
            counts[group] += 1
            if row['arms']['control']['selectedAttempt'] != first['index']:
                counts['controlReplacedFirst'] += 1
                counts['replaced_' + group] += 1
                if first['index'] < 3: counts['replacedBeforeWarmup_' + group] += 1
            if syllables > len(bands): counts['syllablesBeyondTable'] += 1

assert len(profiles) == 4 and all(c['draws'] == 50_000 for c in profiles.values())
print(json.dumps({'profiles': profiles, 'total': sum(profiles.values(), Counter())}, indent=2))
