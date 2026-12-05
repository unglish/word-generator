#!/usr/bin/env bash
set -euo pipefail

packet="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repository="${1:?pass the Git repository path}"
dictionary="${2:?pass the unmodified pinned cmudict.dict}"
destination="${3:?pass a new output directory}"
commit=413d69c3f0764da4ed902553be8bff8316aa3944

mkdir "$destination"
mkdir "$destination/main"
git -C "$repository" archive "$commit" src evaluation/corpus evaluation/quality/uci \
  data/cmu/ordinary evaluation/quality/protocol.json demo/commonWordsWorker.js \
  scripts/lib/common-word-coverage-core.mjs package.json |
  tar -xf - -C "$destination/main"

pids=()
for profile in lexicon-default lexicon-bare text-default text-bare; do
  bun "$packet/paired.mjs" --root "$destination/main" --cmu "$dictionary" \
    --out "$destination/streams" --profile "$profile" > "$destination/$profile.log" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do
  wait "$pid"
done
bun "$packet/controls.mjs" "$destination/main" > "$destination/controls.json"
python3 "$packet/summarize.py" "$destination/main" "$destination/streams" \
  "$destination/summary.json" > "$destination/totals.md"
