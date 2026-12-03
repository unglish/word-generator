#!/usr/bin/env bash
# Use a clean checkout of the published experimental candidate (including dependency install).
set -euo pipefail
candidate=$(git -C "${1:?candidate checkout}" rev-parse --show-toplevel)
baseline=$(git -C "${2:?baseline checkout at 8a354d0f}" rev-parse --show-toplevel)
mkdir "${3:?new output directory}"
out=$(cd "$3" && pwd -P)
packet=$(cd "$(dirname "$0")" && pwd -P)
kenlm_bin=${4:?path to KenLM bin containing lmplz and query}
kenlm_bin=$(cd "$kenlm_bin" && pwd -P)
cd "$baseline"
node --import tsx evaluation/quality/cli.ts capture --id fitted-development --out "$out/fitted" --cohort development
cd "$candidate"
node --import tsx --import ./src/core/engines/sound-first.ts evaluation/quality/cli.ts capture --id sound-first-development --out "$out/candidate" --cohort development --root-engine sound-first
node --import tsx evaluation/quality/cli.ts compare --baseline "$out/fitted" --candidate "$out/candidate" --out "$out/comparison"
node --import tsx evaluation/quality/uci/cli.ts --cohort development --before "$out/fitted" --after "$out/candidate" --before-engine joint-rime-onset --after-engine sound-first --out "$out/uci"
for arm in fitted candidate; do
    node --import tsx "$packet/project.mjs" "$out/$arm" "$out/$arm.full.gz"
done
python3 "$packet/kenlm.py" fit "$kenlm_bin" data/cmu/ordinary/spellings.txt "$out/kenlm-models"
python3 "$packet/kenlm.py" score "$kenlm_bin" data/cmu/ordinary/spellings.txt "$out/kenlm-models" --projection "$out/fitted.full.gz" --projection "$out/candidate.full.gz" --output "$out/kenlm.json.gz"
python3 "$packet/compare.py" "$out/fitted.full.gz" "$out/candidate.full.gz" "$out/kenlm.json.gz" "$out/profiles.json" "$out/examples.json"
node --import tsx "$packet/replay.mjs" "$out/examples.json" "$out/examples-traced.json.gz"
node --import tsx "$packet/perf.mjs" "$out/performance.json"
python3 "$packet/verify-fit.py" > "$out/fit-verification.json"
for repo in "$baseline" "$candidate"; do
    (cd "$repo" && node --import tsx "$packet/existing-engine-replay.mjs") > "$out/$(git -C "$repo" rev-parse --short=12 HEAD)-existing-engines.txt"
done
cmp "$out/$(git -C "$baseline" rev-parse --short=12 HEAD)-existing-engines.txt" "$out/$(git -C "$candidate" rev-parse --short=12 HEAD)-existing-engines.txt"
