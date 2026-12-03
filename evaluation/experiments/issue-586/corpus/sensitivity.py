"""Cross-check reference.py's ordinal alignment against a unique matching grapheme/phone window per word.
The comparison counts only direct c/k/ck, ch/tch, and g/j/dg in their respective target contexts (for JH, the following letter must be e).
Usage: python3 sensitivity.py mapped-roots.jsonl.gz > sensitivity.json
"""
import collections as C
import json, re, gzip, sys
V={'AE':'a','AH':'u','IH':'i','EH':'e','AA':'o','UH':'u'}
forms={'K':('ck','c','k'),'CH':('tch','ch'),'JH':('dg','g','j')}
counts=C.defaultdict(C.Counter)
examples=C.defaultdict(list)
for line in gzip.open(sys.argv[1],'rt'):
 r=json.loads(line); w=r['source']['spelling']; phones=[p['raw'] for p in r['phones']]
 vowels=[i for i,ph in enumerate(phones) if ph[-1].isdigit()]
 unique=C.defaultdict(list); groups=list(re.finditer(r'[aeiouy]+',w))
 for v,(l,r) in enumerate(zip(vowels,vowels[1:])):
    c=phones[l+1]; lhs=phones[l][:-1]
    if r!=l+2 or c not in forms or lhs not in V: continue
    unique[V[lhs], c].append((v,l,lhs))
 for (letter,c), occur in unique.items():
    right='e' if c=='JH' else '[aeiouy]'
    match=list(re.finditer(r'(?<![aeiouy])'+letter+'('+'|'.join(forms[c])+r')(?='+right+r')',w))
    for index,l,lhs in occur:
      if phones[l][-1]=='0': continue
      methods={}
      if len(occur)==len(match)==1: methods['unique']=match[0][1]
      if len(groups)==len(vowels):
        for m in match:
          if groups[index].start()==m.start() and groups[index+1].start()==m.end(): methods['ordinal']=m[1]
      for method,form in methods.items():
        sel='closure' if form==forms[c][0] else 'regular'
        for window in ['all-stressed','existing-four' if lhs in ['AE','AH','IH','EH'] else 'additional-two']:
          for n in ['2+',str(min(len(vowels),4))]:
            key=method+':'+c+':'+n+':'+window
            counts[key][sel]+=1
            if len(examples[key+':'+sel])<10: examples[key+':'+sel].append(w)
print(json.dumps({'counts':counts, 'examples':examples},indent=2))
