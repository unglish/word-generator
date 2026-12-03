"""Inspect paired shape and score changes in the same archived project.mjs rows."""
import argparse
from collections import defaultdict
import gzip
import json
from pathlib import Path
import statistics

def has_hiatus(shape):
    return any(left[1] + right[0] == 0 for left, right in zip(shape, shape[1:]))

def coarse(shape):
    return (shape[0][0], *(left[1] + right[0] for left, right in zip(shape, shape[1:])), shape[-1][1])

def mean(values):
    return sum(values) / len(values)

parser=argparse.ArgumentParser(description=__doc__)
for path in ['fitted','candidate','out']:
    parser.add_argument(path,type=Path)
args=parser.parse_args()
samples=defaultdict(lambda:defaultdict(list))
examples=defaultdict(dict)
with gzip.open(args.fitted,'rt') as before,gzip.open(args.candidate,'rt') as after:
    for l,r in zip(before,after,strict=True):
        a,b=json.loads(l),json.loads(r)
        assert (a['profile'],a['seed'],a['drawIndex'],a['key'])==(b['profile'],b['seed'],b['drawIndex'],b['key'])
        assert a['rootSyl']==b['rootSyl']
        n=b['rootSyl']
        if a['profile'] not in ['lexicon-default','lexicon-bare'] or n<2 or a['bigram'] is None or b['bigram'] is None:
            continue
        bucket=a['profile']+'/'+('2' if n==2 else '3+')
        score=(a['bigram'],b['bigram'])
        group=samples[bucket]
        group['all'].append(score)
        gap=has_hiatus(b['shape'])
        cat='withCandidateHiatus' if gap else 'withoutCandidateHiatus'
        group[cat].append(score)
        edgematch=(a['shape'][0][0],a['shape'][-1][1])==(b['shape'][0][0],b['shape'][-1][1])
        same=coarse(a['shape'])==coarse(b['shape'])
        w=a['winner']==b['winner']
        group['sameCoarseShape' if same else 'differentCoarseShape'].append(score)
        group['sameEdges' if edgematch else 'differentEdges'].append(score)
        group['sameWinningAttempt' if w else 'differentWinningAttempt'].append(score)
        group[cat+('/sameWinner' if w else '/differentWinner')].append(score)
        if not gap and w and same:group['noHiatusSameWinnerSameShape'].append(score)
        if gap and len(examples[bucket])<2 and abs(score[0]-score[1])>25:
            fields=['seed','drawIndex','word','ipa','shape','stress','bigram']
            examples[bucket][str(len(examples[bucket]))]={side:{k:v[k] for k in fields} for side,v in [('fitted',a),('soundFirst',b)]}
result={}
for k,group in samples.items():
    result[k]={}
    total=len(group['all'])
    for label,v in group.items():
        diffs=[b-a for a,b in v]
        result[k][label]={'n':len(v),'share':len(v)/total,'meanFittedRank':mean([a for a,b in v]),'meanSoundFirstRank':mean([b for a,b in v]),
                               'meanPairedDelta':mean(diffs), 'cohortContribution':sum(diffs)/total}
args.out.write_text(json.dumps({'groups':result,'examples':examples},indent=2)+'\n')
