#!/bin/sh
set -eu
i=0
while [ "$i" -lt 2 ]; do
  node --import tsx compare.mjs vowels "$(( 826100000 + i * 10000 ))" 10000
  i=$((i+1))
done
python3 totals.py
