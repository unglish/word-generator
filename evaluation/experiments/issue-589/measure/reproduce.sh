#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 4 ]]; then
  echo "Usage: bash reproduce.sh PROTOTYPE_ROOT PRISTINE_413d69c3_ROOT OUT SCRATCH" >&2
  exit 2
fi

measure_dir=$(cd "$(dirname "$0")" && pwd)
prototype_root=$(cd "$1" && pwd)
baseline_root=$(cd "$2" && pwd)
mkdir -p "$3" "$4"
out=$(cd "$3" && pwd)
scratch=$(cd "$4" && pwd)
cd "$prototype_root"

audit() {
  node --import tsx "$measure_dir/measure.mjs" --prototype "$prototype_root" \
    --baseline "$baseline_root" --out "$out" --scratch "$scratch" --profile "$1" \
    --seed "$2" --draws 1000 --audit-off
}

export measure_dir prototype_root baseline_root out scratch
export -f audit
node "$measure_dir/measure.mjs" --list | awk '!seen[$1]++' | \
  xargs -P 4 -n 2 bash -c 'audit "$@"' _

node "$measure_dir/measure.mjs" --list | \
  xargs -P "${MEASURE_WORKERS:-8}" -n 2 bash -c '
    node --import tsx "$measure_dir/measure.mjs" --prototype "$prototype_root" \
      --baseline "$baseline_root" --out "$out" --scratch "$scratch" --profile "$1" --seed "$2"
  ' _

python3 "$measure_dir/summarize.py" "$out" "$scratch"
