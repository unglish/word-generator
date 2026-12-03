"""Summarize three equal development schedules. Keep score coverage and within-seed diversity denominators explicit."""
from collections import Counter, defaultdict
from itertools import groupby
import gzip
import json
import math
from pathlib import Path
from statistics import mean,median
import sys

def distribution(values):
    v=sorted(v for v in values if v is not None)
    return {'n':len(v),'median':median(v) if v else None,'below10':sum(x<10 for x in v)/len(v) if v else None}
def metrics(rows, scores, detailed=True):
    values={k:distribution(r.get(k) for r in rows) for k in ('unigram','bigram','trigram')}
    match=[rank for r in rows if (q:=scores[r['word']])[1]>=30 and (rank:=q[0]) is not None]
    values['kenlm']=distribution(match);values['kenlm']['below1']=sum(x<1 for x in match)/len(match) if match else None
    if not rows:return {'n':0,**values}
    def rate(field):
        vals=[int(r[field]) for r in rows if r.get(field) is not None]
        return sum(vals)/len(vals) if vals else None
    values.update({k:rate(k) for k in ('rare','realPhone','realSpelling','dictionaryReading','affix','attempts','fallback','exact','budgetInfeasible')})
    values['attemptsP95']=sorted(r['attempts'] for r in rows)[math.ceil(.95*len(rows))-1]
    if detailed:
        values['dictionaryReadingN']=sum(r.get('dictionaryReading') is not None for r in rows)
        values['changesInRepairStage']=sum(bool(r['stageRepairs']) for r in rows)/len(rows)
        for field in ('word','ipa'):
            rates=[]
            for _,grp in groupby(rows,key=lambda r:r['seed']):
                strs=[r[field] for r in grp]; rates.append(1-len(set(strs))/len(strs))
            values['duplicates_'+field]=mean(rates)
    return {'n':len(rows),**values}
def run(arms, kenlm, result):
    names=('fitted','pooled','revised')
    with gzip.open(kenlm,'rt') as f:scores=json.load(f)
    files=[gzip.open(p,'rt') for p in arms]
    report={}
    try:
        for pf,stream in groupby(((json.loads(a),json.loads(b),json.loads(c)) for a,b,c in zip(*files,strict=True)),lambda row:row[0]['profile']):
            rows=list(stream)
            assert len(rows)==50000
            for row in rows:
                assert len({(r['profile'],r['seed'],r['drawIndex'],r['key'],r['targetSyllables'],r['rootSyl']) for r in row})==1
            def describe(group,detailed=True):
                return {name:metrics([r[i] for r in group],scores,detailed) for i,name in enumerate(names)}
            def delta(group,a,b):
                fields=('word','ipa','rootSyl','morphPlan','targetSyllables','targetPhones','winner','attempts','raw','shape','stress','affix')
                return {'n':len(group),**{k:sum(x[a].get(k)!=x[b].get(k) for x in group) for k in fields}}
            def bysize(group,detail=True):
                return {key:describe([r for r in group if fun(r[0]['rootSyl'])],detail) for key,fun in {
                    '1':lambda n:n==1,'2':lambda n:n==2,'3':lambda n:n==3,'4':lambda n:n==4,'5+':lambda n:n>=5,'3+':lambda n:n>=3}.items()}
            data={'all':describe(rows),'byLength':bysize(rows),'bySeed':{},'byMorphology':{},'novel':{},'changed':{}}
            for flag in (True,False):
                data['byMorphology']['affixed' if flag else 'bare']={name:metrics([r[i] for r in rows if r[i]['affix']==flag],scores) for i,name in enumerate(names)}
            data['novel']={name:metrics([r[i] for r in rows if not r[i]['realSpelling']],scores) for i,name in enumerate(names)}
            for k,a,b in [('pooledToRevised',1,2),('fittedToRevised',0,2)]:
                data['changed'][k]={name:delta([r for r in rows if f(r[0]['rootSyl'])],a,b) for name,f in [('all',lambda n:True),('1',lambda n:n==1),('2',lambda n:n==2),('3+',lambda n:n>=3)]}
            for seed,part in groupby(rows,lambda r:r[0]['seed']):
                group=list(part);assert len(group)==10000;data['bySeed'][seed]={'all':describe(group),'byLength':bysize(group,False)}
            report[pf]=data
    finally:
        for f in files:f.close()
    Path(result).write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':
    baseline,pooled,revised,scores,output=sys.argv[1:]
    run([baseline,pooled,revised],scores,output)
