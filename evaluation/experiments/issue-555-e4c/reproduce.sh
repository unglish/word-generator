#!/usr/bin/env bash
set -euo pipefail
repo=$(git -C "${1:?pass the switch checkout}" rev-parse --show-toplevel)
mkdir "${2:?pass a new output directory}"
out=$(cd "$2" && pwd -P)
packet=$(cd "$(dirname "$0")" && pwd -P)
cd "$repo"
protocol=evaluation/experiments/issue-555-e3/protocol-lexicon-default.json
base=4a50c9564669c3a81ffc33c36c8ed7288f64d86f
npm run quality:pr -- --base "$base" --out "$out/development"
npm run quality:uci -- --cohort development --before "$out/development/baseline" --after "$out/development/candidate" --before-engine legacy-weighted --after-engine joint-rime-onset --out "$out/development-uci"
npm run quality:capture -- --id english-default-final --out "$out/validation-default" --cohort validation --protocol "$protocol"
npm run quality:capture -- --id english-legacy-final --out "$out/validation-legacy" --cohort validation --protocol "$protocol" --root-engine legacy-weighted
python3 "$packet/verify-holdout.py" "$out"
npm run quality:uci -- --cohort validation --before "$out/validation-legacy" --after "$out/validation-default" --before-engine legacy-weighted --after-engine joint-rime-onset --out "$out/uci"
node --import tsx "$packet/diagnostics.mjs" "$out/validation-legacy" "$out/legacy-diagnostics.json"
node --import tsx "$packet/diagnostics.mjs" "$out/validation-default" "$out/default-diagnostics.json"
