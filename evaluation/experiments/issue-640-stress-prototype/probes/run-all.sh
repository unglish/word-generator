#!/bin/bash
# usage: run-all.sh REPO SCRATCH
REPO="$1"; S="$2"; A="$S/inputs/aligned.jsonl"; M="$S/probes/measure.ts"
mkdir -p "$S/out2"
run() { bun "$M" "$REPO" "$A" "$1" "$2" "$3" 50000 "$S/out2/$1-$2-$3-$4.json" "$4" > /dev/null 2>>"$S/out2/stderr.txt"; echo "$1 $2 $3 $4 -> exit $?"; }
run default lexical 2604000 none
run default lexical 3000000 none
run default surface 2604000 none
run sound-first lexical 2604000 none
run sound-first lexical 3000000 none
run sound-first surface 2604000 none
run default lexical 2604000 restress
run sound-first lexical 2604000 restress
