#!/usr/bin/env bash
set -euo pipefail
packet="$(cd "$(dirname "$0")" && pwd)"
preset=${1:?preset results}
out=${2:?fresh trial results directory}
trial=${3:?trial name}
arm=${4:?candidate arm}
preset="$(cd "$preset" && pwd)"
mkdir "$out"
out="$(cd "$out" && pwd)"
python3 - "$preset/summary.json" "$arm" <<'PY'
import json, sys
from pathlib import Path
summary = json.loads(Path(sys.argv[1]).read_text())
assert summary["finalist"] is None
directional = {a: row for a, row in summary["decisions"].items() if row["directionalFloor"]}
assert directional
closest = sorted(directional, key=lambda arm: (-directional[arm]["worstProductionDelta"], arm))[0]
assert sys.argv[2] == closest
PY
cd "$packet/engine"
"$packet/run-cohorts.sh" "$out/cohorts" "$preset/fits" --trial "$trial" --trial-arm "$arm" --only-trial-arm
node --import tsx evaluation/x2/perf.ts "$preset/fits" "$out/perf.json" development "$trial" "$arm" "$arm" > "$out/perf.log" 2>&1
python3 "$packet/summarize.py" "$out/cohorts" "$out/perf.json" "$out/summary.json" \
  --presets "$preset/development" --preset-performance "$preset/perf.json"
