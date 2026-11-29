"""Execute the one frozen replication pass or the single terminal finalist."""
import argparse
import json
import subprocess
import sys

from freeze import CANDIDATES, ROOT


parser = argparse.ArgumentParser()
parser.add_argument("role", choices=["replication", "terminal"])
args = parser.parse_args()
lock = json.loads((ROOT/f"{args.role}-lock.json").read_text())
for name in lock["ranking"]:
    entry = CANDIDATES[name]
    folder = ROOT/f"{args.role}-{entry['name']}"
    print(f"Locked {args.role} {name}", flush=True)
    subprocess.run([sys.executable, str(ROOT/"followup.py"), name, entry["fit"], str(folder),
                    "--role", args.role], cwd=ROOT, check=True)
    for script in ("replay-summary", "decide"):
        subprocess.run([sys.executable, str(ROOT/f"{script}.py"), str(folder)], cwd=ROOT, check=True)
