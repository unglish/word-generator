"""Repeat the interleaved timed blocks for the selected development round."""
import json
import os
from pathlib import Path
from statistics import median
import sys

from run import ROOT, FITS, run_phase

trial = Path(sys.argv[1]).resolve()
assert trial.is_relative_to(ROOT)
variant = json.loads((trial/"variant.json").read_text())["variant"]
out = trial/"quiet-timing"
out.mkdir()
env = dict(os.environ, X2_RHYTHM_VARIANT=variant, X2_RHYTHM_FIT=str(ROOT/"rhythm-fit.json"))
env.pop("X2_CONFIRMATION_SEEDS", None)
run_phase(out, env, "timing", {"all": [
    "node", "--import", "tsx", "evaluation/x2/perf.ts", str(FITS), str(out/"perf.json"),
    "development", "preset", "C", "C",
]}, r"timed .+ [0-4]", 20)

def indexed(path):
    return {(r["cell"],r["profile"],r["round"],r["arm"]):r for r in json.loads(path.read_text())}

first = indexed(trial/"perf.json")
second = indexed(out/"perf.json")
assert len(first) == 40 and first.keys() == second.keys()
for k,row in second.items():
    assert all(row[name] == first[k][name] for name in ("seed","n","position","checksum"))
measurements = {}
for cell,profile in sorted({key[:2] for key in second}):
    wps = {arm:[second[cell,profile,fold,arm]["wordsPerSecond"] for fold in range(5)] for arm in ("A","C")}
    paired_change = median(c/a-1 for a,c in zip(wps["A"],wps["C"],strict=True))
    measurements[f"{cell}/{profile}"] = dict(medianWordsPerSecond={a:median(s) for a,s in wps.items()},pairedChange=paired_change)
(out/"checks.json").write_text(json.dumps(measurements,indent=2)+"\n")
assert all(row["pairedChange"] >= -.10 for key,row in measurements.items() if key.startswith("production/"))
