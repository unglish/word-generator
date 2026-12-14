#!/bin/sh
set -eu
for start in 928000000 928025000 928050000 928075000; do
  node --import tsx compare.mjs default "$start" 25000
done
for start in 929000000 929025000; do
  node --import tsx compare.mjs bare "$start" 25000
done
