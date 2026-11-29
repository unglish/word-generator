#!/usr/bin/env bash
set -euo pipefail
packet="$(cd "$(dirname "$0")" && pwd)"
preset=${1:?development results}
out=${2:?fresh validation output}
trial=${3:-preset}
source_summary=${4:-"$preset/summary.json"}
arm="$(python3 - "$source_summary" <<'PY'
import json,sys
arm=json.load(open(sys.argv[1]))["finalist"]
assert arm in ("B","C","D"), "The development scorecard did not advance a candidate."
print(arm)
PY
)"
preset="$(cd "$preset" && pwd)"
mkdir "$out"
out="$(cd "$out" && pwd)"
args=(--cohort validation --finalist "$arm")
if [ "$trial" != preset ]; then args+=(--trial "$trial" --trial-arm "$arm"); fi
cd "$packet/engine"
"$packet/run-cohorts.sh" "$out/cohorts" "$preset/fits" "${args[@]}"
node --import tsx evaluation/x2/perf.ts "$preset/fits" "$out/perf.json" validation "$trial" "$arm" "$arm" > "$out/perf.log" 2>&1
python3 "$packet/summarize.py" "$out/cohorts" "$out/perf.json" "$out/summary.json" --blind "$out/blind.md"
node --import tsx evaluation/x2/rime-fit.ts "$packet/inputs" "$out/cohorts" "$out/rime-fit.json"
node --import tsx evaluation/x2/writer-legality.ts "$out/cohorts" "$preset/fits" "$out/writer-legality.json" "$trial" "$arm"
node --import tsx evaluation/x2/surface-coverage.ts "$out/cohorts" "$preset/fits" "$out/surface-coverage.json" "$trial" "$arm"
