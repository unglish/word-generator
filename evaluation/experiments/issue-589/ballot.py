"""Pick paired spellings without reading them first. Run after the paired streams."""
import gzip
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROFILES = ['lexicon-bare', 'lexicon-default', 'text-bare', 'text-default']
CONTRASTS = [('control', 'respell'), ('control', 'noTarget'), ('respell', 'noTarget')]


def digest(*values):
    return hashlib.sha256('|'.join(['issue589-ballot-v1', *values]).encode()).hexdigest()


def main():
    entries = []
    for profile in PROFILES:
        pools = {pair: [] for pair in CONTRASTS}
        files = sorted((HERE / 'measure/projections').glob(f'{profile}-*.jsonl.gz'))
        assert len(files) == 5, (profile, files)
        for path in files:
            with gzip.open(path, 'rt') as records:
                for line in records:
                    row = json.loads(line)
                    for pair, pool in pools.items():
                        left, right = (row['arms'][arm] for arm in pair)
                        if left['word'] == right['word']:
                            continue
                        # A default-profile row here must actually contain an affix on both sides.
                        if profile.endswith('default') and not (left['affixes'] and right['affixes']):
                            continue
                        rank = digest('select', profile, *pair, row['key'])
                        if len(pool) == 2 and rank >= pool[-1][0]:
                            continue
                        pool.append((rank, {'profile': profile, 'key': row['key'], 'seed': row['seed'],
                                            'draw': row['draw'], 'pair': pair, 'sides': [
                                                {'arm': arm, 'word': row['arms'][arm]['word'], 'ipa': row['arms'][arm]['ipa']}
                                                for arm in pair]}))
                        pool.sort(key=lambda item: item[0]); del pool[2:]
        for pair, pool in pools.items():
            assert len(pool) == 2
            reverse_first = int(digest('side', profile, *pair), 16) % 2
            for i, (_, row) in enumerate(pool):
                if i == reverse_first:
                    row['sides'].reverse()
                entries.append(row)
    entries.sort(key=lambda r: digest('order', r['profile'], *r['pair'], r['key']))
    assert len({row['key'] for row in entries}) == len(entries)
    out = HERE / 'reading'
    out.mkdir(exist_ok=True)
    reader = ['# Read each pair aloud', '', 'Vote A, B, or tie for each question. Which is easier to read on first sight? Which sounds more plausible as an invented English word?', '', '| Pair | A | B |', '| ---: | --- | --- |']
    for index, row in enumerate(entries, 1):
        row['row'] = index
        a, b = row['sides']
        reader.append(f"| {index} | {a['word']} | {b['word']} |")
    (out / 'reader.md').write_text('\n'.join(reader) + '\n')
    (out / 'facilitator.json').write_text(json.dumps(entries, indent=2) + '\n')


if __name__ == '__main__':
    main()
