"""Fit five char 5-gram KenLM models and evaluate spellings out-of-fold against same-length peers."""
import argparse
from bisect import bisect_left, bisect_right
from collections import defaultdict
import gzip
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile

def fold(word):
    return int.from_bytes(hashlib.sha256(word.encode('ascii')).digest()[:8], 'big') % 5

def chars(words):
    return ''.join(' '.join(word) + '\n' for word in words).encode('ascii')

def fit(binaries, dictionary, models):
    models.mkdir()
    words = dictionary.read_text().splitlines()
    assert len(words) == len(set(words)) == 45904
    assert hashlib.sha256(dictionary.read_bytes()).hexdigest() == '9b61f2af444a2177d3cac89464d81e39970ef65a0fab54b3a18465a5dc6c5f3b'
    for i in range(5):
        with (models / f'fold{i}.log').open('wb') as err, tempfile.TemporaryDirectory() as tmp:
            subprocess.run([binaries / 'lmplz','-o','5','--discount_fallback','-S','128M','-T',tmp,'--arpa',models / f'fold{i}.arpa'],
                           input=chars(w for w in words if fold(w) != i), stderr=err, check=True)

def score(binaries, dictionary, models, projections, output):
    reference = set(dictionary.read_text().splitlines())
    generated = set()
    for projection in projections:
        with gzip.open(projection, 'rt') as f:
            generated.update(json.loads(line)['word'] for line in f)
    scores = {}
    for i in range(5):
        words = sorted(w for w in reference | generated if fold(w) == i)
        result = subprocess.run([binaries / 'query','-v','sentence',models / f'fold{i}.arpa'], input=chars(words),
                                stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True)
        lines = result.stdout.decode().splitlines()
        if len(lines) != len(words):
            raise RuntimeError(f'Got {len(lines)} sentence scores for {len(words)} inputs')
        raw = {}
        for word, line in zip(words, lines, strict=True):
            match = re.fullmatch(r'Total: ([-+.eE0-9]+) OOV: 0', line)
            if not match:
                raise RuntimeError(line)
            raw[word] = float(match.group(1)) / (len(word)+1)
        peers = defaultdict(list)
        for word in words:
            if word in reference:
                peers[len(word)].append(raw[word])
        for values in peers.values():
            values.sort()
        for word in words:
            if word not in generated:
                continue
            values = peers[len(word)]
            p = None if not values else 50 * (bisect_left(values,raw[word])+bisect_right(values,raw[word]))/len(values)
            scores[word]=[p,len(values)]
    with gzip.open(output, 'xt') as f:
        json.dump(scores,f,separators=(',',':'),sort_keys=True)
    print(json.dumps(dict(reference=len(reference),generated=len(generated),matched=sum(p is not None for p,n in scores.values()),
                          models={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(models.glob('*.arpa'))}),indent=2))

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=('fit','score'))
    parser.add_argument('binaries', type=Path)
    parser.add_argument('dictionary', type=Path)
    parser.add_argument('models', type=Path)
    parser.add_argument('--projection', type=Path, action='append')
    parser.add_argument('--output', type=Path)
    args=parser.parse_args()
    if args.command=='fit':
        fit(args.binaries,args.dictionary,args.models)
    else:
        score(args.binaries,args.dictionary,args.models,args.projection,args.output)
