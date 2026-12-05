"""Count roots rescued and lost, paired on the first sound-eligible root per word."""
from collections import Counter
import gzip
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent


def tally(path):
    counts = Counter()
    with gzip.open(path, 'rt') as rows:
        for line in rows:
            row = json.loads(line)
            counts['draws'] += 1
            first = row['firstSoundEligible']
            if first is None:
                counts['noSoundMatch'] += 1
                continue
            index = first['index']
            arms = row['arms']
            assert arms['noTarget']['selectedAttempt'] == index
            counts['eligible'] += 1
            kept = {arm: arms[arm]['selectedAttempt'] == index for arm in ['control', 'respell']}
            for arm, retained in kept.items():
                if retained:
                    assert arms[arm]['root']['syllables'] == first['root']
                    counts[arm + 'Retains'] += 1
            if not kept['control'] and kept['respell']:
                counts['gains'] += 1
                if arms['respell']['selectedSpelling'] > 0:
                    counts['gainsWithAlternativeSpelling'] += 1
            if kept['control'] and not kept['respell']:
                counts['losses'] += 1
    return counts


def main():
    summary = {}
    for profile in ['lexicon-bare', 'lexicon-default', 'text-bare', 'text-default']:
        streams = {path.name: tally(path) for path in sorted((HERE / 'measure/projections').glob(profile + '-*.jsonl.gz'))}
        assert len(streams) == 5
        pooled = sum(streams.values(), Counter())
        assert pooled['draws'] == 50_000
        assert pooled['respellRetains'] - pooled['controlRetains'] == pooled['gains'] - pooled['losses']
        summary[profile] = {'pooled': dict(pooled), 'streams': {name: dict(counts) for name, counts in streams.items()}}
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    main()
