#!/bin/zsh
# Every before/after measurement in this packet. Set, before running:
#   WORK       a scratch directory; results go to $WORK/out
#   BEFORE     a checkout at 8a1c0e0c (git worktree add --detach … 8a1c0e0c)
#   AFTER      a checkout of the branch with this change
#   STUDYREPO  a checkout at 86e7030d (the study's REPO)
#   STUDY      the probes of archive/issue-604-w5-root-end
#   ALIGNED, CMU, ROOT_JSON  the pinned inputs (see README); FIXED  fixed-3604000.jsonl
# Run from this probes directory.
set -eu
mkdir -p $WORK/out/digests $WORK/out/changed $WORK/out/collect
export ALIGNED CMU ROOT_JSON
REPO=$BEFORE bun collect.ts --base 3604000 --count 50000 --out $WORK/out/collect/before-trigram.jsonl --writer fitted-pair-trigram
REPO=$AFTER bun collect.ts --base 3604000 --count 50000 --out $WORK/out/collect/after-trigram.jsonl --writer fitted-pair-trigram
bun vowelless-roots.ts $WORK/out/collect/before-trigram.jsonl $WORK/out/collect/after-trigram.jsonl > $WORK/out/vowelless-trigram.md
bun root-diff.ts $WORK/out/collect/before-trigram.jsonl $WORK/out/collect/after-trigram.jsonl $WORK/out/fixed-roots-changed-trigram.tsv
REPO=$AFTER bun left-out.ts $ALIGNED > $WORK/out/left-out.tsv
bun table-pairs.ts $BEFORE/src/core/writers/data > $WORK/out/table-pairs-before.txt
bun table-pairs.ts $AFTER/src/core/writers/data > $WORK/out/table-pairs-after.txt
REPO=$BEFORE bun digest.ts > $WORK/out/digests/before.txt
REPO=$AFTER bun digest.ts > $WORK/out/digests/after.txt
STUDY=$STUDY REPO=$STUDYREPO BEFORE=$BEFORE AFTER=$AFTER bun gaps-build.ts $FIXED $WORK/out/gaps.md
BASE=$BEFORE REPO=$AFTER bun packets.ts $WORK/out/packets-trigram.md
STUDY=$STUDY REPO=$STUDYREPO SIDE=$BEFORE bun heldout-build.ts before $WORK/out/heldout-before.json
STUDY=$STUDY REPO=$STUDYREPO SIDE=$AFTER bun heldout-build.ts after $WORK/out/heldout-after.json
for w in fitted-pair-trigram fitted-context-free fitted-pair-bigram; do
  BEFORE=$BEFORE AFTER=$AFTER bun changed.ts --out $WORK/out/changed --writer $w > $WORK/out/changed/summary-$w.txt
done
REPO=$BEFORE bun novelty.ts > $WORK/out/real-words-before.md
REPO=$AFTER bun novelty.ts > $WORK/out/real-words-after.md
bun pair-loss.ts $BEFORE/src/core/writers/data $AFTER/src/core/writers/data > $WORK/out/pair-loss.md
