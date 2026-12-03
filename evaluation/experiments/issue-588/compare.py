"""Compare paired development projections, including incidence of actual morphology and within-seed duplicates."""
import argparse
from collections import Counter
from itertools import groupby
import gzip
import json
import math
from pathlib import Path
import statistics

def med(values):
    return statistics.median(values) if values else None

def mean(values):
    return statistics.mean(values) if values else None

def stats(sample, kenlm):
    n=len(sample)
    if not n:
        return {'n':0}
    fields=('unigram','bigram','trigram')
    scores={k:[r[k] for r in sample if r.get(k) is not None] for k in fields}
    scores['kenlm']=[k[0] for r in sample if (k:=kenlm[r['word']])[0] is not None and k[1]>=30]
    results={'n':n}
    for key,obs in scores.items():
        results.update({key+'Matches':len(obs),key+'Median':med(obs),key+'Below10':mean([v<10 for v in obs])})
        if key=='kenlm':
            results['kenlmBelow1']=mean([v<1 for v in obs])
    for field in ('rare','realPhone','realSpelling','dictionaryReading','affix','attempts','fallback','exact','budgetInfeasible','boundaryTrace'):
        results[field]=mean([r[field] for r in sample if r.get(field) is not None])
    results['dictionaryReadingDenominator']=sum(r.get('dictionaryReading') is not None for r in sample)
    results['attemptsP95']=sorted(r['attempts'] for r in sample)[math.ceil(.95*n)-1]
    results['oneAttempt']=mean([r['attempts']==1 for r in sample])
    results['selectedEarlierThanLast']=mean([r['winner'] < r['attempts']-1 for r in sample])
    results['wordsWithStageRepairs']=mean([bool(r['stageRepairs']) for r in sample])
    results['stageRepairs']=dict(Counter(k for r in sample for k in r['stageRepairs']))
    results['meanLetters']=mean([len(r['word']) for r in sample])
    results['rootSyllables']=dict(Counter(r['rootSyl'] for r in sample))
    results['attemptsHistogram']=dict(Counter(r['attempts'] for r in sample))
    for field in ('word','ipa'):
        rates=[]
        for _, group in groupby(sample,lambda r:r['seed']):
            values=[r[field] for r in group]
            rates.append(1-len(set(values))/len(values))
        results['duplicates_'+field]=mean(rates)
    return results

def armstats(group, kenlm):
    return {name:stats(rows,kenlm) for name,rows in zip(('fitted','soundFirst'),zip(*group),strict=True)}

def paired(group):
    n=len(group)
    fields=('word','ipa','morphPlan','targetSyllables','targetPhones','winner','attempts','raw','shape','stress','affix')
    return {'denominator':n,**{field:sum(a.get(field)!=b.get(field) for a,b in group) for field in fields},
            'differentRawOnSameWinningAttempt':sum(a['winner']==b['winner'] and a['raw']!=b['raw'] for a,b in group)}

def main(before, after, kenlm, output, examples_path):
    with gzip.open(kenlm,'rt') as f:
        scores=json.load(f)
    results={}
    examples=[]
    with gzip.open(before,'rt') as lf,gzip.open(after,'rt') as rf:
        for name,grp in groupby(((json.loads(a),json.loads(b)) for a,b in zip(lf,rf,strict=True)),lambda p:p[0]['profile']):
            rows=list(grp)
            assert len(rows)==50000 and all((a['key'],a['drawIndex'],a['seed'],a['profile'])==(b['key'],b['drawIndex'],b['seed'],b['profile']) for a,b in rows)
            result={'pooled':armstats(rows,scores), 'pairedDifferences':paired(rows), 'bySeed':{}}
            for seed,part in groupby(rows,lambda pair:pair[0]['seed']):
                group=list(part)
                assert len(group)==10000
                result['bySeed'][seed]=armstats(group,scores)
            result['byMorphology']={}
            for name2,flag in [('bare',False),('affixed',True)]:
                groups=[[r[arm] for r in rows if r[arm]['affix']==flag] for arm in (0,1)]
                result['byMorphology'][name2]={k:stats(g,scores) for k,g in zip(('fitted','soundFirst'),groups,strict=True)}
            result['novelSpellings']={k:stats([a[i] for a in rows if not a[i]['realSpelling']],scores) for i,k in enumerate(('fitted','soundFirst'))}
            result['byRootLength']={}
            for k2 in range(1,6):
                result['byRootLength'][str(k2) if k2<5 else '5+']={k:stats([a[i] for a in rows if min(a[i]['rootSyl'],5)==k2],scores) for i,k in enumerate(('fitted','soundFirst'))}
            def include(row,reason):
                a,b=row
                info={}
                for label,x in zip(('fitted','soundFirst'),row,strict=True):
                    info[label]={k:x[k] for k in ('word','ipa','rootSyl','winner','attempts','shape','stress','stageRepairs','bigram','trigram')}
                    info[label]['kenlm']=scores[x['word']]
                examples.append(dict(profile=a['profile'],seed=a['seed'],drawIndex=a['drawIndex'],key=a['key'],reason=reason,**info))
            for seed,part in groupby(rows,lambda pair:pair[0]['seed']):
                include(next(part),'first scheduled draw')
            # Balanced novelty: both spellings absent from dictionary, same length and root count, >=30 peers, both arms.
            comparable=[(scores[b['word']][0]-scores[a['word']][0],i) for i,(a,b) in enumerate(rows) if a['word']!=b['word']
                        and not a['realSpelling'] and not b['realSpelling'] and len(a['word'])==len(b['word']) and a['rootSyl']==b['rootSyl']
                        and min(scores[a['word']][1],scores[b['word']][1])>=30]
            ranked=sorted(comparable)
            if ranked:
                include(rows[ranked[0][1]],'largest matched KenLM loss')
                include(rows[ranked[-1][1]],'largest matched KenLM gain')
            results[name]=result
    output.write_text(json.dumps(results,indent=2,sort_keys=True)+'\n')
    examples_path.write_text(json.dumps(examples,indent=2)+'\n')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for x in ('before','after','kenlm','output','examples'):
        p.add_argument(x,type=Path)
    v=p.parse_args();main(v.before,v.after,v.kenlm,v.output,v.examples)
