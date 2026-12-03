"""Measure intervocalic closure spelling from the archived #568 audited root reference.

Run: git show archive/pr-568:evaluation/experiments/x5-syllabified-root-reference/run/mapped-roots.jsonl.gz > mapped-roots.jsonl.gz
python3 reference.py mapped-roots.jsonl.gz > reference.json
"""
import collections as C
import gzip, hashlib, json, re, sys
from pathlib import Path
P=Path(sys.argv[1])
vowel_spellings = dict(AE="a", EH="e", IH="i", AH="u", AA="o", UH="u")
narrow={"AE","EH","IH","AH"}
tgt={"K":"ck","CH":"tch","JH":"dg"}
stats=C.defaultdict(C.Counter)
examples=C.defaultdict(list)
detail=[]
def count(key, form, word):
    stats[key][form]+=1
    if len(examples[key+":"+form])<20: examples[key+":"+form].append(word)
types=surfaces=0
with gzip.open(P,'rt') as f:
 for line in f:
    row=json.loads(line); word=row["source"]["spelling"]; ph=[p["raw"] for p in row["phones"]]
    types+=1; surfaces+=len(row["surfaces"])
    nuclei=[i for i,p in enumerate(ph) if p[-1:].isdigit()]
    groups=list(re.finditer("[aeiouy]+",word))
    for ord_,(a,b) in enumerate(zip(nuclei,nuclei[1:])):
        if b!=a+2 or ph[a+1] not in tgt: continue
        c=ph[a+1]; l=ph[a][:-1]; stress=int(ph[a][-1]); R=ph[b]
        count("windows:"+c, "all", word)
        if len(groups)!=len(nuclei):
            count("windows:"+c,"excluded-unmatched-vowel-group-count",word);continue
        lhs,rhs=groups[ord_],groups[ord_+1]
        chars=word[lhs.end():rhs.start()]; leftgroup=lhs.group(); rightgroup=rhs.group()
        short=vowel_spellings.get(l)==leftgroup
        bucket=("narrow" if l in narrow else "extended") if short else "outside"
        if not stress: bucket="unstressed-"+bucket
        count(bucket+":"+c,chars,word)
        if short and stress:
            detail.append(dict(word=word,phones=ph,ordinal=ord_,left=ph[a],right=R,sound=c,form=chars,lefttext=leftgroup,righttext=rightgroup))
            for s in (l,"all") + (("narrow",) if l in narrow else ()):
                count("short/"+s+":"+c,chars,word)
                if s=="narrow" or s=="all":
                    count("short/"+s+"/right-"+rightgroup[0]+":"+c,chars,word)
                    count("short/"+s+"/syllables-"+str(min(4,len(nuclei)))+":"+c,chars,word)
                    count("short/"+s+"/rightphon-"+R+":"+c,chars,word)
        if c=="JH" and chars=="dg":
            count("JH dg rightgroup",rightgroup,word)
print(json.dumps(dict(source=str(P.name),sha256=hashlib.sha256(P.read_bytes()).hexdigest(),types=types,surfaces=surfaces,counts=dict(sorted(stats.items())),examples=dict(sorted(examples.items())),measured=detail),ensure_ascii=False,indent=2))
