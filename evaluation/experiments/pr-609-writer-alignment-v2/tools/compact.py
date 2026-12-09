# jsonl -> tsv: spelling \t letters=sound sound|letters=sound...
import json,sys
for l in open(sys.argv[1]):
    r=json.loads(l)
    print(r['spelling']+'\t'+'|'.join(p['letters']+'='+' '.join(s['sound'] for s in p['sounds']) for p in r['pairs']))
