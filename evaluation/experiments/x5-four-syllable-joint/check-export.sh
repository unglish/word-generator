#!/bin/sh
set -eu
packet=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo=$(git -C "$packet" rev-parse --show-toplevel)
checkpoint=a51eecf46ab7fdc4a9f7937069600e85dc5d0c9d
patch_name=$1
fixture=$(mktemp -d /private/tmp/x2-four-check.XXXXXXXX)
gitdir=$(git -C "$repo" rev-parse --path-format=absolute --git-common-dir)
git -C "$repo" archive "$checkpoint" | tar -x -C "$fixture"
git -C "$fixture" init -q --initial-branch=local-check
printf '%s\n' "$gitdir/objects" > "$fixture/.git/objects/info/alternates"
git -C "$fixture" update-ref HEAD "$checkpoint"
git -C "$fixture" read-tree HEAD
patch --quiet -d "$fixture" -p1 < "$packet/$patch_name"
ln -s "$repo/node_modules" "$fixture/node_modules"
printf '%s\n' "$fixture" > "$packet/verification/active-check-fixture.txt"
cd "$fixture"
npm run check
