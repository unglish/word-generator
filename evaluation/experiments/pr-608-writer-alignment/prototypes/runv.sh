#!/bin/bash
# runv.sh tag "ENV=.. ENV=.." flag
tag=$1; envs=$2; fl=$3
env $envs bun proto3.ts roots.tsv 4 2 20 20 $fl > g-$tag.txt 2> g-$tag.err
echo "=== $tag: $envs $fl"; grep -v "^s[12] [0-9]* " g-$tag.err | cut -c1-700; grep "^s2 20\|^s1 20" g-$tag.err
grep -E "^(nation|ripple|able|quick|prism|union|little|psychology|actual|cycle|civility|tickle|various|heartbroken|dirty|ability|tension)	" g-$tag.txt
