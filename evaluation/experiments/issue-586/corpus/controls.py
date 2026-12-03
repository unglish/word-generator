"""Compare single-sound and closure spellings after a stressed short vowel vs controls, by ordinal written vowel group.
CMU transcription has no phone-letter segmentation; exclude mismatched counts of nuclei and vowel grapheme groups.
"""
import re, json, gzip, sys, collections as C
V={'AE':'a','AH':'u','IH':'i','EH':'e','AA':'o','UH':'u'}
D={'IY':{'ee','ea'},'EY':{'ay','ai'},'OW':{'oa','ow','oe'},'UW':{'oo','ou'},'AY':{'ie'},'OY':{'oi','oy'},'AW':{'ou','ow'}}
forms={'K':{'ck','c','k'},'CH':{'tch','ch'},'JH':{'dg','g','j'}}
target={'K':'ck','CH':'tch','JH':'dg'}
stats=C.defaultdict(C.Counter); examples=C.defaultdict(list)
for line in gzip.open(sys.argv[1],'rt'):
 row=json.loads(line); w=row['source']['spelling']; ph=[p['raw'] for p in row['phones']]
 N=[i for i,p in enumerate(ph) if p[-1].isdigit()]; G=list(re.finditer(r'[aeiouy]+',w))
 if len(N)!=len(G):continue
 for i,(a,b) in enumerate(zip(N,N[1:])):
  if b!=a+2 or ph[a+1] not in forms:continue
  sound=ph[a+1]; prev=ph[a][:-1]; stress=int(ph[a][-1])
  form=w[G[i].end():G[i+1].start()]
  if form not in forms[sound] or (sound=='JH' and not G[i+1].group().startswith('e')):continue
  letter=G[i].group()
  bucket=None
  if V.get(prev)==letter:bucket='short-stressed' if stress else 'unstressed-same-letter-mapping'
  elif letter in D.get(prev,set()) and stress:bucket='stressed-vowel-digraph'
  if not bucket:continue
  key=bucket+':'+sound
  stats[key][form]+=1
  if len(examples[key+':'+form]) < 12: examples[key+':'+form].append(w)
print(json.dumps({'counts':stats,'examples':examples},indent=2))
