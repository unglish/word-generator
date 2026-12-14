import json,collections,sys
C=collections.Counter
ref=C()
for line in open(sys.argv[1]):
 a=json.loads(line);p=[s for pair in a['pairs'] for s in pair['sounds']]
 if not p[-1]['syllable']: continue
 i=max(i for i,s in enumerate(p) if s['slot']=='nucleus')
 k=('weak' if p[i]['stress']=='unstressed' else 'strong')+str(len(p)-i-1)+' '+p[i]['sound']+' '+' '.join(s['sound'] for s in p[i+1:])
 ref[k]+=1
print(json.dumps(ref,indent=2,sort_keys=True))
