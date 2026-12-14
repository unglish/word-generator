# Initial vowel before /k/

Paired generator evidence for #618. Base `3586c7dbb896972d9105b4a40ecbbd39c517436a`, candidate `7665a75cb0585cd2005ee00e7ae88ae567de6618`. Each JSON file covers 25,000 draws beginning at the seed in the filename. The default and bare (morphology disabled) ranges are disjoint. Each row gives one changed pronunciation. Counters for ik, primary, fallback and ending refer to the base. The coda and onset counters identify where /k/ occurs in changed roots.

Use Node 24 and the repository dependencies. Copy this directory under the checkout's tmp directory, then run the following from the repository root with the copied directory at tmp/initial.

```sh
set -eu
mkdir -p tmp/initial/base tmp/initial/candidate
git archive 3586c7dbb896972d9105b4a40ecbbd39c517436a src package.json tsconfig.json | tar -xf - -C tmp/initial/base
git archive 7665a75cb0585cd2005ee00e7ae88ae567de6618 src package.json tsconfig.json | tar -xf - -C tmp/initial/candidate
cd tmp/initial
mkdir expected
mv *.json expected/
sh run.sh
for f in expected/*.json; do cmp "$f" "${f##*/}"; done
```

The comparison checks spelling, hyphenation, selection and the random key on every word. Changed words must agree on all segments except the first vowel, grapheme choices, morphology, structural decisions and all original repairs. The new repair must appear once and the new spelling evidence must verify. Every changed word must also replay without tracing.
