#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 2 ]]; then
  echo "Usage: bash run.sh ARCHIVE_CHECKOUT OUTPUT_DIRECTORY" >&2
  exit 2
fi

packet=$(cd "$(dirname "$0")" && pwd)
archive=$(cd "$1" && pwd)
mkdir -p "$2"
output=$(cd "$2" && pwd)
mkdir -p "$output/streams"

cd "$archive"
export packet archive output
node "$packet/measure.mjs" list "$archive" "$output" | xargs -P "${MEASURE_WORKERS:-4}" -n 2 bash -c '
  node --import tsx "$packet/measure.mjs" stream "$archive" "$output" "$@"
' _
node "$packet/measure.mjs" summarize "$archive" "$output"
