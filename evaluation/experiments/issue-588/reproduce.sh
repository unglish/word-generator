#!/usr/bin/env bash
# Supply clean dependency-installed Git checkouts, an empty destination and a KenLM tool directory.
set -euo pipefail
python_cmd=${PYTHON:-python3}
"$python_cmd" -c 'import sys; assert sys.version_info >= (3, 10), "Select a Python 3.10+ runtime with PYTHON"'
base=$(git -C "${1:?fitted checkout}" rev-parse --show-toplevel)
first=$(git -C "${2:?original sound-first checkout}" rev-parse --show-toplevel)
candidate=$(git -C "${3:?revised checkout}" rev-parse --show-toplevel)
mkdir "${4:?new output directory}"
out=$(cd "$4" && pwd -P)
bin=$(cd "${5:?KenLM bin directory}" && pwd -P)
packet=$(cd "$(dirname "$0")" && pwd -P)
cd "$base"
node --import tsx evaluation/quality/cli.ts capture --id fitted-development --out "$out/fitted" --cohort development
cd "$first"
node --import tsx --import ./src/core/engines/sound-first.ts evaluation/quality/cli.ts capture --id sound-first-development --out "$out/pooled" --cohort development --root-engine sound-first
cd "$candidate"
node --import tsx --import ./src/core/engines/sound-first.ts evaluation/quality/cli.ts capture --id positional-development --out "$out/revised" --cohort development --root-engine sound-first
for arm in fitted pooled revised; do
    node --import tsx "$packet/project.mjs" "$out/$arm" "$out/$arm.rows.gz"
    node --import tsx "$packet/long-roots.mjs" scan "$out/$arm" "$out/$arm.stats.gz"
done
node --import tsx "$packet/long-roots.mjs" compare "$out/fitted.stats.gz" "$out/pooled.stats.gz" "$out/revised.stats.gz" "$out/long-roots.json"
for arm in fitted pooled; do
    if [ "$arm" = fitted ]; then engine=joint-rime-onset; else engine=sound-first; fi
    node --max-old-space-size=8192 --import tsx evaluation/quality/uci/cli.ts --cohort development --before "$out/$arm" --after "$out/revised" --before-engine "$engine" --after-engine sound-first --out "$out/uci-$arm"
    node --import tsx evaluation/quality/cli.ts compare --baseline "$out/$arm" --candidate "$out/revised" --out "$out/quality-$arm"
done
"$python_cmd" "$packet/short-control.py" "$out/pooled" "$out/revised" "$out/pooled.rows.gz" "$out/short-controls.json"
"$python_cmd" "$packet/kenlm.py" fit "$bin" data/cmu/ordinary/spellings.txt "$out/kenlm-models"
"$python_cmd" "$packet/kenlm.py" score "$bin" data/cmu/ordinary/spellings.txt "$out/kenlm-models" --projection "$out/fitted.rows.gz" --projection "$out/pooled.rows.gz" --projection "$out/revised.rows.gz" --output "$out/spelling.json.gz" > "$out/kenlm-fit.json"
"$python_cmd" "$packet/summarize.py" "$out/fitted.rows.gz" "$out/pooled.rows.gz" "$out/revised.rows.gz" "$out/spelling.json.gz" "$out/profiles.json"
"$python_cmd" "$packet/spelling-movers.py" "$out/fitted.rows.gz" "$out/pooled.rows.gz" "$out/revised.rows.gz" "$out/spelling.json.gz" "$out/spelling-movers.json"
node --import tsx "$packet/replay-movers.mjs" "$base" "$first" "$candidate" "$out/spelling-movers.json" "$out/spelling-traces.json.gz"
"$python_cmd" "$packet/verify-position-fit.py" --bundle-dir src/core/engines/data > "$out/position-fit.json"
(cd "$first" && node --import tsx "$packet/control-replay.mjs") > "$out/pooled-control-hashes.txt"
node --import tsx "$packet/control-replay.mjs" > "$out/revised-control-hashes.txt"
cmp "$out/pooled-control-hashes.txt" "$out/revised-control-hashes.txt"
"$python_cmd" "$packet/reading-sample.py" "$out/fitted.rows.gz" "$out/revised.rows.gz" "$out"
node --import tsx "$packet/performance.mjs" "$base" "$first" "$candidate" "$out/performance.json"
