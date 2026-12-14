#!/bin/sh
set -eu
i=0
while [ "$i" -lt 5 ]; do
  node --import tsx compare.mjs joins "$(( 837000000 + i * 20000 ))" 20000
  i=$((i+1))
done
python3 totals.py
