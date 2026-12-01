#!/bin/bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd -P)
repo=$(git -C "${1:?Pass a clean checkout of the integrated candidate}" rev-parse --show-toplevel)
out=${2:?Pass a new absolute output directory}
mkdir "$out"
out=$(cd "$out" && pwd -P)
protocol=evaluation/experiments/issue-555-e3/protocol-lexicon-default.json
if test -n "$(git -C "$repo" status --short -- src evaluation)"; then
  echo 'Use a clean candidate checkout so captures pin the deployed source.' >&2
  exit 2
fi
cd "$repo"
for engine in legacy-weighted joint-rime-onset; do
  npm run quality:capture -- --id "validation-$engine" --out "$out/$engine" --cohort validation --protocol "$protocol" --root-engine "$engine"
done
npm run quality:uci -- --cohort validation --before "$out/legacy-weighted" --after "$out/joint-rime-onset" --before-engine legacy-weighted --after-engine joint-rime-onset --out "$out/uci"
for engine in legacy-weighted joint-rime-onset; do
  node --import tsx "$here/diagnostics.mjs" "$out/$engine" "$out/$engine-diagnostics.json" "$repo"
  node --import tsx evaluation/experiments/issue-555-e3/rime-survival.ts --run "$out/$engine" --out "$out/rimes-$engine.json"
done
