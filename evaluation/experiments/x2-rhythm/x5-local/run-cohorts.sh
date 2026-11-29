#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/engine"
out=${1:?output directory relative to engine or absolute}
fits=${2:?fits directory relative to engine or absolute}
shift 2
mkdir -p "$out"
pids=()
for fold in 0 1 2 3 4; do
  node --import tsx evaluation/x2/cohorts.ts --out "$out" --fits "$fits" --fold "$fold" "$@" > "$out/fold-$fold.log" 2>&1 &
  pids+=("$!")
done
failed=0
for pid in "${pids[@]}"; do
  wait "$pid" || failed=1
done
exit "$failed"
