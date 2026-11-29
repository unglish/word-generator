"""Replace the single tuning benchmark whose first block overlapped type checking."""
import json
import os
from pathlib import Path
import shutil
import sys

from run import ROOT, FITS, run_phase

original = ROOT/"tuning-returned"
assert (original/"surface-coverage.json").is_file()
out = original/"timing-recovery"
out.mkdir()
shutil.copy2(original/"perf.json", out/"initial-perf.json")
shutil.copy2(original/"summary.json", out/"initial-summary.json")
(out/"reason.txt").write_text(
    "The hybrid runner type check completed at 21:36:18 UTC. "
    "The first returned-inert benchmark phase started at 21:36:17.669 UTC. "
    "Reject the entire initial benchmark before checking its throughput and "
    "repeat the same interleaved blocks once after local jobs are idle. "
    "Generation, pairing, fits, seeds, and non-timing controls are unchanged.\n"
)
env = dict(os.environ, X2_FRESH_SEEDS=str(ROOT/"tuning-seeds.json"),
           X2_RHYTHM_VARIANT="returned-inert", X2_RHYTHM_FIT=str(ROOT/"returned-inert-fit.json"))
engine = ROOT/"engine-returned"
run_phase(out, env, "timing", {"all": [
    "node", "--import", "tsx", "evaluation/x2/perf.ts", str(FITS), str(out/"perf.json"),
    "validation", "preset", "C", "C"
]}, r"timed .+ [0-4]", 20, engine=engine)

def identity(path):
    return [{k: v for k, v in row.items() if k not in ("ms", "wordsPerSecond")}
            for row in json.loads(path.read_text())]

assert identity(out/"perf.json") == identity(out/"initial-perf.json")
shutil.copy2(out/"perf.json", original/"perf.json")
run_phase(out, env, "score", {"paired": [sys.executable, str(ROOT/"summarize.py"),
    str(original/"cohorts"), str(original/"perf.json"), str(original/"summary.json")
]}, r"paired score .+", 60, engine=engine)
