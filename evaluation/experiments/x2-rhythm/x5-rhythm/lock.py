"""Lock the one advancing candidate before the confirmation run."""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import sys

from run import ROOT

trial = Path(sys.argv[1]).resolve()
assert trial.is_relative_to(ROOT)
metrics = json.loads((trial/"metrics.json").read_text())
assert metrics["improvement"]["rankAdvance"] and metrics["inAllBands"] and metrics["atLeastIncumbent"]
quiet = json.loads((trial/"quiet-timing/checks.json").read_text())
assert all(row["pairedChange"] >= -.10 for group,row in quiet.items() if group.startswith("production/"))
parity = json.loads((ROOT/"verification/finalist-parity.json").read_text())
assert parity["rhythmPlacementChecks"] == 2_000 and parity["baselinePrimaryChecks"] > 0
variant = json.loads((trial/"variant.json").read_text())
assert not variant["confirmation"]
assert not (ROOT/"confirmation-access.json").exists()
sources = [ROOT/"engine/evaluation/x2"/p.name for p in sorted((ROOT/"engine/evaluation/x2").glob("*.ts"))]
sources += [ROOT/"engine/src/core"/name for name in (
    "experimental-root-stress.ts","generate.ts","legacy-weighted.ts",
    "segment-selection.ts","stage-streams.ts","trace.ts",
)]
fixed = [ROOT/name for name in (
    "run.py","measure.py","summarize.py","rhythm-fit.json","engine/package-lock.json",
    "engine/evaluation/quality/protocol.json","confirmation-seeds.sha256",
    "../x5-local/results/fits/fold-5.json","../x5-local/inputs/pins.sha256",
    "../x5-local/inputs/mapped-roots.jsonl.gz","../x5-local/inputs/x5-manifest.json",
)]
checks = [trial/"metrics.json",trial/"quiet-timing/checks.json",ROOT/"verification/finalist-parity.json"]
lock = dict(variant=variant["variant"], development=str(trial.relative_to(ROOT)),
    base="bdf494fa817f60adbdf1513367baa04c3c6ceb71",
    lockedUtc=datetime.now(timezone.utc).isoformat(),
    sha256={str(path.relative_to(ROOT)):hashlib.sha256(path.read_bytes()).hexdigest() for path in [*sources,*fixed,*checks]})
with (ROOT/"finalist-lock.json").open("x") as f:
    json.dump(lock,f,indent=2)
    f.write("\n")
