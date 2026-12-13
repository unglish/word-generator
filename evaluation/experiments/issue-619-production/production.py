import json,subprocess
from concurrent.futures import ThreadPoolExecutor
def run(s):subprocess.run(['node','--import','tsx','production.mjs',str(s)],check=True)
seeds=[s for p in json.load(open('../../evaluation/quality/protocol.json'))['profiles'] if p['id'] in ['lexicon-bare','lexicon-default'] for s in p['seeds']['validation']]
assert len(seeds)==10
with ThreadPoolExecutor(max_workers=5) as pool:list(pool.map(run,seeds))
