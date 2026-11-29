#!/usr/bin/env bash
set -euo pipefail
packet="$(cd "$(dirname "$0")" && pwd)"
out=${1:?Usage: ./reproduce.sh NEW_OUTPUT_DIRECTORY}
mkdir "$out"
out="$(cd "$out" && pwd)"
cd "$packet"
shasum -a 256 -c inputs/pins.sha256
cd "$packet/engine"
node --import tsx evaluation/x2/fit.ts "$out/fits" > "$out/fit.log" 2>&1
"$packet/run-cohorts.sh" "$out/development" "$out/fits"
node --import tsx evaluation/x2/perf.ts "$out/fits" "$out/perf.json" > "$out/perf.log" 2>&1
node --import tsx evaluation/x2/verify.ts "$out/fits" "$out/parity.json"
python3 "$packet/summarize.py" "$out/development" "$out/perf.json" "$out/summary.json" --blind "$out/blind.md"
node --import tsx evaluation/x2/rime-fit.ts "$packet/inputs" "$out/development" "$out/rime-fit.json"
node --import tsx evaluation/x2/writer-legality.ts "$out/development" "$out/fits" "$out/writer-legality.json"
node --import tsx evaluation/x2/surface-coverage.ts "$out/development" "$out/fits" "$out/surface-coverage.json"
