#!/bin/sh
set -eu
for start in 948000000 948025000 948050000 948075000; do
  node --import tsx compare.mjs default "$start" 25000
done
for start in 949000000 949025000; do
  node --import tsx compare.mjs bare "$start" 25000
done
node --import tsx compare.mjs default 958000000 50000
