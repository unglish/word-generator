import sys,glob,json,collections
C=collections.Counter
c=C();d=[]
for f in sorted(glob.glob(sys.argv[1]+'*.json')):
 x=json.load(open(f));c.update(x['counts']);d+=x['diff']
print('changes',len(d),c['winner'],c['stressed'],c['affix'])
for k in ['exact','relaxed','fallback','field','weak0 i:','weak1 i:','weak2 i:','weak2 i: l d','weak2 ə l d','weak2 ɪ l d','strong2 i: l d']:
 print(k,c['a '+k],c['b '+k])
print('suffix',C(r[8] for r in d).most_common(6))
print('vowels',C((r[5],r[6]) for r in d if r[9]==r[10]).most_common(9))
for k in ['','l d','s t','n','v','k']:
 g=[r for r in d if r[7]==k and r[9]==r[10]]
 print(k,len(g),' '.join(r[1]+'→'+r[2] for r in g[:7]))
for suff in ['leded','leds','ied','ies','eed','ing','ield','ald','eald','yld','ly']:
 print(suff,sum(r[1].endswith(suff) for r in d),sum(r[2].endswith(suff) for r in d))
