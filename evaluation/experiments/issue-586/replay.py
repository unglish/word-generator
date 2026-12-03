"""Replay 200,000 public draws. Run from a package checkout with its Node dependencies installed."""
import argparse
import concurrent.futures
import shutil
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument('baseline',type=Path)
parser.add_argument('candidate',type=Path)
parser.add_argument('scratch',type=Path)
parser.add_argument('--jobs',type=int,default=4)
args = parser.parse_args()
packet = Path(__file__).resolve().parent
before, after, scratch = (getattr(args,key).resolve() for key in ('baseline','candidate','scratch'))
shards, results = scratch/'shards',scratch/'results'
shards.mkdir(exist_ok=True,parents=True)
results.mkdir(exist_ok=True,parents=True)
def run(*args): subprocess.run([str(arg) for arg in args], check=True)
def profile(name):
    run('node','--import','tsx',packet/'paired.mjs',before,after,name,shards)
with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
    list(pool.map(profile,['lexicon-default','lexicon-bare','monosyllables-bare','text-default']))
run('python3',packet/'summarize.py',shards,results)
run('node','--import','tsx',packet/'verify.mjs',before,after,shards,results/'ownership.json')
run('node','--import','tsx',packet/'golden.mjs',before,after,results/'goldens.json')
