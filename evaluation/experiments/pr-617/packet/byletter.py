import json,sys,collections
roots=json.load(open(sys.argv[1])); win=sys.argv[2].split(',') if len(sys.argv)>2 else ['k s']
c=collections.defaultdict(lambda:[0,0]); ex=collections.defaultdict(list)
for r in roots:
    s=r['sounds']
    for i in range(len(s)-1):
        if f"{s[i]['sound']} {s[i+1]['sound']}" not in win: continue
        gi=[k for k,g in enumerate(r['groups']) if g['phones'][0]==i]
        if not gi: continue
        g=r['groups'][gi[0]]; prev=r['groups'][gi[0]-1]['letters'][-1] if gi[0]>0 else '^'
        pos='$' if i+2==len(s) else ('V' if s[i+2]['slot']=='nucleus' else 'C')
        stress='+' if s[i]['stressed'] else '-'
        key=(pos, prev, stress if pos=='$' else '')
        c[key][1]+=1; c[key][0]+= len(g['phones'])==2
        if len(ex[key])<3: ex[key].append(r['word'])
for k in sorted(c): print(k, c[k], ' '.join(ex[k]))
