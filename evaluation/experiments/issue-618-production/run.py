import subprocess,concurrent.futures as cf
def scan(item):
 profile,start,n=item
 with open(f'{profile}-{start}.log','w') as log:subprocess.run(['node','--import','tsx','compare.mjs',profile,str(start),str(n)],stdout=log,stderr=log,check=True)
 print(profile,start,'done',flush=True)
fresh=[(mode,base+i*40000,40000) for mode,base in [('default',620100000),('bare',620500000)] for i in range(5)]
with cf.ThreadPoolExecutor(max_workers=5) as pool:list(pool.map(scan,fresh))
